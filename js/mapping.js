'use strict'
function reminder() {
  const s = state.schedule
  if (!s || s.done || s.end < today()) return ''
  const text = s.remind
    ? 'H-3 Tes Mental Mapping mu!'
    : s.start > today()
      ? 'Jadwal Mental Mapping'
      : 'Mental Mapping sudah dibuka'
  return `<a class="notice reminder" href="#kuesioner">${icon('BellRing', 24)}<div><b>${text}</b><br>${dateText(s.start)} – ${dateText(s.end)} · WIB</div>${icon('ChevronRight')}</a>`
}
function scheduleForm() {
  const s = state.schedule
  return `<section class="panel stack"><div class="spread"><h2>Jadwal Mental Mapping</h2>
    ${btn('schedule', s ? 'Ganti jadwal' : 'Buat jadwal', 'CalendarPlus')}</div>
    ${
      s
        ? `<p>${dateText(s.start)} – ${dateText(s.end)} WIB · ${s.count} butir</p>
      <p>${s.titles.map(esc).join(' · ')}</p>`
        : '<p>Belum ada tes untuk sekolah ini.</p>'
    }
    <small>Siswa yang terhubung ke sekolah bisa langsung mengikuti tes saat jadwal aktif. Pengingat muncul tiga hari sebelumnya.</small>
  </section>`
}
actions.schedule = () =>
  dialog(
    'Jadwalkan Mental Mapping',
    `<form class="stack" data-form="schedule">
  <div class="halves"><label>Mulai (WIB)<input type="date" name="start" min="${today()}" value="${today()}" required></label>
  <label>Berakhir (WIB)<input type="date" name="end" min="${today()}" required></label></div>
  <b>Kelompok pertanyaan</b>
  ${state.groups.map((g) => `<label class="choice"><input type="checkbox" name="groups" value="${g.id}" checked>${esc(g.title)} · ${g.count}</label>`).join('')}
  ${state.schedule ? '<label class="choice"><input type="checkbox" required>Saya memahami jadwal lama akan diganti. Sesi yang sedang dikerjakan tidak bisa dikirim lagi.</label>' : ''}
  <button class="button">Simpan jadwal</button></form>`
  )
forms.schedule = (data) =>
  save(
    'schedule',
    {
      start: data.get('start'),
      end: data.get('end'),
      groups: data.getAll('groups'),
      replace: state.schedule?.id
    },
    'Jadwal tersimpan.'
  )
function quizRanges(q) {
  if (q.groups.length < 2) return ''
  let end = 0
  const ranges = q.groups.map((group, page) => {
    const start = end + 1
    end += group.questions.length
    const label = `Nomor ${start}–${end} · ${esc(group.title)}`
    return `<button type="button" data-action="quizJump" data-value="${page}" title="${label}" aria-label="${label}"
      class="chip ${page === q.page ? 'active' : ''}" ${page === q.page ? 'aria-current="step"' : ''}>${start}–${end}</button>`
  })
  return `<nav class="quiz-ranges" aria-label="Pilih bagian Mental Mapping">${ranges.join('')}</nav>`
}
function activeSchedule(s) {
  return s && !s.done && s.start <= today() && s.end >= today()
}
function questionnaire() {
  const q = state.quiz, s = state.schedule
  const head = heading('Mental Mapping', 'Kenali pengalamanmu di sekolah dan dukungan di sekitarmu.')
  if (!q) {
    const school = activeSchedule(s)
    const groups = school ? null : mentalMappingGroups()
    const count = school ? s.count : groups.reduce((n,g) => n + g.questions.length, 0)
    const titles = school ? s.titles : groups.map(g => g.title)
    return `<div class="narrow stack">${head}${reminder()}
      <section class="panel stack">
        <span class="pill">${icon('ClipboardCheck')} ${school ? 'Tes sekolah' : 'Tes mandiri · Gratis'}</span>
        <h2>${count} pertanyaan dalam ${titles.length} bagian</h2>
        <ol class="mapping-parts">${titles.map(title => `<li>${esc(title)}</li>`).join('')}</ol>
        ${!school && s?.done ? '<small>Tes sekolah sudah selesai. Kamu tetap bisa mengisi tes mandiri.</small>' : ''}
        <p>${preview ? 'Gunakan jawaban rekaan. ' : ''}Kamu boleh melewati pertanyaan atau berhenti kapan saja.
          ${school ? 'Penyelesaian tes dicatat. Kamu bisa memilih untuk membagikan ringkasan kepada Guru BK.' : 'Jawaban dan ringkasan hanya ada di tab ini. Tes mandiri tidak tercatat sebagai tes sekolah.'}</p>
        <form data-form="startMapping"><button class="button wide">Mulai Mental Mapping ${icon('ArrowRight')}</button></form>
      </section>
      ${nextSteps([
        ['sigi', 'SIGI Chat', 'MessagesSquare'],
        state.user ? ['belajar', 'Ruang Belajar', 'BookOpen'] : ['edukasi', 'Edukasi', 'BookOpen']
      ])}</div>`
  }
  if (q.result) return mappingResult(q)
  const g = q.groups[q.page]
  const start = q.groups.slice(0, q.page).reduce((n, s) => n + s.questions.length, 0)
  const showSections = g.questions.some(item => item.section !== g.questions[0].section)
  return `<div class="narrow stack"><section class="panel stack">
    <div class="spread"><b><span class="quiz-prefix">Mental Mapping · </span>Bagian ${q.page + 1} dari ${q.groups.length}</b>${btn('quizExit', 'Keluar', 'X', 'inline')}</div>
    <h1>${esc(g.title)}</h1>
    ${quizRanges(q)}
    <div class="completion"><span id="answered">${answeredCount(q)}</span> dari ${q.total} terjawab
    <progress id="answerProgress" max="${q.total}" value="${answeredCount(q)}" aria-label="Pertanyaan terjawab"></progress></div>
    <p>${preview ? 'Gunakan jawaban rekaan.' : 'Jawab sesuai pengalamanmu.'} Kamu boleh melewati pertanyaan. Hindari nama asli dan informasi pribadi.</p>
    <small>Jawaban hanya ada di tab ini sampai kamu keluar atau memuat ulang halaman.</small>
    ${g.questions
      .map((item, i) => {
        const a = q.answers[item.id] || {}
        const heading = showSections && g.questions[i-1]?.section !== item.section
          ? `<h2>${esc(item.section)}</h2>` : ''
        return `${heading}<fieldset class="question" data-item="${item.id}">
        <legend>${start + i + 1}. ${esc(item.text)}</legend>
        ${item.options ? `<div class="answers">${item.options.map((label, k) => `<label><input type="radio" name="${item.id}" value="${k}" ${a.value === k ? 'checked' : ''}>${esc(label)}</label>`).join('')}</div>` : ''}
        ${!item.options || item.kind === 'other' ? `<input aria-label="Jawaban ${start + i + 1}" type="${item.kind === 'count' ? 'number' : 'text'}" min="0" max="999" maxlength="300" placeholder="${item.kind === 'count' ? 'Jumlah siswa' : item.id === 'long-13' ? 'Sebutkan peran tanpa nama' : 'Isian singkat (opsional)'}" value="${esc(a.text)}">` : ''}
        ${btn('skipItem', 'Lewati', '', 'inline', item.id)}
      </fieldset>`
      })
      .join('')}
    <div class="spread">${q.page ? btn('quizBack', 'Sebelumnya', 'ChevronLeft', 'inline') : btn('quizExit', 'Keluar', '', 'inline')}
    ${btn('quizNext', q.page + 1 === q.groups.length ? 'Lihat ringkasan' : 'Selanjutnya', 'ChevronRight')}</div></section></div>`
}
function answeredCount(q) {
  return Object.values(q.answers).filter((a) => a.value != null || a.text).length
}
function updateProgress() {
  const n = answeredCount(state.quiz)
  qs('#answered').textContent = n
  qs('#answerProgress').value = n
}
document.addEventListener('input', (e) => {
  const box = e.target.closest('fieldset[data-item]')
  if (!box || !state.quiz) return
  const a = (state.quiz.answers[box.dataset.item] ??= {})
  if (e.target.type === 'radio') a.value = Number(e.target.value)
  else a.text = e.target.value.trim()
  updateProgress()
})
forms.startMapping = async () => {
  const { id, groups } = activeSchedule(state.schedule)
    ? await api('start-mapping', { id: state.schedule.id })
    : { id: null, groups: mentalMappingGroups() }
  state.quiz = { id, groups, page: 0, answers: {}, total: groups.reduce((n, g) => n + g.questions.length, 0) }
  render()
}
actions.skipItem = (id, button) => {
  delete state.quiz.answers[id]
  button
    .closest('fieldset')
    .querySelectorAll('input')
    .forEach((input) => {
      if (input.type === 'radio') input.checked = false
      else input.value = ''
    })
  updateProgress()
  notify('Pertanyaan dilewati.')
}
actions.quizJump = (value) => {
  const q = state.quiz
  const page = Number(value)
  if (!q || q.result || !q.groups[page] || page === q.page) return
  const invalid = qs('.question input:invalid')
  if (invalid?.reportValidity) return invalid.reportValidity()
  q.page = page
  render()
  qs('.quiz-ranges [aria-current]')?.focus()
}
actions.quizBack = () => {
  state.quiz.page--
  render()
}
actions.quizExit = () =>
  dialog(
    'Keluar dari Mental Mapping?',
    `<p>Jawaban di tab ini akan dihapus.</p><div class="row">${btn('close', 'Kembali', '', 'button soft')}${btn('quizEnd', 'Keluar')}</div>`
  )
actions.quizEnd = () => {
  state.quiz = null
  go(state.user ? 'siswa' : 'beranda')
}
function summarize(q) {
  const subjects = new Set()
  let count = 0
  for (const item of q.groups.flatMap((g) => g.questions)) {
    const a = q.answers[item.id]
    if (!a || (!a.text && a.value == null)) continue
    count++
    // An affirmative experience suggests support. Context, helping and uncertainty are never scored.
    if (
      item.category &&
      ((item.kind === 'scale' && a.value > 0) || (['yes', 'other'].includes(item.kind) && a.value === 1))
    )
      subjects.add(item.category)
  }
  const labels = {
    self: 'pengalaman tidak nyaman yang kualami',
    witness: 'kejadian yang kusaksikan',
    reflect: 'cara memperbaiki sikapku terhadap teman'
  }
  return {
    count,
    subjects: [...subjects],
    summary: subjects.size
      ? 'Aku ingin membahas ' + [...subjects].map((k) => labels[k]).join(' serta ') + '.'
      : 'Aku ingin membahas perasaan dan dukungan di sekolah.'
  }
}
actions.quizNext = async () => {
  const q = state.quiz
  const invalid = qs('.question input:invalid')
  if (invalid?.reportValidity) {
    invalid.reportValidity()
    return
  }
  if (q.page + 1 < q.groups.length) {
    q.page++
    return render()
  }
  const result = summarize(q)
  if (!result.count) return notify('Semua jawaban kosong. Kamu bisa kembali atau keluar tanpa mengirim.')
  if (q.id) {
    await api('finish', { id: q.id })
    state.schedule.done = true
  }
  q.result = result
  q.answers = {}
  render()
}
function mappingResult(q) {
  const { summary, count, subjects } = q.result
  return `<section class="narrow panel stack">${heading('Terima kasih sudah bercerita.', count + ' dari ' + q.total + ' pertanyaan terjawab.')}
    <p>Ini refleksi pribadi. Kamu tetap bisa meminta bantuan kapan saja.</p>
    ${subjects.includes('self') ? notice('Jika ada yang menyakitimu, cari orang dewasa yang kamu percaya. Kamu bisa memakai Berani Lapor.', 'HandHeart') : ''}
    ${subjects.includes('witness') ? notice('Untuk membantu teman, jaga ceritanya dan laporkan kejadian yang kamu lihat.', 'Eye') : ''}
    ${subjects.includes('reflect') ? notice('Hentikan tindakan yang membuat teman tidak nyaman. Bicarakan langkah perbaikan dengan Guru BK.', 'BookHeart') : ''}
    ${q.id ? `<h2>Pesan untuk Guru BK</h2><p>Hanya nama akun dan pesan berikut yang dibagikan jika kamu memilih untuk mengirim.</p>
    <blockquote>${esc(summary)}</blockquote>
    ${q.sent ? notice(preview ? 'Pesan bisa dilihat di mode coba Guru BK.' : 'Pesan sudah dibagikan ke Guru BK.', 'Check') : btn('quizShare', 'Bagikan ringkasan ke Guru BK', 'Send')}`
    : `<h2>Ringkasan pribadimu</h2><blockquote>${esc(summary)}</blockquote><small>Ringkasan ini hanya ada di tab ini.</small>`}
    <div class="row">${subjects
      .filter((k) => k !== 'reflect')
      .map((k) =>
        btn(
          'reportAs',
          k === 'witness' ? 'Berani Lapor sebagai saksi' : 'Berani Lapor untuk diriku',
          'Megaphone',
          'button soft',
          k
        )
      )
      .join('')}</div>
    ${nextSteps([
      ['sigi', 'SIGI Chat', 'MessagesSquare'],
      [state.user ? 'belajar' : 'edukasi', 'Buka e-modul', 'BookOpen']
    ])}
    ${btn('quizEnd', 'Selesai', '', 'inline')}</section>`
}
actions.quizShare = async () => {
  const q = state.quiz
  if (!q?.id || !q.result) return
  await api('share', { id: q.id, summary: q.result.summary, consent: true })
  q.sent = true
  render()
}
