'use strict'
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { openStore } = require('./store')
const { handler } = require('./handler')

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
}
async function createServer({ filename = 'data/sigap.sqlite', adminPassword, origin, database } = {}) {
  if (!database && filename !== ':memory:')
    fs.mkdirSync(path.dirname(filename), { recursive: true, mode: 0o700 })
  const db = database || (await openStore(filename, adminPassword))
  const serve = handler(() => db, { origin })
  const server = http.createServer((req, res) => {
    const url = req.url.split('?')[0]
    if (url.startsWith('/api/')) return serve(req, res)
    const file = url === '/' ? '/index.html' : url
    const filename = path.join(__dirname, '..', file)
    if (
      req.method !== 'GET' ||
      !/^\/(index\.html|assets\/founders\/[a-z]+\.(jpeg|webp)|(js|styles|assets)\/[\w-]+\.(css|js|svg|woff2|webp|jpeg))$/.test(file) ||
      !fs.existsSync(filename)
    ) {
      res.writeHead(404)
      return res.end('Tidak ditemukan.')
    }
    res.setHeader('Content-Type', types[path.extname(file)])
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('Cache-Control', 'no-cache')
    return res.end(fs.readFileSync(filename))
  })
  server.on('close', () => db.close())
  return server
}
async function start() {
  process.umask(0o077)
  const port = Number(process.env.PORT || 3000)
  const host = process.env.HOST || '127.0.0.1'
  const database =
    process.env.SIGAP_USE_SUPABASE === '1' ? await require('./supabase').openSupabase(process.env) : null
  const server = await createServer({
    database,
    filename: process.env.SIGAP_DB,
    adminPassword: process.env.SIGAP_ADMIN_PASSWORD,
    origin: process.env.SIGAP_ORIGIN
  })
  server.listen(port, host, () => console.log('SIGAP http://' + host + ':' + port))
}
if (require.main === module)
  start().catch((e) => {
    console.error(e.sigap ? e.message : e.code || e.name)
    process.exitCode = 1
  })
module.exports = { createServer }
