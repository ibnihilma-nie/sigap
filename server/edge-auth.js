'use strict'
const { code, check } = require('./store')

// Restrict Vercel to account creation and verification. Supabase keeps its own admin key.
function edgeIdentity(endpoint, token, request = fetch) {
  const url = new URL('/functions/v1/sigap-auth', endpoint)
  check(
    url.protocol === 'https:' &&
      /^[a-z0-9]+\.supabase\.co$/.test(url.hostname) &&
      /^[a-f0-9]{64}$/.test(token),
    'Periksa konfigurasi akun SIGAP.',
    503
  )
  async function call(payload) {
    const res = await request(url, {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', 'X-Sigap-Service': token },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000)
    })
    check(res.status !== 429, 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.', 429)
    const data = await res.json()
    check(!data.weak, 'Gunakan kata sandi yang lebih kuat.', 400)
    check(res.ok, 'Layanan akun Supabase belum tersedia. Hubungi pengelola SIGAP.', 503)
    return data
  }
  return {
    async create(password) {
      const email = 'sigap-' + code(20).toLowerCase() + '@accounts.example.com'
      const nonce = code(32)
      const { id } = await call({ action: 'create', email, password, nonce })
      check(id, 'Pendaftaran belum berhasil.', 503)
      return { id, email, nonce }
    },
    async verify(found, password) {
      const { valid } = await call({ action: 'verify', id: found.auth_id, email: found.auth_email, password })
      return valid === true
    },
    async undo(id, nonce) {
      await call({ action: 'undo', id, nonce })
    }
  }
}
module.exports = { edgeIdentity }
