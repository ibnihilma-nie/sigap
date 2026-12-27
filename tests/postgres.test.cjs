'use strict'
const { PGlite } = require('@electric-sql/pglite')
const { openPostgres, configuration, identityProvider } = require('../server/supabase')
const { randomUUID } = require('node:crypto')
const { test } = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')
const { handler } = require('../server/handler')

// Run the same user flows on a real in-memory PostgreSQL engine. Replace only
// the hosted Auth HTTP service. No network credentials are needed for these tests.
function authService() {
  const users = new Map()
  return async (url, opts) => {
    const path = new URL(url).pathname
    const body = opts.body ? JSON.parse(opts.body) : {}
    if (path === '/auth/v1/admin/users' && opts.method === 'POST') {
      assert.equal(body.email_confirm, true)
      assert.match(body.email, /^sigap-[a-f0-9]+@accounts\.example\.com$/)
      const user = {
        id: randomUUID(),
        email: body.email,
        app_metadata: {},
        user_metadata: {},
        aud: 'authenticated'
      }
      users.set(body.email, { user, password: body.password })
      return Response.json(user)
    }
    if (path === '/auth/v1/token') {
      const record = users.get(body.email)
      if (!record || record.password !== body.password)
        return Response.json({ message: 'Invalid login credentials' }, { status: 400 })
      return Response.json({
        user: record.user,
        access_token: 'stub',
        refresh_token: 'stub',
        expires_in: 3600,
        token_type: 'bearer'
      })
    }
    if (path.startsWith('/auth/v1/admin/users/') && opts.method === 'DELETE') {
      for (const [email, { user }] of users) if (path.endsWith(user.id)) users.delete(email)
      return Response.json({})
    }
    throw new Error('Unexpected Auth request')
  }
}
async function postgres(password) {
  const pg = await PGlite.create()
  await pg.exec('CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;')
  const pool = {
    connect: async () => ({
      query: (sql, params) => (params ? pg.query(sql, params) : pg.exec(sql)),
      release() {}
    }),
    end: () => pg.close()
  }
  const identities = identityProvider('https://example.supabase.co', 'sb_secret_test', authService())
  await openPostgres(pool, identities, password)
  const db = await openPostgres(pool, identities, password)
  const roles = await pg.query(
    "SELECT has_schema_privilege('anon','sigap','usage') AS anon, has_schema_privilege('authenticated','sigap','usage') AS authenticated"
  )
  assert.equal(roles.rows[0].anon, false)
  assert.equal(roles.rows[0].authenticated, false)
  return db
}
test('Vercel requires server credentials, a private database and secure cookies', async (t) => {
  assert.throws(() => configuration({}), /Supabase/)
  const config = configuration({
    POSTGRES_URL: 'postgresql://postgres:password@example.com:6543/postgres?sslmode=require',
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_SECRET_KEY: 'sb_secret_dummy'
  })
  assert.equal(config.postgres.ssl.rejectUnauthorized, true)
  assert.doesNotMatch(config.postgres.connectionString, /sslmode/)
  const host = 'https://sigap.example.com'
  const server = http.createServer(
    handler(
      () => ({
        transaction: async (fn) =>
          fn({
            snapshot: async () => ({ user: null }),
            auth: async () => 'A'.repeat(64)
          })
      }),
      { origin: host, hosted: true }
    )
  )
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  const state = await fetch(url + '/api/sigap?path=state')
  assert.deepEqual(await state.json(), { user: null })
  const login = async (origin) =>
    fetch(url + '/api/sigap?path=login', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Sigap': '1' },
      body: '{}'
    })
  assert.equal((await login('https://wrong.example.com')).status, 403)
  assert.match(
    (await login(host)).headers.get('Set-Cookie'),
    /HttpOnly; SameSite=Lax; Path=\/; Max-Age=28800; Secure/
  )
})
require('./flows.cjs')(postgres)
