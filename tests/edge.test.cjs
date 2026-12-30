'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { edgeIdentity } = require('../server/edge-auth')
const { configuration } = require('../server/supabase')
const { PGlite } = require('@electric-sql/pglite')
const fs = require('node:fs')
const path = require('node:path')
const url = 'https://example.supabase.co'
const key = 'c'.repeat(64)

test('The Vercel backend needs only a dedicated database login and a restricted Auth credential', async () => {
  const cfg = configuration({
    SIGAP_DATABASE_URL: 'postgres://example:pw@host:6543/postgres',
    SUPABASE_URL: url,
    SIGAP_AUTH_TOKEN: key
  })
  assert.equal(cfg.secret, undefined)
  assert.throws(() => edgeIdentity('https://example.com', key))
  assert.throws(() => edgeIdentity(url, ''))
  let nonce, email
  const service = edgeIdentity(url, key, async (uri, req) => {
    assert.equal(uri.href, url + '/functions/v1/sigap-auth')
    assert.equal(req.redirect, 'error')
    assert.equal(req.headers['X-Sigap-Service'], key)
    const b = JSON.parse(req.body)
    if (b.action === 'create') {
      nonce = b.nonce
      email = b.email
      assert.match(email, /^sigap-[0-9a-f]{40}@accounts\.example\.com$/)
      assert.match(nonce, /^[0-9A-F]{64}$/)
      return Response.json({ id: 'test' })
    }
    assert.equal(b.id, 'test')
    if (b.action === 'undo') {
      assert.equal(b.nonce, nonce)
      return Response.json({ ok: true })
    }
    assert.equal(b.email, email)
    return Response.json({ valid: b.password === 'test-pass1234' })
  })
  const account = await service.create('test-pass1234')
  const stored = { auth_id: account.id, auth_email: account.email }
  assert.equal(await service.verify(stored, 'incorrect-pass'), false)
  assert.equal(await service.verify(stored, 'test-pass1234'), true)
  await service.undo(account.id, account.nonce)
  const rejected = edgeIdentity(url, key, async () => Response.json({ valid: true }, { status: 401 }))
  await assert.rejects(rejected.verify(stored, 'invalid'), { status: 503 })
})

test('Only the application role can access private tables and it cannot change their structure', async (t) => {
  const pg = await PGlite.create()
  t.after(() => pg.close())
  await pg.exec('CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;')
  const dir = path.join(__dirname, '../supabase/migrations')
  for (const name of fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort())
    await pg.exec(fs.readFileSync(path.join(dir, name), 'utf8'))
  await pg.exec(fs.readFileSync(path.join(__dirname,'../server/phase2-schema.sql'),'utf8'))
  for (const role of ['authenticated', 'anon', 'service_role']) {
    await pg.exec('SET ROLE ' + role)
    await assert.rejects(pg.query('SELECT * FROM sigap.users'), /permission denied/)
    await assert.rejects(pg.query('SELECT * FROM sigap.guardian_links'), /permission denied/)
    await assert.rejects(pg.query('SELECT * FROM sigap.entitlements'), /permission denied/)
    await pg.exec('RESET ROLE')
  }
  await pg.exec('SET ROLE sigap_app; SET search_path=pg_catalog,sigap')
  assert.equal((await pg.query('SELECT * FROM guardian_links')).rows.length,0)
  await pg.query("INSERT INTO settings(key,value) VALUES('demo','[]')")
  assert.equal((await pg.query('SELECT * FROM settings')).rows.length, 2)
  await assert.rejects(pg.query('ALTER TABLE sigap.users ADD secret text'), /owner/)
  await assert.rejects(pg.query('CREATE TABLE sigap.unauthorized(id int)'), /permission denied/)
})
