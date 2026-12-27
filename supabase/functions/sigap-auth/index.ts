// A dedicated Vercel credential authorizes only these account operations.
// Supply its SHA-256 digest during deployment. Never insert the secret itself.
import { createClient } from 'npm:@supabase/supabase-js@2.121.0'
import { timingSafeEqual, createHash } from 'node:crypto'
import { Buffer } from 'node:buffer'

const fingerprint = 'SIGAP_AUTH_SHA256'
const digest = (val: string) => createHash('sha256').update(val).digest()
const reply = (data: object, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })

Deno.serve(async (req) => {
  const candidate = req.headers.get('x-sigap-service') || ''
  if (
    req.method !== 'POST' ||
    !/^[0-9a-f]{64}$/.test(fingerprint) ||
    !timingSafeEqual(digest(candidate), Buffer.from(fingerprint, 'hex'))
  ) {
    return reply({ error: 'unauthorized' }, 401)
  }
  try {
    const { action, email, password, id, nonce } = await req.json()
    const secret =
      JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default ||
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!secret) throw new Error('auth unavailable')
    const client = createClient(Deno.env.get('SUPABASE_URL')!, secret, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false }
    })
    if (action === 'undo') {
      // Only the caller that just created the account knows the rollback nonce.
      if (!/^[A-F0-9]{64}$/.test(nonce) || typeof id !== 'string') return reply({}, 400)
      const {
        data: { user }
      } = await client.auth.admin.getUserById(id)
      if (
        !user ||
        user.app_metadata.sigap_signup !== digest(nonce).toString('hex') ||
        Date.now() - Date.parse(user.created_at) > 120000 ||
        user.last_sign_in_at
      )
        return reply({}, 403)
      const { error } = await client.auth.admin.deleteUser(id)
      return error ? reply({}, 503) : reply({ ok: true })
    }
    if (
      !/^sigap-[a-f0-9]{40}@accounts\.example\.com$/.test(email) ||
      typeof password !== 'string' ||
      password.length < 10 ||
      password.length > 128
    )
      return reply({}, 400)
    if (action === 'create' && /^[A-F0-9]{64}$/.test(nonce)) {
      const { data, error } = await client.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: { sigap_signup: digest(nonce).toString('hex') }
      })
      if (error || !data.user)
        return reply({ weak: error?.code === 'weak_password' }, error?.status === 429 ? 429 : 422)
      return reply({ id: data.user.id })
    }
    if (action === 'verify') {
      const { data, error } = await client.auth.signInWithPassword({ email, password })
      if (error?.status === 429) return reply({}, 429)
      if (error && error.code !== 'invalid_credentials') return reply({}, 503)
      // No Supabase access/refresh tokens leave this function.
      if (data.session) await client.auth.signOut({ scope: 'local' })
      return reply({ valid: !!data.user && data.user.id === id })
    }
    return reply({}, 400)
  } catch {
    return reply({}, 503)
  }
})
