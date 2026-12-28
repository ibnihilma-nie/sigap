'use strict'
// A preview is an isolated page load. No cookies, account data or real API calls
// are used by this adapter. Only the server decides access in the regular app.
const initialRole = new URLSearchParams(location.search).get('coba')
const preview = Object.hasOwn(roles, initialRole) ? createPreview(initialRole) : null

function premiumLink() {
  return preview
    ? btn('tryChat', 'Buka SIGI Chat Premium', 'Crown', 'inline trial-link')
    : `<a class="inline trial-link" href="?coba=siswa#sigi">${icon('Crown', 19)}Coba Premium</a>`
}
function exploreEntry() {
  return `<div class="trial-entry">${premiumLink()}${btn('explore', preview ? 'Ganti peran' : 'Pilih peran tanpa masuk', 'ChevronRight', 'inline trial-pick')}</div>`
}
function exitPreview(route = 'beranda') {
  return `<a class="inline" href="./#${route}">${icon('LogOut', 17)}${route === 'lapor' ? 'Buka SIGAP untuk melapor' : 'Keluar'}</a>`
}
function previewBar() {
  return `<section class="trial-bar" aria-label="Kontrol mode coba">
    <span>${icon('Crown', 18)}Mode coba · ${roles[state.role][0]}</span>
    <small>Data hanya di tab ini. Laporan tidak dikirim ke sekolah.</small>
    ${btn('explore', 'Ganti peran', 'UsersRound', 'inline')}${exitPreview()}</section>`
}
actions.explore = () => {
  const hints = {
    siswa: 'SIGI Chat Premium, Berani Lapor dan Mental Mapping',
    bk: 'Tinjau laporan, jadwalkan tes dan kelola materi',
    keluarga: 'Panduan, seminar dan konsultasi dengan guru',
    admin: 'Kelola mitra, paket sekolah dan akun uji'
  }
  dialog(
    preview ? 'Ganti peran' : 'Coba SIGAP tanpa masuk',
    `
    <p>Pilih dasbor untuk mencoba fitur Premium gratis. Gunakan data rekaan. Perubahan hilang saat halaman dimuat ulang atau kamu keluar.</p>
    <div class="stack role-list">${Object.entries(roles)
      .map(
        ([role, [name, sym]]) =>
          `<button class="choice" data-action="tryRole" data-value="${role}">
        <span class="tile">${icon(sym, 24)}</span><span><strong>${name}</strong><small>${hints[role]}</small></span>${icon('ChevronRight', 18)}
      </button>`
      )
      .join('')}
    <div class="trial-direct">${premiumLink()}</div></div>`
  )
}
actions.tryRole = (role) => switchPreview(role, role)
actions.tryChat = () => switchPreview('siswa', 'sigi')
async function switchPreview(role, route) {
  if (!Object.hasOwn(roles, role)) return
  const url = '?coba=' + role + '#' + route
  if (!preview) return location.assign(url)
  if (preview.role !== role) {
    preview.role = role
    for (const key of Object.keys(state)) delete state[key]
    Object.assign(state, blankState())
    await refresh(true)
    await restoreChat()
  }
  history.replaceState(null, '', url)
  render(true)
}
if (preview) {
  actions.reset = () =>
    dialog(
      'Keluar dari mode coba?',
      `<p>Data uji di tab ini akan dihapus. Akun SIGAP milikmu tetap seperti semula.</p><div class="row">${btn('close', 'Batal', '', 'button soft')}${exitPreview()}</div>`
    )
  actions.privacy = () =>
    dialog(
      'Privasi mode coba',
      `<p>Gunakan cerita rekaan. Perubahan hanya ada di tab ini dan bisa terlihat saat kamu berganti peran. Laporan tidak terkirim ke sekolah. Muat ulang untuk menghapus data uji.</p>${exitPreview('lapor')}`
    )
}

function createPreview(role) {
  let seq = 100
  const next = () => String(++seq)
  const day = (n) => new Date(Date.now() + 7 * 3600000 + n * 86400000).toISOString().slice(0, 10)
  const groups = mentalMappingGroups()
  let selectedGroups = groups
  let schedule = {
    id: next(),
    start: day(0),
    end: day(7)
  }
  const schoolName = 'SMP Ruang Bersama'
  const schools = [
    {
      id: 1,
      name: schoolName,
      city: 'Jakarta',
      status: 'active',
      plan: 'premium',
      requested: 'premium',
      member: 'COBA2026',
      contact: 'Tim sekolah',
      email: 'sekolah@example.org'
    },
    {
      id: 2,
      name: 'SMP Sahabat Sigi',
      city: 'Depok',
      status: 'pending',
      requested: 'premium',
      contact: 'Tim sekolah',
      email: 'mitra@example.org'
    }
  ]
  const accounts = Object.keys(roles).map((role, i) => ({
    id: i + 1,
    role,
    name: ['Nara', 'Bu Rani', 'Pak Dimas', 'Admin SIGAP'][i],
    active: true,
    school: role === 'admin' ? null : 1,
    schoolName: role === 'admin' ? null : schoolName,
    skin: 'auto',
    plan: 'premium'
  }))
  const chats = {
    siswa: [
      { id: next(), updated: Date.now() - 60000, step: 'start', chats: [[flows.start[0], '09:15', false]] },
      {
        id: next(),
        updated: Date.now() - 3600000,
        step: 'witnessNext',
        path: 'witness',
        safe: true,
        chats: [
          ['Aku melihat teman diejek. Kami sudah di tempat aman.', '08:10', true],
          [flows.witnessNext[0], '08:10', false]
        ]
      },
      {
        id: next(),
        updated: Date.now() - 86400000,
        step: 'learn',
        chats: [
          ['Apa itu perundungan?', '10:20', true],
          [flows.learn[0], '10:20', false]
        ]
      }
    ],
    keluarga: [
      {
        id: next(),
        updated: Date.now() - 3600000,
        step: 'family',
        chats: [[flows.family[0], '08:30', false]]
      }
    ]
  }
  const reports = [
    {
      id: next(),
      name: 'Tanpa nama',
      anon: true,
      role: positions[1],
      type: types[0],
      day: day(-1),
      story: 'Seorang teman dipanggil dengan julukan yang tidak dia sukai saat istirahat.',
      place: 'Kantin',
      safety: safety[0],
      status: statuses[1],
      meeting: day(1),
      time: '09:00',
      log: [
        { status: statuses[0], date: day(-1), note: 'Laporan uji diterima.' },
        { status: statuses[1], date: day(0), note: 'Mari bicarakan bersama di ruang BK.' }
      ]
    }
  ]
  const checks = [],
    hidden = new Set(),
    events = { siswa: new Set(), keluarga: new Set(), bk: new Set(), admin: new Set() }
  const materials = [
    {
      id: next(),
      school: 1,
      audience: 'siswa',
      title: 'Berani bersuara saat teman dirundung',
      body: 'Latihan bersama Guru BK di aula sekolah pukul 10.00 WIB. Terbuka untuk seluruh siswa.',
      seminar: day(4)
    },
    {
      id: next(),
      school: 1,
      audience: 'keluarga',
      title: 'Mendengarkan cerita anak',
      body: 'Diskusi bersama Guru BK di aula sekolah pukul 09.00 WIB.',
      seminar: day(5)
    }
  ]
  const appointments = [
    { id: next(), topic: 'Dukungan untuk anak', date: day(2), time: '11:00', name: accounts[2].name }
  ]
  const demo = { role, request }
  function request(op, b = {}) {
    const role = demo.role
    const user = accounts.find((a) => a.role === role)
    const plan = schools.find(s => s.id === user.school)?.plan || user.plan
    const canAttend = m => role === m.audience && (role === 'siswa' || (role === 'keluarga' && plan === 'premium'))
    const threads = chats[role] || []
    const byId = (list) => list.find((x) => x.id === b.id)
    switch (op) {
      case 'state':
        return {
          today: day(0),
          user: { ...user, plan },
          hidden: [...hidden],
          partners: [],
          schools: role === 'admin' ? schools : [],
          accounts: role === 'admin' ? accounts : [],
          chats: threads.map(({ id, updated }) => ({ id, updated })),
          events: materials.filter(m => events[role].has(m.id) && canAttend(m) && !hidden.has(m.id)).map(m => m.id),
          materials: materials.filter(m => !m.seminar || role === 'bk' || role === 'admin' || canAttend(m))
            .map((m) => ({ ...m, hidden: hidden.has(m.id) })),
          appointments: ['keluarga', 'bk'].includes(role) ? appointments : [],
          reports: ['siswa', 'bk'].includes(role)
            ? reports.map((r) => ({ ...r, own: role === 'siswa' }))
            : [],
          schedule: ['siswa', 'bk'].includes(role)
            ? {
                ...schedule,
                remind: schedule.start === day(3),
                titles: selectedGroups.map((g) => g.title),
                count: selectedGroups.reduce((total, g) => total + g.questions.length, 0)
              }
            : null,
          member: schools.find((s) => s.id === user.school)?.member,
          checks: role === 'bk' ? checks : [],
          groups: groups.map((g) => ({ id: g.id, title: g.title, count: g.questions.length }))
        }
      case 'skin':
        user.skin = b.skin
        break
      case 'thread':
        return structuredClone(byId(threads))
      case 'chat': {
        const saved = { id: b.id || next(), updated: Date.now() }
        if (b.id) threads.splice(threads.indexOf(byId(threads)), 1)
        threads.unshift({ ...structuredClone(b), ...saved })
        if (threads.length > 20) threads.pop()
        return saved
      }
      case 'delete-chat':
        if (byId(threads)) threads.splice(threads.indexOf(byId(threads)), 1)
        break
      case 'report': {
        const id = next()
        reports.unshift({
          ...b,
          id,
          name: b.anon ? 'Tanpa nama' : user.name,
          status: statuses[0],
          log: [{ status: statuses[0], date: day(0), note: 'Laporan uji tersedia di dasbor coba Guru BK.' }]
        })
        return { id }
      }
      case 'review': {
        const r = byId(reports)
        if (!statuses.includes(b.status)) throw Error('Pilih status laporan.')
        Object.assign(r, {
          meeting: b.date,
          time: b.time,
          status: b.status,
          family: b.family,
          referral: b.referral
        })
        r.log.push({ date: day(0), status: b.status, note: b.note })
        break
      }
      case 'schedule': {
        if (role !== 'bk') throw Error('Jadwal hanya bisa diatur oleh Guru BK.')
        const selected = groups.filter((g) => b.groups.includes(g.id))
        if (!selected.length || b.end < b.start) throw Error('Pilih kelompok dan periksa tanggal tes.')
        selectedGroups = selected
        schedule = {
          ...schedule,
          id: next(),
          start: b.start,
          end: b.end,
          shared: false,
          done: false
        }
        break
      }
      case 'start-mapping':
      case 'finish':
      case 'share':
        if (role !== 'siswa' || b.id !== schedule.id || day(0) < schedule.start || day(0) > schedule.end)
          throw Error('Periksa kembali jadwal tes.')
        if (op === 'share') {
          if (!schedule.done || schedule.shared || b.consent !== true) throw Error('Periksa kembali izin berbagi.')
          checks.unshift({ name: user.name, summary: b.summary, date: day(0) })
          schedule.shared = true
        } else if (schedule.done) throw Error('Tes sudah selesai.')
        else if (op === 'start-mapping') return { id: schedule.id, groups: selectedGroups }
        else schedule.done = true
        break
      case 'consult':
        appointments.unshift({ ...b, id: next(), name: user.name })
        break
      case 'confirm':
        byId(appointments).confirmed = true
        break
      case 'cancel':
        if (byId(appointments)) appointments.splice(appointments.indexOf(byId(appointments)), 1)
        break
      case 'event': {
        const item = byId(materials)
        if (!item?.seminar || item.seminar < day(0) || hidden.has(item.id) || !canAttend(item))
          throw Error('Seminar ini tidak tersedia untuk akunmu.')
        events[role][b.cancel ? 'delete' : 'add'](b.id)
        break
      }
      case 'material': {
        if (b.seminar && (role !== 'bk' || b.seminar < day(0) ||
          !(b.audience === 'siswa' || (b.audience === 'keluarga' && plan === 'premium'))))
          throw Error('Periksa peserta, paket, dan tanggal seminar.')
        let url = ''
        if (b.url) {
          const match = b.url.match(
            /^https:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})(?:[?&#].*)?$/
          )
          if (!match) throw Error('Masukkan tautan video YouTube yang valid.')
          url = 'https://www.youtube.com/watch?v=' + match[1]
        }
        if (!url && !b.body) throw Error('Isi materi atau tambahkan tautan video.')
        materials.unshift({
          id: next(),
          title: b.title,
          body: b.body,
          seminar: b.seminar,
          audience: b.seminar ? b.audience : null,
          url,
          school: user.school
        })
        break
      }
      case 'toggle-material':
        hidden[hidden.has(b.id) ? 'delete' : 'add'](b.id)
        break
      case 'apply':
        schools.unshift({ ...b, id: Number(next()), requested: b.plan, status: 'pending' })
        break
      case 'school': {
        const school = schools.find((s) => s.id === Number(b.id))
        if (b.action === 'disable') school.status = 'disabled'
        else if (b.action === 'invite') school.invite = 'GURU' + next()
        else
          Object.assign(school, {
            status: 'active',
            plan: b.action,
            member: school.member || 'KODE' + next(),
            invite: 'GURU' + next()
          })
        break
      }
      case 'account': {
        const account = accounts.find((a) => a.id === Number(b.id))
        account.active = !account.active
        break
      }
      default:
        throw Error('Fitur ini memerlukan akun SIGAP.')
    }
    return {}
  }
  return demo
}
