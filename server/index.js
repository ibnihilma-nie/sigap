'use strict'
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { openStore, digest, access, check } = require('./store')
const { api } = require('./api')

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
}
async function createServer({ filename = 'data/sigap.sqlite', adminPassword, origin } = {}) {
  if (filename !== ':memory:') fs.mkdirSync(path.dirname(filename), { recursive: true, mode: 0o700 })
  const store = await openStore(filename, adminPassword)
  const rate = new Map()
  function limit(key, max) {
    const now = Date.now()
    if (rate.size > 10000) for (const [k, v] of rate) if (v.until < now) rate.delete(k)
    if (!rate.has(key) || rate.get(key).until < now) rate.set(key, { count: 0, until: now + 60000 })
    check(++rate.get(key).count <= max, 'Terlalu banyak percobaan. Tunggu sebentar.', 429)
  }
  const server = http.createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
    const json = (body, status = 200) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify(body))
    }
    try {
      const url = req.url.split('?')[0]
      if (!url.startsWith('/api/')) {
        const file = url === '/' ? '/index.html' : url
        check(
          req.method === 'GET' &&
            /^\/(index\.html|(js|styles|assets)\/[\w-]+\.(css|js|svg|woff2|webp))$/.test(file),
          'Tidak ditemukan.',
          404
        )
        const filename = path.join(__dirname, '..', file)
        check(fs.existsSync(filename), 'Tidak ditemukan.', 404)
        res.setHeader('Content-Type', types[path.extname(file)])
        return res.end(fs.readFileSync(filename))
      }
      const key = req.headers.cookie?.match(/(?:^|;\s*)sigap=([A-F0-9]{64})\b/)?.[1] || ''
      const u = store.session(key)
      const op = url.slice(5)
      if (req.method === 'GET') {
        if (op === 'state') return json(store.snapshot(u))
        const [kind, id] = op.split('/')
        check(u, 'Masuk terlebih dahulu.', 401)
        const row =
          kind === 'module'
            ? store.get(
                `SELECT pdf AS bytes,'application/pdf' AS mime FROM materials
          WHERE id=? AND hidden=0 AND (school IS NULL OR school=?)`,
                id || '',
                u.school
              )
            : kind === 'evidence'
              ? store.get(
                  `SELECT file AS bytes,mime FROM reports WHERE id=? AND school=? AND (owner=? OR ?='bk')`,
                  id || '',
                  u.school,
                  u.id,
                  u.role
                )
              : null
        access(row?.bytes)
        res.setHeader('Content-Type', row.mime)
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="sigap-' + kind + '.' + row.mime.split('/')[1] + '"'
        )
        res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox")
        return res.end(row.bytes)
      }
      access(
        req.method === 'POST' &&
          req.headers['content-type'] === 'application/json' &&
          req.headers['x-sigap'] === '1'
      )
      const publicOrigin = origin || 'http://' + req.headers.host
      access(!req.headers.origin || req.headers.origin === publicOrigin)
      const sensitive = ['register', 'login', 'apply', 'join', 'unlock'].includes(op)
      limit((sensitive ? op : 'general') + ':' + (u?.id || req.socket.remoteAddress), sensitive ? 15 : 240)
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        check(size <= (['material', 'report'].includes(op) ? 7100000 : 300000), 'Data terlalu besar.', 413)
        chunks.push(chunk)
      }
      let b
      try {
        b = JSON.parse(Buffer.concat(chunks).toString())
      } catch {
        check(false)
      }
      check(b && typeof b === 'object' && !Array.isArray(b))
      const cookie = (key, maxAge) =>
        res.setHeader(
          'Set-Cookie',
          'sigap=' +
            key +
            '; HttpOnly; SameSite=Lax; Path=/; Max-Age=' +
            maxAge +
            (publicOrigin.startsWith('https:') ? '; Secure' : '')
        )
      if (op === 'logout' || op === 'register' || op === 'login') {
        const next = op === 'logout' ? '' : await store.auth(op === 'register', b)
        store.run('DELETE FROM sessions WHERE key=?', digest(key))
        cookie(next, next ? 28800 : 0)
        return json({})
      }
      if (u && op !== 'apply')
        check(Number(req.headers['x-account']) === u.id, 'Akun telah berubah. Muat ulang halaman.', 409)
      return json(api(store, op, b, u))
    } catch (error) {
      if (!error.status) console.error('Server:', error.code || error.name)
      json({ error: error.status ? error.message : 'Permintaan gagal diproses.' }, error.status || 500)
    }
  })
  server.on('close', () => store.db.close())
  return server
}

if (require.main === module) {
  process.umask(0o077)
  const port = Number(process.env.PORT || 3000)
  const host = process.env.HOST || '127.0.0.1'
  createServer({
    filename: process.env.SIGAP_DB,
    adminPassword: process.env.SIGAP_ADMIN_PASSWORD,
    origin: process.env.SIGAP_ORIGIN
  })
    .then((server) => server.listen(port, host, () => console.log('SIGAP http://' + host + ':' + port)))
    .catch((e) => {
      console.error(e.message)
      process.exitCode = 1
    })
}
module.exports = { createServer }
