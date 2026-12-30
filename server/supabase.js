'use strict'
const fs = require('node:fs')
const path = require('node:path')
const { edgeIdentity } = require('./edge-auth')
const { Pool } = require('pg')
const { createClient } = require('@supabase/supabase-js')
const { code, check, digest, makeStore } = require('./store')

function configuration(env) {
  const connectionString = env.SIGAP_DATABASE_URL || env.POSTGRES_URL
  const endpoint = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL
  const token = env.SIGAP_AUTH_TOKEN
  const secret = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY
  check(
    connectionString && endpoint && (token || secret),
    'Koneksi Supabase belum disiapkan. Hubungi pengelola SIGAP.',
    503
  )
  const db = new URL(connectionString)
  check(
    ['postgresql:', 'postgres:'].includes(db.protocol) && new URL(endpoint).protocol === 'https:',
    'Periksa konfigurasi Supabase di server.',
    503
  )
  // pg parses sslmode in the URI separately. Enforce certificate verification even for pooled URLs.
  for (const key of ['sslmode', 'ssl', 'sslrootcert', 'sslcert', 'sslkey']) db.searchParams.delete(key)
  return {
    endpoint,
    secret,
    token,
    postgres: {
      connectionString: db.href,
      ssl: {
        rejectUnauthorized: true,
        ...(env.SIGAP_POSTGRES_CA ? { ca: env.SIGAP_POSTGRES_CA.replace(/\\n/g, '\n') } : {})
      },
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 8000,
      allowExitOnIdle: true
    }
  }
}

// Use an opaque internal identifier for Auth instead of a student's personal email.
function identityProvider(endpoint, secret, request = fetch) {
  const client = () =>
    createClient(endpoint, secret, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: (url, options) => request(url, { ...options, signal: AbortSignal.timeout(10000) }) }
    })
  function failed(error) {
    check(error?.status !== 429, 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.', 429)
    check(error?.code !== 'weak_password', 'Gunakan kata sandi yang lebih kuat.', 400)
    check(false, 'Layanan akun Supabase belum tersedia. Hubungi pengelola SIGAP.', 503)
  }
  return {
    async create(password) {
      const email = 'sigap-' + code(20).toLowerCase() + '@accounts.example.com'
      const { data, error } = await client().auth.admin.createUser({ email, password, email_confirm: true })
      if (error || !data.user) failed(error)
      return { id: data.user.id, email }
    },
    async verify(found, password) {
      // No mutable Auth client is shared between function invocations.
      const { data, error } = await client().auth.signInWithPassword({ email: found.auth_email, password })
      if (error && ![400, 401, 403, 422].includes(error.status)) failed(error)
      return !error && data.user?.id === found.auth_id
    },
    async undo(id) {
      const { error } = await client().auth.admin.deleteUser(id)
      if (error) throw error
    }
  }
}

const migration = (name) =>
  fs.readFileSync(path.join(__dirname, '../supabase/migrations', name), 'utf8')
function adapter(client) {
  const query = async (sql, params) => {
    let n = 0
    // The common store uses ? only as a parameter marker. No named prepared statements.
    const result = await client.query(
      sql.replace(/\?/g, () => '$' + ++n),
      params
    )
    return result.rows
  }
  return {
    get: async (sql, ...args) => (await query(sql, args))[0],
    all: (sql, ...args) => query(sql, args),
    run: (sql, ...args) => query(sql, args)
  }
}
async function openPostgres(pool, identity, adminPassword) {
  async function transaction(work) {
    const client = await pool.connect()
    const cleanup = []
    let committing = false
    try {
      await client.query('BEGIN')
      await client.query('SET LOCAL search_path TO pg_catalog, sigap')
      const store = makeStore(adapter(client), identity, cleanup)
      const value = await work(store, client)
      committing = true
      await client.query('COMMIT')
      return value
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {})
      // Compensate for a failed SQL insert after an Auth account was created.
      if (!committing)
        for (const { id, nonce } of cleanup)
          await identity.undo(id, nonce).catch(() => console.error('Supabase Auth cleanup required'))
      if (error.code === '23505')
        check(false, 'Data sudah tercatat. Periksa nama pengguna atau muat ulang halaman.', 409)
      throw error
    } finally {
      client.release()
    }
  }
  await transaction(async (store, client) => {
    await client.query('SELECT pg_advisory_xact_lock(72815421)')
    const initialized = await store.get("SELECT to_regclass('sigap.settings') AS ready")
    if (!initialized.ready) await client.query(migration('20261227072508_sigap.sql'))
    const upgraded = await store.get(
      "SELECT 1 FROM information_schema.columns WHERE table_schema='sigap' AND table_name='materials' AND column_name='audience'"
    )
    if (!upgraded) await client.query(migration('20261228044543_seminar_audience.sql'))
    const hasNpsn = await store.get("SELECT 1 FROM information_schema.columns WHERE table_schema='sigap' AND table_name='schools' AND column_name='npsn'")
    if (!hasNpsn) await client.query('ALTER TABLE sigap.schools ADD COLUMN npsn text')
    const phaseReady = await store.get("SELECT to_regclass('sigap.school_reference') AS ready")
    if (!phaseReady.ready) await require('./phase2').initialize(store.run, true)
    const version = await store.get("SELECT value FROM sigap.settings WHERE key='schema_version'")
    check(version?.value === '1', 'Skema basis data SIGAP belum sesuai.', 503)
    await store.bootstrap(adminPassword)
  })
  // Persist attempt counters even if authentication rolls back.
  async function limit(key, max) {
    const now = Date.now()
    const hits = await transaction(async ({ run, get }) => {
      await run('DELETE FROM rate_limits WHERE expires<=?', now)
      await run('DELETE FROM upload_parts WHERE expires<=?', now)
      return get(
        'INSERT INTO rate_limits(key,expires,hits) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET hits=rate_limits.hits+1 RETURNING hits',
        digest(key),
        now + 60000
      )
    })
    check(hits.hits <= max, 'Terlalu banyak percobaan. Tunggu sebentar.', 429)
  }
  return { transaction, limit, close: () => pool.end() }
}
async function openSupabase(env) {
  const { postgres, endpoint, secret, token } = configuration(env)
  const pool = new Pool(postgres)
  pool.on('error', (error) => console.error('PostgreSQL pool:', error.code || error.name))
  try {
    const identity = token ? edgeIdentity(endpoint, token) : identityProvider(endpoint, secret)
    return await openPostgres(pool, identity, env.SIGAP_ADMIN_PASSWORD)
  } catch (e) {
    await pool.end()
    throw e
  }
}
module.exports = { openSupabase, openPostgres, configuration, identityProvider }
