'use strict'
const { groups, code, day, dateLabel, date, str, oneOf, check, access } = require('./store')

function youtube(input) {
  let url
  try {
    url = new URL(str(input, 1000))
  } catch {
    check(false, 'Periksa tautan YouTube.')
  }
  const host = url.hostname.replace(/^(www\.|m\.)/, '')
  const [, path, id] = url.pathname.split('/')
  const video =
    host === 'youtu.be'
      ? path
      : host === 'youtube.com'
        ? path === 'watch'
          ? url.searchParams.get('v')
          : ['shorts', 'embed', 'live'].includes(path)
            ? id
            : null
        : null
  check(
    url.protocol === 'https:' && video && /^[\w-]{11}$/.test(video),
    'Gunakan tautan video YouTube yang valid.'
  )
  return 'https://www.youtube.com/watch?v=' + video
}

function attachment(input, pdfOnly = false) {
  if (!input) return { bytes: null, mime: null }
  const bytes = Buffer.from(str(input, 7000000), 'base64')
  check(bytes.length <= 5242880, 'Ukuran berkas maksimal 5 MB.')
  const pdf = bytes.subarray(0, 5).toString() === '%PDF-' && bytes.subarray(-1024).includes('%%EOF')
  const signature = bytes.subarray(0, 8).toString('hex')
  const mime = pdf
    ? 'application/pdf'
    : signature.startsWith('ffd8ff')
      ? 'image/jpeg'
      : signature === '89504e470d0a1a0a'
        ? 'image/png'
        : null
  check(mime && (!pdfOnly || pdf), 'Berkas tidak valid atau format tidak didukung.')
  return { bytes, mime }
}
const clock = (t) => {
  check(typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t), 'Jam tidak valid.')
  return t
}
const statuses = ['Diterima', 'Ditinjau', 'Dalam pendampingan', 'Selesai']
function api(store, op, b, u) {
  const { get, run, findSchool } = store
  if (op === 'apply') {
    const email = str(b.email, 160).toLowerCase()
    check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Email sekolah tidak valid.')
    run(
      'INSERT INTO schools(name,city,email,contact,listed,requested) VALUES(?,?,?,?,?,?)',
      str(b.name, 100),
      str(b.city, 80),
      email,
      str(b.contact, 80),
      Number(b.listed === true),
      oneOf(b.plan, ['free', 'premium'])
    )
    return {}
  }
  check(u, 'Masuk dulu untuk melanjutkan.', 401)
  const { id, role, school } = u
  const admin = () => access(role === 'admin')
  const teacher = () => access(role === 'bk' && school)
  const student = () => access(role === 'siswa' && school)
  const canChat = () => access(['siswa', 'keluarga'].includes(role))
  const premium = u.plan === 'premium'
  switch (op) {
    case 'upgrade':
      teacher()
      run("UPDATE schools SET requested='premium' WHERE id=? AND plan='free'", school)
      break
    case 'school': {
      admin()
      const s = get('SELECT * FROM schools WHERE id=?', Number(b.id))
      check(s)
      if (b.action === 'invite') {
        access(s.status === 'active')
        run('UPDATE schools SET invite=? WHERE id=?', code(), s.id)
      } else if (b.action === 'disable') {
        run("UPDATE schools SET status='disabled',invite=NULL WHERE id=?", s.id)
        run('DELETE FROM sessions WHERE owner IN (SELECT id FROM users WHERE school=?)', s.id)
      } else {
        const plan = oneOf(b.action, ['free', 'premium'])
        check(b.confirm === true, 'Konfirmasi verifikasi sekolah terlebih dahulu.')
        run(
          "UPDATE schools SET status='active',plan=?,requested=?,member=?,invite=? WHERE id=?",
          plan,
          plan,
          s.member || code(5),
          s.status === 'active' ? s.invite : code(),
          s.id
        )
      }
      break
    }
    case 'account': {
      admin()
      const target = Number(b.id)
      check(target !== id)
      run("UPDATE users SET active=1-active WHERE id=? AND role!='admin'", target)
      run('DELETE FROM sessions WHERE owner=?', target)
      break
    }
    case 'join':
      access(!school && ['siswa', 'keluarga'].includes(role))
      run('UPDATE users SET school=? WHERE id=?', findSchool(b.code), id)
      break
    case 'schedule': {
      teacher()
      check(date(b.start) >= day() && date(b.end) >= b.start, 'Periksa rentang tanggal tes.')
      const selected = groups
        .filter((g) => Array.isArray(b.groups) && b.groups.includes(g.id))
        .map((g) => g.id)
      check(selected.length, 'Pilih setidaknya satu kelompok.')
      const existing = get('SELECT id FROM schedules WHERE school=?', school)
      check(
        !existing || existing.id === b.replace,
        'Jadwal berubah. Muat ulang sebelum mengganti jadwal.',
        409
      )
      run(
        'INSERT OR REPLACE INTO schedules VALUES(?,?,?,?,?,?)',
        code(),
        school,
        b.start,
        b.end,
        code(4),
        JSON.stringify(selected)
      )
      break
    }
    case 'unlock':
    case 'finish':
    case 'share': {
      student()
      const s = get('SELECT * FROM schedules WHERE school=?', school)
      check(s && s.start <= day() && day() <= s.end, 'Tes belum dibuka atau sudah ditutup.')
      const r = get('SELECT * FROM reflections WHERE owner=? AND schedule=?', id, s.id)
      if (op === 'unlock') {
        check(
          str(b.token, 24).toUpperCase() === s.token,
          'Token tidak cocok. Periksa kode dari Guru BK.',
          403
        )
        check(!r?.completed, 'Kamu sudah menyelesaikan tes ini.')
        run('INSERT OR IGNORE INTO reflections(schedule,owner,school) VALUES(?,?,?)', s.id, id, school)
        return { id: s.id, groups: groups.filter((g) => JSON.parse(s.groupsJson).includes(g.id)) }
      }
      access(r && s.id === b.id)
      if (op === 'finish') run('UPDATE reflections SET completed=1 WHERE schedule=? AND owner=?', s.id, id)
      else {
        access(r.completed && !r.summary && b.consent === true)
        run(
          'UPDATE reflections SET summary=?,shared=? WHERE schedule=? AND owner=?',
          str(b.summary, 400),
          dateLabel(day()),
          s.id,
          id
        )
      }
      break
    }
    case 'skin':
      canChat()
      run(
        'UPDATE users SET skin=? WHERE id=?',
        oneOf(b.skin, premium ? ['auto', 'classic', 'mint', 'sunset', 'ocean'] : ['auto', 'classic']),
        id
      )
      break
    case 'thread':
    case 'delete-chat':
    case 'chat': {
      canChat()
      const old = b.id ? get('SELECT * FROM chats WHERE owner=? AND id=?', id, str(b.id, 32)) : null
      if (b.id) access(old)
      if (op === 'delete-chat') {
        access(old)
        run('DELETE FROM chats WHERE id=? AND owner=?', old.id, id)
        break
      }
      const latest = get('SELECT id FROM chats WHERE owner=? ORDER BY updated DESC LIMIT 1', id)
      if (old && !premium) access(old.id === latest?.id)
      if (op === 'thread') {
        access(old)
        return { id: old.id, updated: old.updated, ...JSON.parse(old.data) }
      }
      if (old) check(b.updated === old.updated, 'Obrolan telah berubah. Buka kembali percakapan.', 409)
      else if (!premium && latest)
        check(b.replace === latest.id, 'Konfirmasi percakapan baru terlebih dahulu.', 409)
      const chats = b.chats
      check(Array.isArray(chats) && chats.length > 0 && chats.length <= 100)
      for (const row of chats) {
        check(Array.isArray(row) && row.length === 3 && typeof row[2] === 'boolean')
        str(row[0], 600)
        str(row[1], 20)
      }
      const data = JSON.stringify({
        chats,
        step: str(b.step, 24),
        path: b.path ? oneOf(b.path, ['self', 'witness', 'reflect', 'story']) : null,
        safe: b.safe === true
      })
      const thread = old?.id || code()
      const updated = Date.now()
      run('INSERT OR REPLACE INTO chats VALUES(?,?,?,?)', thread, id, updated, data)
      if (premium)
        run(
          'DELETE FROM chats WHERE owner=? AND id NOT IN (SELECT id FROM chats WHERE owner=? ORDER BY updated DESC LIMIT 20)',
          id,
          id
        )
      else if (!old && latest) run('DELETE FROM chats WHERE id=? AND owner=?', latest.id, id)
      return { id: thread, updated }
    }
    case 'material': {
      access(role === 'admin' || role === 'bk')
      if (b.pdf || b.url || b.seminar) teacher()
      const { bytes } = attachment(b.pdf, true)
      const url = b.url ? youtube(b.url) : ''
      const body = str(b.body || '', 1800, 0)
      const seminar = b.seminar ? date(b.seminar) : null
      if (seminar) check(seminar >= day(), 'Pilih tanggal mendatang.')
      check(bytes || url || body, 'Tambahkan PDF, video, atau isi materi.')
      run(
        'INSERT INTO materials(id,school,title,body,url,pdf,seminar) VALUES(?,?,?,?,?,?,?)',
        code(),
        school,
        str(b.title, 120),
        body,
        url,
        bytes,
        seminar
      )
      break
    }
    case 'toggle-material': {
      access(role === 'admin' || role === 'bk')
      const target = str(b.id, 40)
      if (/^base-[0-9]+$/.test(target)) {
        admin()
        const hidden = new Set(
          JSON.parse(get("SELECT value FROM settings WHERE key='hidden'")?.value || '[]')
        )
        if (hidden.has(target)) hidden.delete(target)
        else hidden.add(target)
        run("INSERT OR REPLACE INTO settings VALUES('hidden',?)", JSON.stringify([...hidden]))
      } else {
        run(
          "UPDATE materials SET hidden=1-hidden WHERE id=? AND (school=? OR ?='admin')",
          target,
          school,
          role
        )
      }
      break
    }
    case 'event': {
      const material = str(b.id, 32)
      access(
        get(
          'SELECT id FROM materials WHERE id=? AND (school IS NULL OR school=?) AND hidden=0 AND seminar>=?',
          material,
          school,
          day()
        )
      )
      if (b.cancel) run('DELETE FROM enrollments WHERE material=? AND owner=?', material, id)
      else run('INSERT OR IGNORE INTO enrollments VALUES(?,?)', material, id)
      break
    }
    case 'report': {
      student()
      check(b.agree === true, 'Periksa dan setujui laporan terlebih dahulu.')
      check(
        get("SELECT id FROM users WHERE role='bk' AND school=? AND active=1", school),
        'Belum ada Guru BK aktif. Temui guru tepercaya secara langsung.'
      )
      const { bytes, mime } = attachment(b.evidence)
      const data = {
        role: oneOf(b.role, ['Aku mengalaminya', 'Aku menyaksikannya', 'Aku terlibat dan ingin memperbaiki']),
        type: oneOf(b.type, ['Verbal', 'Fisik', 'Sosial', 'Digital', 'Lainnya / belum yakin']),
        story: str(b.story, 1500),
        place: str(b.place, 100),
        day: b.day ? date(b.day) : '',
        safety: oneOf(b.safety, ['Aku aman sekarang', 'Aku tidak yakin', 'Aku merasa terancam']),
        anon: b.anon !== false,
        file: bytes ? 'Lampiran ' + mime.split('/')[1].toUpperCase() : '',
        status: statuses[0],
        log: [{ status: statuses[0], date: dateLabel(day()), note: 'Laporan masuk ke dasbor Guru BK.' }]
      }
      check(data.day <= day())
      const report = 'SL-' + code(5)
      run('INSERT INTO reports VALUES(?,?,?,?,?,?)', report, id, school, JSON.stringify(data), bytes, mime)
      return { id: report }
    }
    case 'review': {
      teacher()
      const row = get('SELECT data FROM reports WHERE school=? AND id=?', school, str(b.id, 32))
      access(row)
      const r = JSON.parse(row.data)
      r.status = oneOf(b.status, statuses)
      r.meeting = b.date ? date(b.date) : ''
      check(!r.meeting || r.meeting >= day(), 'Periksa tanggal konseling.')
      r.time = r.meeting ? clock(b.time) : ''
      r.referral = b.referral === true
      r.family = b.family === true
      const notes = [
        str(b.note || '', 450, 0),
        r.meeting && 'Konseling pada ' + dateLabel(r.meeting) + ' pukul ' + r.time + '.',
        r.referral && 'Mari membahas pilihan rujukan psikolog.',
        r.family && 'Kita bisa membahas siapa yang aman untuk dilibatkan.'
      ]
      r.log.push({
        date: dateLabel(day()),
        status: r.status,
        note: notes.filter(Boolean).join(' ') || 'Status diperbarui oleh Guru BK.'
      })
      run('UPDATE reports SET data=? WHERE id=?', JSON.stringify(r), b.id)
      break
    }
    case 'consult':
      access(role === 'keluarga' && school)
      check(date(b.date) >= day(), 'Periksa tanggal konsultasi.')
      run(
        'INSERT INTO consultations(id,school,owner,topic,date,time) VALUES(?,?,?,?,?,?)',
        code(),
        school,
        id,
        str(b.topic, 100),
        b.date,
        clock(b.time)
      )
      break
    case 'confirm':
      teacher()
      run('UPDATE consultations SET confirmed=1 WHERE id=? AND school=?', str(b.id, 32), school)
      break
    case 'cancel':
      access(role === 'keluarga')
      run('DELETE FROM consultations WHERE id=? AND owner=?', str(b.id, 32), id)
      break
    default:
      check(false, 'Halaman tidak ditemukan.', 404)
  }
  return {}
}
module.exports = { api }
