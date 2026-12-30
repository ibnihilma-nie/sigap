'use strict'
async function api(op, body) {
  if (preview) return preview.request(op, body)
  let res, payload
  try {
    res = await fetch(
      '/api/' + op,
      body === undefined
        ? { cache: 'no-store' }
        : {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Sigap': '1',
              'X-Account': String(state.user?.id || 0)
            },
            body: JSON.stringify(body)
          }
    )
    payload = await res.json()
  } catch {
    throw new Error('SIGAP belum bisa terhubung ke server. Coba lagi atau hubungi pengelola sekolah.')
  }
  if (!res.ok) {
    if (res.status === 401 && state.user) location.reload()
    throw new Error(payload.error)
  }
  return payload
}
let revision = 0
async function refresh(initial = false) {
  const version = ++revision
  const data = await api('state')
  if (version !== revision) return
  if (!initial && data.user?.id !== state.user?.id) {
    location.reload()
    return
  }
  const { chats, materials, events, ...account } = data
  Object.assign(state, {
    schedule: null,
    ...account,
    role: data.user?.role || 'siswa',
    events: new Set(events),
    threads: chats || [],
    skin: data.user?.skin || 'auto'
  })
  if (state.quiz?.id && state.quiz.id !== state.schedule?.id) {
    state.quiz = null
    notify('Jadwal tes berubah. Buka kembali Mental Mapping.')
  }
  modules = baseModules.map((m) => ({ ...m, hidden: data.hidden.includes(m.id) }))
  for (const m of materials || []) {
    const type = m.seminar ? 'Seminar' : m.hasPdf || !m.url ? 'Modul' : 'Video'
    modules.push({
      ...m,
      type,
      meta: m.seminar ? (m.price>0?'Orang tua · Rp'+Number(m.price).toLocaleString('id-ID'):m.audience === 'siswa' ? 'Siswa · Gratis' : 'Orang tua · Premium') + ' · ' + dateText(m.seminar) : m.school ? 'Materi sekolah' : 'SIGAP',
      symbol: m.seminar ? 'CalendarDays' : type === 'Video' ? 'CirclePlay' : 'BookOpen',
      body: [m.body || m.title],
      source: 'Tonton di YouTube'
    })
  }
}
async function save(op, body, message) {
  const result = await api(op, body)
  await refresh()
  render()
  if (message) notify(message)
  return result
}
function authenticate(register) {
  return async (data) => {
    const { destination, path, reportPath } = state
    const values = Object.fromEntries(data)
    if (values.code) values.code = values.code.trim()
    await api(register ? 'register' : 'login', values)
    for (const key of Object.keys(state)) delete state[key]
    Object.assign(state, blankState())
    await refresh(true)
    await restoreChat()
    if (destination === 'lapor' && state.role === 'siswa') state.reportPath = reportPath || path
    go(destination && allowed(destination) ? destination : state.role)
  }
}
forms.login = authenticate(false)
forms.register = authenticate(true)
function joinForm() {
  return `<form class="panel stack" data-form="join"><h2>Hubungkan sekolahmu</h2>
  <p>Mintalah kode sekolah kepada Guru BK untuk menghubungkan akunmu.</p>
  <label>Kode sekolah<input name="code" required maxlength="32" autocomplete="off"></label>
  <button class="button">Hubungkan sekolah</button>${btn('talk', 'Cara menghubungi Guru BK', 'MessageCircle', 'inline')}</form>`
}
forms.join = async (data) => {
  await save('join', { code: data.get('code') }, 'Sekolah terhubung.')
}
async function fileData(file, kind = 'pdf') {
  if (!file?.name) return null
  if (preview) throw new Error('Gunakan teks atau tautan YouTube selama mode coba.')
  if (file.size > 5242880) throw new Error('Ukuran maksimal 5 MB.')
  // A 2.5 MiB part fits under the Vercel request cap even with base64 encoding.
  if (file.size <= 2621440) return encodeFile(file)
  const { ticket } = await api('upload-part', { kind, part: await encodeFile(file.slice(0, 2621440)) })
  return { ticket, rest: await encodeFile(file.slice(2621440)) }
}
function encodeFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Berkas gagal dibaca.'))
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.readAsDataURL(file)
  })
}
function nextSteps(items) {
  const links = items.filter(([route]) => !state.user || allowed(route) || publicRoutes.includes(route))
  return links.length
    ? `<div class="notice next"><b>Langkah selanjutnya</b><div class="row">${links.map(([route, title, sym]) => link(route, title, sym, 'inline')).join('')}</div></div>`
    : ''
}
async function runAction(fn, args, trigger) {
  if (!fn || trigger?.dataset.busy) return
  if (trigger) {
    trigger.dataset.busy = 'true'
    trigger.disabled = true
  }
  try {
    await fn(...args)
  } catch (error) {
    if (modal.open) {
      let el = qs('[role=alert]', modal)
      if (!el) {
        el = document.createElement('p')
        el.role = 'alert'
        el.className = 'critical'
        modal.append(el)
      }
      el.textContent = error.message
      el.scrollIntoView({ block: 'nearest' })
    } else notify(error.message)
  } finally {
    if (trigger) {
      delete trigger.dataset.busy
      trigger.disabled = false
    }
  }
}
async function boot() {
  try {
    await refresh(true)
    await restoreChat()
  } catch (e) {
    state.offline = true
    notify(e.message)
  }
  render()
}
