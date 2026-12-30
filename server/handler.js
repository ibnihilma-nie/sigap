'use strict'
const { digest, access, check, canAttend } = require('./store')
const { api } = require('./api')

async function payload(req, op) {
  const max = ['material', 'report', 'upload-part'].includes(op) ? 7100000 : 300000
  let raw = req.body
  if (raw === undefined) {
    const chunks = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.length
      check(size <= max, 'Data terlalu besar.', 413)
      chunks.push(chunk)
    }
    raw = Buffer.concat(chunks)
  }
  if (Buffer.isBuffer(raw)) raw = raw.toString()
  if (typeof raw === 'string') {
    check(Buffer.byteLength(raw) <= max, 'Data terlalu besar.', 413)
    try {
      raw = JSON.parse(raw)
    } catch {
      check(false)
    }
  } else check(Buffer.byteLength(JSON.stringify(raw)) <= max, 'Data terlalu besar.', 413)
  check(raw && typeof raw === 'object' && !Array.isArray(raw))
  return raw
}
function localLimiter() {
  const rate = new Map()
  return (key, max) => {
    const now = Date.now()
    if (rate.size > 10000) for (const [k, v] of rate) if (v.until < now) rate.delete(k)
    if (!rate.has(key) || rate.get(key).until < now) rate.set(key, { count: 0, until: now + 60000 })
    check(++rate.get(key).count <= max, 'Terlalu banyak percobaan. Tunggu sebentar.', 429)
  }
}
async function download(store, op, u) {
  check(u, 'Masuk terlebih dahulu.', 401)
  const [kind, id] = op.split('/')
  const row =
    kind === 'module'
      ? await store.get(
          `SELECT pdf AS bytes,'application/pdf' AS mime,seminar,audience FROM materials
     WHERE id=? AND hidden=0 AND (school IS NULL OR school=?)`,
          id || '',
          u.school
        )
      : kind === 'evidence'
        ? await store.get(
            `SELECT file AS bytes,mime FROM reports WHERE id=? AND school=? AND (owner=? OR ?='bk')`,
            id || '',
            u.school,
            u.id,
            u.role
          )
        : null
  access(row?.bytes)
  if (row.seminar) {
    const inv=await store.get('SELECT price FROM seminar_inventory WHERE material=?',id)
    if(Number(inv?.price)>0)access(u.role==='admin'||(u.role==='keluarga'&&await store.get('SELECT ticket FROM seminar_tickets WHERE material=? AND owner=?',id,u.id)))
    else access(u.role === 'bk' || canAttend(u, row.audience))
  }
  return { file: row, kind }
}
function handler(database, { origin, hosted = false } = {}) {
  const localLimit = localLimiter()
  return async function serve(req, res) {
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
      const url = new URL(req.url, 'http://localhost')
      const op = ['/api', '/api/', '/api/sigap'].includes(url.pathname)
        ? url.searchParams.get('path') || req.query?.path || ''
        : url.pathname.slice(5)
      check(
        typeof op === 'string' && /^[a-z-]+(?:\/[A-Za-z0-9-]+)?$/.test(op),
        'Alamat API tidak valid.',
        404
      )
      const key = req.headers.cookie?.match(/(?:^|;\s*)sigap=([A-F0-9]{64})\b/)?.[1] || ''
      const publicOrigin = origin || (hosted ? 'https://' : 'http://') + req.headers.host
      const read = req.method === 'GET'
      const webhook = op === 'qris-webhook' && req.method==='POST'
      if(webhook){
        access(req.headers['content-type']?.split(';')[0]==='application/json')
        const event=await payload(req,op)
        const config=require('./qris').settings()
        access(require('./qris').signature(event,config.key))
        const db=await database()
        const result=await db.transaction(store=>require('./qris').webhook(store,event,config))
        return json(result)
      }
      if (!read) {
        access(
          req.method === 'POST' &&
            req.headers['content-type']?.split(';')[0] === 'application/json' &&
            req.headers['x-sigap'] === '1'
        )
        access(!req.headers.origin || req.headers.origin === publicOrigin)
      }
      const b = read ? null : await payload(req, op)
      const db = await database()
      if (!read) {
        const sensitive = ['register', 'login', 'apply', 'join', 'start-mapping'].includes(op)
        const ip = hosted ? req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'] : null
        const actor =
          key && !['login', 'register', 'apply'].includes(op)
            ? key
            : ip || req.socket?.remoteAddress || 'local'
        await (db.limit || localLimit)((sensitive ? op : 'general') + ':' + actor, sensitive ? 15 : 240)
      }
      const result = await db.transaction(async (store) => {
        const u = key ? await store.session(key) : null
        if (read) return op === 'state' ? { body: await store.snapshot(u) } : download(store, op, u)
        if (op === 'logout' || op === 'register' || op === 'login') {
          const next = op === 'logout' ? '' : await store.auth(op === 'register', b)
          if (key) await store.run('DELETE FROM sessions WHERE key=?', digest(key))
          return { body: {}, cookie: next }
        }
        if (u && op !== 'apply')
          check(Number(req.headers['x-account']) === u.id, 'Akun telah berubah. Muat ulang halaman.', 409)
        return { body: await api(store, op, b, u) }
      })
      if (result.cookie !== undefined) {
        res.setHeader(
          'Set-Cookie',
          'sigap=' +
            result.cookie +
            '; HttpOnly; SameSite=Lax; Path=/; Max-Age=' +
            (result.cookie ? 28800 : 0) +
            (hosted || publicOrigin.startsWith('https:') ? '; Secure' : '')
        )
      }
      if (result.file) {
        const { bytes, mime } = result.file
        res.setHeader('Content-Type', mime)
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="sigap-' + result.kind + '.' + mime.split('/')[1] + '"'
        )
        res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox")
        // Stream downloads so a full 5 MiB file can pass the function payload limit.
        for (let i = 0; i < bytes.length; i += 65536) res.write(bytes.subarray(i, i + 65536))
        return res.end()
      }
      return json(result.body)
    } catch (error) {
      const known = error.sigap === true
      if (!known) console.error('SIGAP API:', error.code || error.name)
      if (res.headersSent) return res.end()
      return json(
        { error: known ? error.message : 'Server belum siap. Hubungi pengelola SIGAP.' },
        known ? error.status : 503
      )
    }
  }
}
module.exports = { handler }
