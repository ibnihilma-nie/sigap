'use strict'
const { code, day, dateLabel, date, str, oneOf, check, access, canAttend } = require('./store')
const { groups, scheduledGroups } = require('./mapping')
const phase = require('./phase2')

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

async function attachment(store, owner, input, pdfOnly = false) {
  if (!input) return { bytes: null, mime: null }
  let bytes
  if (typeof input === 'object') {
    const row = await store.get(
      'DELETE FROM upload_parts WHERE id=? AND owner=? AND kind=? AND expires>? RETURNING part',
      str(input.ticket, 40),
      owner,
      pdfOnly ? 'pdf' : 'evidence',
      Date.now()
    )
    check(row, 'Unggahan tidak tersedia. Silakan unggah ulang.')
    bytes = Buffer.concat([Buffer.from(row.part), Buffer.from(str(input.rest, 3600000), 'base64')])
  } else bytes = Buffer.from(str(input, 7000000), 'base64')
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
async function api(store, op, b, u) {
  const { get, run, findSchool } = store
  if (op === 'apply') {
    const email = str(b.email, 160).toLowerCase()
    check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Email sekolah tidak valid.')
    await run(
      'INSERT INTO schools(name,city,email,contact,listed,requested,npsn) VALUES(?,?,?,?,?,?,?)',
      str(b.name, 100),
      oneOf(b.city, phase.areas),
      email,
      str(b.contact, 80),
      Number(b.listed === true),
      oneOf(b.plan, ['free', 'premium']),
      (()=>{const v=str(b.npsn||'',16,0);check(/^[A-Za-z0-9]{8}$/.test(v),'Periksa format NPSN.');return v.toUpperCase()})()
    )
    return {}
  }
  check(u, 'Masuk dulu untuk melanjutkan.', 401)
  const { id, role, school } = u
  const admin = () => access(role === 'admin')
  const teacher = () => access(role === 'bk' && school)
  const student = () => access(role === 'siswa' && school)
  const canChat = () => access(['siswa', 'keluarga'].includes(role))
  // Serialize mutations of an account, plus shared school settings that use read-modify-write.
  if (store.postgres) {
    await get('SELECT pg_advisory_xact_lock(1,?)', id)
    if (school && ['review', 'schedule'].includes(op)) await get('SELECT pg_advisory_xact_lock(2,?)', school)
  }
  const premium = u.plan === 'premium'
  const extra = await phase.phase2(store,op,b,u)
  if(extra !== undefined)return extra
  switch (op) {
    case 'upload-part': {
      const kind = oneOf(b.kind, ['pdf', 'evidence'])
      if (kind === 'pdf') teacher()
      else student()
      const part = Buffer.from(str(b.part, 3600000), 'base64')
      check(part.length === 2621440, 'Potongan berkas tidak valid.')
      const ticket = code(20)
      await run('DELETE FROM upload_parts WHERE expires<=?', Date.now())
      await run(
        'INSERT INTO upload_parts(id,owner,kind,expires,part) VALUES(?,?,?,?,?) ON CONFLICT(owner,kind) DO UPDATE SET id=excluded.id,expires=excluded.expires,part=excluded.part',
        ticket,
        id,
        kind,
        Date.now() + 600000,
        part
      )
      return { ticket }
    }
    case 'upgrade':
      teacher()
      await run("UPDATE schools SET requested='premium' WHERE id=? AND plan='free'", school)
      break
    case 'school': {
      admin()
      const s = await get('SELECT * FROM schools WHERE id=?', Number(b.id))
      check(s)
      if (b.action === 'invite') {
        access(s.status === 'active' && await phase.matchSchool(store,s))
        await run('UPDATE schools SET invite=? WHERE id=?', code(), s.id)
      } else if (b.action === 'disable') {
        await run("UPDATE schools SET status='disabled',invite=NULL WHERE id=?", s.id)
        await run('DELETE FROM sessions WHERE owner IN (SELECT id FROM users WHERE school=?)', s.id)
      } else {
        const plan = oneOf(b.action, ['free', 'premium'])
        check(b.confirm === true, 'Konfirmasi verifikasi sekolah terlebih dahulu.')
        await phase.lock(store,'npsn:'+s.npsn)
        check(await phase.matchSchool(store,s),'NPSN, nama dan wilayah harus cocok dengan referensi resmi yang ditinjau administrator.',409)
        check(!(await get("SELECT id FROM schools WHERE npsn=? AND id<>? AND status='active'",s.npsn,s.id)),'NPSN sudah digunakan sekolah aktif.',409)
        await run(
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
      await run("UPDATE users SET active=1-active WHERE id=? AND role!='admin'", target)
      await run('DELETE FROM sessions WHERE owner=?', target)
      break
    }
    case 'join':
      access(!school && ['siswa', 'keluarga'].includes(role))
      await run('UPDATE users SET school=? WHERE id=?', await findSchool(b.code), id)
      break
    case 'schedule': {
      teacher()
      check(date(b.start) >= day() && date(b.end) >= b.start, 'Periksa rentang tanggal tes.')
      const selected = groups
        .filter((g) => Array.isArray(b.groups) && b.groups.includes(g.id))
        .map((g) => g.id)
      check(selected.length, 'Pilih setidaknya satu kelompok.')
      check(selected.length === b.groups.length, 'Daftar pertanyaan berubah. Muat ulang sebelum menjadwalkan tes.', 409)
      const existing = await get('SELECT id FROM schedules WHERE school=?', school)
      check(
        !existing || existing.id === b.replace,
        'Jadwal berubah. Muat ulang sebelum mengganti jadwal.',
        409
      )
      await run(
        `INSERT INTO schedules(id,school,start,"end",token,"groupsJson") VALUES(?,?,?,?,?,?)
         ON CONFLICT(school) DO UPDATE SET id=excluded.id,start=excluded.start,"end"=excluded."end","groupsJson"=excluded."groupsJson"`,
        code(),
        school,
        b.start,
        b.end,
        code(),
        JSON.stringify(selected)
      )
      break
    }
    case 'start-mapping':
    case 'finish':
    case 'share': {
      student()
      const s = await get('SELECT * FROM schedules WHERE school=?', school)
      check(s && s.start <= day() && day() <= s.end, 'Tes belum dibuka atau sudah ditutup.')
      const r = await get('SELECT * FROM reflections WHERE owner=? AND schedule=?', id, s.id)
      if (op === 'start-mapping') {
        check(b.id === s.id, 'Jadwal telah berubah. Buka kembali Mental Mapping.', 409)
        check(!r?.completed, 'Kamu sudah menyelesaikan tes ini.')
        await run(
          'INSERT INTO reflections(schedule,owner,school) VALUES(?,?,?) ON CONFLICT DO NOTHING',
          s.id,
          id,
          school
        )
        return { id: s.id, groups: scheduledGroups(s.groupsJson) }
      }
      access(r && s.id === b.id)
      if (op === 'finish') {
        await run('UPDATE reflections SET completed=1 WHERE schedule=? AND owner=?', s.id, id)

      }
      else {
        access(r.completed && b.consent === true && !r.summary)
        await run(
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
      await run(
        'UPDATE users SET skin=? WHERE id=?',
        oneOf(b.skin, premium ? ['auto', 'classic', 'mint', 'sunset', 'ocean'] : ['auto', 'classic']),
        id
      )
      break
    case 'thread':
    case 'delete-chat':
    case 'chat': {
      canChat()
      const old = b.id ? await get('SELECT * FROM chats WHERE owner=? AND id=?', id, str(b.id, 32)) : null
      if (b.id) access(old)
      if (op === 'delete-chat') {
        access(old)
        await run('DELETE FROM chats WHERE id=? AND owner=?', old.id, id)
        break
      }
      const latest = await get('SELECT id FROM chats WHERE owner=? ORDER BY updated DESC LIMIT 1', id)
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
      if (!premium) {
        const max=Number(process.env.SIGAP_FREE_CHAT_DAILY || 50)
        check(Number.isInteger(max)&&max>=1&&max<=10000,'Konfigurasi chat belum siap.',503)
        const previous=old?JSON.parse(old.data).chats:[]
        // Count at least one per save, not a client-supplied safety flag.
        const added=Math.max(1,chats.filter(r=>r[2]).length-previous.filter(r=>r[2]).length)
        const usage=await get('INSERT INTO chat_usage VALUES(?,?,?) ON CONFLICT(owner,period) DO UPDATE SET hits=chat_usage.hits+excluded.hits RETURNING hits',id,day(),added)
        check(Number(usage.hits)<=max,'Kuota simpan chat gratis hari ini habis. Bantuan segera tetap tersedia.',429)
      }
      const data = JSON.stringify({
        chats,
        step: str(b.step, 24),
        path: b.path ? oneOf(b.path, ['self', 'witness', 'reflect', 'story']) : null,
        safe: b.safe === true
      })
      const thread = old?.id || code()
      const updated = Date.now()
      await run(
        'INSERT INTO chats VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET updated=excluded.updated,data=excluded.data WHERE chats.owner=excluded.owner',
        thread,
        id,
        updated,
        data
      )
      if (premium)
        await run(
          'DELETE FROM chats WHERE owner=? AND id NOT IN (SELECT id FROM chats WHERE owner=? ORDER BY updated DESC LIMIT 20)',
          id,
          id
        )
      else if (!old && latest) await run('DELETE FROM chats WHERE id=? AND owner=?', latest.id, id)
      return { id: thread, updated }
    }
    case 'material': {
      access(role === 'admin' || role === 'bk')
      if (b.pdf || b.url || b.seminar) teacher()
      const { bytes } = await attachment(store, id, b.pdf, true)
      const url = b.url ? youtube(b.url) : ''
      const body = str(b.body || '', 1800, 0)
      const seminar = b.seminar ? date(b.seminar) : null
      const audience = seminar ? oneOf(b.audience, ['siswa', 'keluarga']) : null
      if (seminar) {
        check(seminar >= day(), 'Pilih tanggal mendatang.')
        check(audience === 'siswa' || premium, 'Seminar orang tua termasuk paket Premium.', 403)
      }
      check(bytes || url || body, 'Tambahkan PDF, video, atau isi materi.')
      const materialId=code()
      await run(
        'INSERT INTO materials(id,school,title,body,url,pdf,seminar,audience) VALUES(?,?,?,?,?,?,?,?)',
        materialId,
        school,
        str(b.title, 120),
        body,
        url,
        bytes,
        seminar,
        audience
      )
      if(seminar){
        const capacity=Number(b.capacity)
        check(Number.isInteger(capacity)&&capacity>=1&&capacity<=10000,'Tentukan kapasitas seminar.')
        await run('INSERT INTO seminar_inventory(material,capacity,category) VALUES(?,?,?)',materialId,capacity,str(b.category||'Umum',80))
      }
      break
    }
    case 'toggle-material': {
      access(role === 'admin' || role === 'bk')
      const target = str(b.id, 40)
      if (/^base-[0-9]+$/.test(target)) {
        admin()
        const hidden = new Set(
          JSON.parse((await get("SELECT value FROM settings WHERE key='hidden'"))?.value || '[]')
        )
        if (hidden.has(target)) hidden.delete(target)
        else hidden.add(target)
        await run(
          "INSERT INTO settings VALUES('hidden',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
          JSON.stringify([...hidden])
        )
      } else {
        await run(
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
      const event = await get(
        'SELECT audience FROM materials WHERE id=? AND (school IS NULL OR school=?) AND hidden=0 AND seminar>=?',
        material,
        school,
        day()
      )
      access(event && canAttend(u, event.audience))
      await phase.lock(store,'seminar:'+material)
      const inventory=await get('SELECT price FROM seminar_inventory WHERE material=?',material)
      check(!inventory||Number(inventory.price)===0,'Seminar berbayar harus melalui pesanan QRIS.',403)
      if (b.cancel) {
        await run('DELETE FROM enrollments WHERE material=? AND owner=?', material, id)
        await run('DELETE FROM seminar_tickets WHERE material=? AND owner=?',material,id)
      } else {
        const stock=await get('SELECT capacity FROM seminar_inventory WHERE material=?',material)
        check(stock,'Kapasitas belum ditetapkan penyelenggara.',409)
        if(!(await get('SELECT owner FROM enrollments WHERE material=? AND owner=?',material,id))){
          const usage=await get('SELECT COUNT(*) AS count FROM enrollments WHERE material=?',material)
          check(Number(usage.count)<stock.capacity,'Kursi seminar sudah habis.',409)
          await run('INSERT INTO enrollments VALUES(?,?)',material,id)
        }
        await run('INSERT INTO seminar_tickets VALUES(?,?,?) ON CONFLICT(material,owner) DO NOTHING',material,id,code(16))
        return {ticket:(await get('SELECT ticket FROM seminar_tickets WHERE material=? AND owner=?',material,id)).ticket}
      }
      break
    }
    case 'report': {
      student()
      check(b.agree === true, 'Periksa dan setujui laporan terlebih dahulu.')
      check(
        await get("SELECT id FROM users WHERE role='bk' AND school=? AND active=1", school),
        'Belum ada Guru BK aktif. Temui guru tepercaya secara langsung.'
      )
      const { bytes, mime } = await attachment(store, id, b.evidence)
      const data = {
        role: oneOf(b.role, ['Aku mengalaminya', 'Aku menyaksikannya', 'Aku terlibat dan ingin memperbaiki']),
        type: oneOf(b.type, ['Verbal', 'Fisik', 'Sosial', 'Digital', 'Lainnya / belum yakin']),
        actor: oneOf(b.actor || 'Belum tahu / tidak ingin menjawab', ['Teman sekelas','Kakak kelas','Adik kelas','Teman di luar sekolah','Orang dewasa di sekolah','Orang lain','Belum tahu / tidak ingin menjawab']),
        story: str(b.story, 1500),
        place: str(b.place, 100),
        day: b.day ? date(b.day) : '',
        safety: oneOf(b.safety, ['Aku aman sekarang', 'Aku tidak yakin', 'Aku merasa terancam']),
        anon: b.anon !== false,
        file: bytes ? 'Lampiran ' + mime.split('/')[1].toUpperCase() : '',
        status: statuses[0],
        urgency: b.safety === 'Aku merasa terancam' ? 'high' : b.safety === 'Aku tidak yakin' || b.type === 'Fisik' ? 'medium' : 'low',
        log: [{ status: statuses[0], date: dateLabel(day()), note: 'Laporan masuk ke dasbor Guru BK.' }]
      }
      check(data.day <= day())
      const report = 'SL-' + code(5)
      await run(
        'INSERT INTO reports(id,owner,school,data,file,mime) VALUES(?,?,?,?,?,?)',
        report,
        id,
        school,
        JSON.stringify(data),
        bytes,
        mime
      )
      return { id: report }
    }
    case 'review': {
      teacher()
      const row = await get('SELECT data FROM reports WHERE school=? AND id=?', school, str(b.id, 32))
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
      await run('UPDATE reports SET data=? WHERE id=?', JSON.stringify(r), b.id)
      break
    }
    case 'consult':
      access(role === 'keluarga' && school)
      check(!b.urgency || ['low','medium'].includes(b.urgency), 'Dalam kondisi bahaya, cari bantuan segera, bukan jadwal konsultasi biasa.')
      check(date(b.date) >= day(), 'Periksa tanggal konsultasi.')
      await run(
        'INSERT INTO consultations(id,school,owner,topic,date,time) VALUES(?,?,?,?,?,?)',
        code(),
        school,
        id,
        str((b.urgency === 'medium' ? '[Perlu prioritas] ' : '') + b.topic, 100),
        b.date,
        clock(b.time)
      )
      break
    case 'confirm':
      teacher()
      await run('UPDATE consultations SET confirmed=1 WHERE id=? AND school=?', str(b.id, 32), school)
      break
    case 'cancel':
      access(role === 'keluarga')
      await run('DELETE FROM consultations WHERE id=? AND owner=?', str(b.id, 32), id)
      break
    default:
      check(false, 'Halaman tidak ditemukan.', 404)
  }
  return {}
}
module.exports = { api }
