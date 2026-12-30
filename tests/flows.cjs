'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const { randomBytes } = require('node:crypto')
const { createServer } = require('../server/index')
const { day } = require('../server/store')
const { groups } = require('../server/mapping')
const root = path.resolve(__dirname, '..')
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
const scripts = [...index.matchAll(/<script defer src="\.\/([^"]+)"/g)].map((m) => m[1])
const password = randomBytes(16).toString('hex')
module.exports = function exerciseFlows(provision) {
  let server, base

  test.before(async () => {
    const database = provision ? await provision(password) : null
    server = await createServer({ database, filename: ':memory:', adminPassword: password })
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    base = 'http://127.0.0.1:' + server.address().port
  })
  test.after(() => server.close())

  // Each cookie jar represents one browser. Exercise client handlers against a real server.
  async function browser(search = '') {
    let cookie = ''
    const http = async (url, opts = {}) => {
      const res = await fetch(base + url, { ...opts, headers: { ...opts.headers, cookie, Origin: base } })
      if (res.headers.has('set-cookie')) {
        const set = res.headers.get('set-cookie')
        assert.match(set, /HttpOnly; SameSite=Lax/)
        cookie = set.split(';')[0]
      }
      return res
    }
    const node = () => ({
      insertAdjacentHTML(_, html) {
        this.innerHTML = html + this.innerHTML
      },
      dataset: {},
      classList: { add() {}, remove() {} },
      focus() {},
      scrollIntoView() {},
      toggleAttribute() {},
      showModal() {
        this.open = true
      },
      close() {
        this.open = false
      }
    })
    const nodes = { app: node(), modal: node() }
    const document = {
      getElementById: (id) => nodes[id] || node(),
      querySelector: () => node(),
      addEventListener() {}
    }
    const location = { hash: '', search }
    const change = (_, __, url) => {
      location.hash = url.slice(url.indexOf('#'))
      if (url.startsWith('?')) location.search = url.split('#')[0]
    }
    let requests = 0
    const ctx = vm.createContext({
      document,
      location,
      structuredClone,
      fetch: (...args) => {
        requests++
        if (search) throw new Error('Unexpected preview request')
        return http(...args)
      },
      URLSearchParams,
      window: { scrollTo() {}, addEventListener() {} },
      history: { pushState: change, replaceState: change },
      clearTimeout() {},
      setTimeout() {}
    })
    const run = (code) => vm.runInContext(code, ctx)
    for (const file of scripts)
      await vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), ctx, { filename: file })
    const post = (op, data) => run('api(' + JSON.stringify(op) + ',' + JSON.stringify(data) + ')')
    const submit = (form, data) =>
      run('forms.' + form + '(new URLSearchParams(' + JSON.stringify(data) + '))')
    const register = (name, role, code = '') => submit('register', { name, role, code, password })
    const html = () => nodes.app.innerHTML
    const go = (route) => {
      run('go(' + JSON.stringify(route) + ')')
      return html()
    }
    return {
      run,
      post,
      submit,
      register,
      http,
      requests: () => requests,
      html,
      modal:()=>nodes.modal.innerHTML,
      go,
      state: run('state'),
      refresh: () => run('refresh()')
    }
  }
  function validate(b) {
    const html = b.html()
    assert.match(html, /<main /)
    assert.doesNotMatch(html, /simulasi|contoh|(before|during|after) bullying|undefined|\bNaN\b/i)
    for (const [, key] of html.matchAll(/data-action="([^"]+)"/g))
      assert.equal(b.run('typeof actions["' + key + '"]'), 'function', key)
    for (const [, key] of html.matchAll(/data-form="([^"]+)"/g))
      assert.equal(b.run('typeof forms["' + key + '"]'), 'function', key)
    for (const [, key] of html.matchAll(/<a\b[^>]*\bhref="#([^"]+)"/g))
      assert.ok(
        b.run('[...Object.keys(pages),...publicRoutes,"masuk","daftar"].includes("' + key + '")'),
        key
      )
  }
  const report = {
    role: 'Aku menyaksikannya',
    type: 'Verbal',
    story: 'Pesan untuk BK',
    place: 'Kelas',
    safety: 'Aku tidak yakin',
    anon: true,
    agree: true
  }
  const pdf = Buffer.from('%PDF-1.7\n%%EOF').toString('base64')
  const schoolData = {
    name: 'Sekolah satu',
    city: 'Kota Bogor',
    npsn: '00000001',
    email: 'bk@example.test',
    contact: 'Petugas',
    listed: true,
    plan: 'premium'
  }

  test('Sigi waves on the landing page and stays still on account profiles', async () => {
    const b = await browser()
    const home = b.go('beranda')
    assert.match(home, /class="s-arm"/)
    assert.match(home, /data-action="toggleMotion"/)
    assert.match(home, /pose-peluk/)
    assert.match(home, /pose-baca/)
    for (const name of ['kampus.svg', 'sigi-profil.webp', 'sigi-pose.webp'])
      assert.equal((await b.http('/assets/' + name)).status, 200)
    const s = await browser('?coba=siswa')
    const profile = s.go('profil')
    assert.match(profile, /sigi-profil\.webp/)
    assert.doesNotMatch(profile, /sigi-wave|toggleMotion/)
    assert.match(s.go('siswa'), /pose-semangat/)
    assert.match(s.go('belajar'), /pose-baca/)
    assert.match(s.go('sigi'), /pose-dengar/)
    await s.run("reply('learn','Belajar')")
    assert.match(s.run('chatMascot()'), /pose-baca/)
    await s.run("reply('self','Aku mengalaminya')")
    await s.run("reply('safe','Aku aman')")
    assert.match(s.run('chatMascot()'), /pose-peluk/)
    await s.run("reply('danger','Bantuan')")
    assert.equal(s.run('chatMascot()'), '')
    assert.equal(s.requests(), 0)
  })

  test('Sigi reacts to sent messages, preserves old faces and keeps urgent support still', async () => {
    const b = await browser()
    const guest = b.go('sigi')
    assert.match(guest, /class="guest-chat"/)
    assert.match(guest, /data-expression="hello" data-motion="idle"/)
    const send = (message) => {
      const json = JSON.stringify(message)
      return b.run('reply(interpret(' + json + '),' + json + ')')
    }
    const initial = b.requests()
    await send('aku lagi sedih 😢')
    assert.match(b.run('chatMascot(true)'), /data-expression="concern" data-motion="reply"/)
    await b.run('actions.answer(0)')
    assert.match(b.run('chatMascot()'), /data-expression="comfort"/)
    for (const [message, face] of [
      ['Aku mau cerita soal kelas tadi', 'listen'],
      ['Aku bingung harus gimana?', 'think'],
      ['Aku nggak senang', 'comfort'],
      ['Aku lagi kesal dan kecewa', 'concern'],
      ['Mereka senang mengejekku 😊', 'concern'],
      ['Makasih, sekarang aku lega!', 'happy'],
      ['Apa itu perundungan?', 'read']
    ]) {
      await send(message)
      assert.match(b.run('chatMascot()'), new RegExp('data-expression="' + face + '"'))
    }
    assert.match(b.run('chatBody()'), /href="#sc-face-concern"[\s\S]*href="#sc-face-happy"[\s\S]*href="#sc-face-read"/)
    await send('aku belum aman')
    assert.equal(b.state.step, 'danger')
    assert.equal(b.run('chatMascot(true)'), '')
    assert.doesNotMatch(b.run('chatBody()'), /chat-mini|sc-face|chat-sigi/)
    assert.equal(b.requests(), initial)
    assert.equal(b.state.reports.length, 0)
  })

  test('Opening saved chats, changing skins and starting over do not replay the nod', async () => {
    const b = await browser('?coba=siswa')
    b.go('sigi')
    await b.run("reply('story','Aku sedih')")
    const id = b.state.thread.id
    await b.run('actions.fresh()')
    assert.match(b.html(), /data-expression="hello" data-motion="idle"/)
    await b.run('actions.resume(' + JSON.stringify(id) + ')')
    assert.match(b.html(), /data-expression="concern" data-motion="idle"/)
    await b.run("actions.chooseSkin('ocean')")
    assert.match(b.run('chatView()'), /data-skin="ocean"[\s\S]*data-expression="concern" data-motion="idle"/)
    await b.run('actions.toggleMotion()')
    assert.match(b.run('chatMascot(true)'), /data-motion="idle"/)
    assert.match(b.run('chatView()'), /class="chat-layout still"/)
    assert.ok(b.state.chats.every(row => row.length === 3))
    assert.equal(b.requests(), 0)
  })

  test('Static bundle, landing page and private server files', async () => {
    const b = await browser()
    for (const [, file] of index.matchAll(/(?:href|src)="\.\/(.*?)"/g))
      assert.equal((await b.http('/' + file)).status, 200)
    for (const file of ['sigi.webp', 'sekolah.webp', 'inter.woff2', 'poppins.woff2'])
      assert.ok(fs.statSync(path.join(root, 'assets', file)).size > 1000)
    for (const file of ['/server/mapping.js', '/data/sigap.sqlite', '/.env', '/server/index.js'])
      assert.equal((await b.http(file)).status, 404)
    for (const route of [...b.run('publicRoutes'), 'masuk', 'daftar', 'sigi']) {
      b.go(route)
      validate(b)
    }
    assert.equal(b.run('modules.filter(m=>m.url?.startsWith("https://drive.google.com/")).length'), 3)
    const landing = b.go('edukasi')
    assert.match(landing, /\?coba=siswa#sigi/)
    assert.match(landing, /href="#founder"/)
    assert.match(landing, /Kenalan dengan Founder SIGAP/)
    assert.equal(landing.split('<span>Founder SIGAP</span>').length - 1, 4)
    assert.doesNotMatch(landing, /pendiri/i)
    b.go('pendiri')
    assert.equal(b.run('location.hash'), '#founder')
    assert.equal(b.run('current'), 'founder')
    for (const file of ['khaira.jpeg', 'hilma.webp', 'ghaitsa.webp', 'olivia.jpeg']) {
      const src = 'assets/founders/' + file
      assert.ok(landing.includes(src))
      assert.equal((await b.http('/' + src)).status, 200)
    }
    for (const id of ['NhFZfIh5mZ4', 'rRFKxtMd--E', 'StHporHcrbo']) {
      assert.ok(landing.includes('https://www.youtube.com/watch?v=' + id))
      const src = 'assets/youtube-' + id + '.jpeg'
      assert.ok(landing.includes(src))
      assert.equal((await b.http('/' + src)).status, 200)
    }
    assert.match(b.go('kasus'), /Nama pengguna/)
    await assert.rejects(b.post('schedule', {}))
    assert.equal((await b.http('/api/apply', { method: 'POST', body: '{}' })).status, 403)
  })
  test('Premium preview shares only temporary data across four roles and makes no API requests', async () => {
    const b = await browser('?coba=siswa')
    assert.equal(b.state.user.plan, 'premium')
    assert.match(b.go('sigi'), /Ganti peran/)
    assert.equal(b.state.threads.length, 3)
    await b.run("actions.chooseSkin('mint')")
    assert.equal(b.state.skin, 'mint')
    const { id } = await b.post('report', report)
    for (const role of ['bk', 'keluarga', 'admin', 'siswa']) {
      await b.run('actions.tryRole("' + role + '")')
      assert.equal(b.state.role, role)
      for (const [route] of b.run('menus[state.role]')) {
        b.go(route)
        validate(b)
      }
      assert.equal(b.state.reports.some((r) => r.id === id), role === 'bk' || role === 'siswa')
      if (role === 'admin') await b.post('toggle-material', { id: 'base-0' })
    }
    assert.equal(b.state.skin, 'mint')
    assert.ok(b.state.hidden.includes('base-0'))
    await assert.rejects(b.post('unknown', {}), /memerlukan akun/)
    assert.equal(b.requests(), 0)
    const fresh = await browser('?coba=siswa')
    assert.equal(fresh.state.skin, 'auto')
    assert.equal(fresh.state.hidden.length, 0)
    assert.equal(fresh.state.reports.some((r) => r.story === report.story), false)
    const regular = await browser()
    assert.equal(regular.state.user, null)
    assert.match(regular.go('admin'), /Nama pengguna/)
  })
  test('Dummy QR only appears in parent preview and has no payment side effects', async () => {
    const b=await browser('?coba=keluarga')
    assert.match(b.go('seminar'),/Coba QRIS seminar/)
    const before=b.requests(), tickets=b.state.events.size
    b.run("actions.qrPreview('seminar')")
    assert.match(b.modal(),/DEMO · Bukan alat pembayaran/)
    assert.match(b.modal(),/Rp25.000/)
    assert.match(b.modal(),/tidak dapat dipindai/)
    assert.equal(b.state.events.size,tickets)
    assert.equal(b.requests(),before)
    assert.match(b.go('profil'),/Coba pembayaran Premium/)
    b.run("actions.qrPreview('chat')")
    assert.match(b.modal(),/Rp20.000/)
    await b.run("actions.tryRole('siswa')")
    assert.doesNotMatch(b.go('profil'),/qrPreview/)
    const regular=await browser()
    const realBefore=regular.requests()
    regular.run("actions.qrPreview('chat')")
    assert.doesNotMatch(regular.modal()||'',/DEMO/)
    assert.equal(regular.requests(),realBefore)
  })
  test('Visitors can finish all three parts privately without a school or a network submission', async () => {
    const b = await browser()
    const plans = b.go('paket')
    assert.match(plans, /Berani Lapor dan Bantuan segera tetap gratis/)
    assert.match(plans, /Seminar orang tua/)
    assert.match(plans, /href="#daftar"/)
    assert.doesNotMatch(plans, /token|kode aktivasi/i)
    const intro = b.go('kuesioner')
    assert.match(intro, /Refleksi individu/)
    assert.doesNotMatch(intro, /token|kode aktivasi|kata sandi/i)
    const before = b.requests()
    await b.submit('startMapping', {})
    assert.equal(b.state.quiz.total, 25)
    assert.deepEqual(structuredClone(b.state.quiz.groups), groups)
    b.state.quiz.answers['v4-locus-1'] = { value: 1 }
    for (let i = 0; i < 3; i++) await b.run('actions.quizNext()')
    assert.match(b.html(), /Ringkasan pribadimu/)
    assert.doesNotMatch(b.html(), /quizShare/)
    await b.run('actions.quizShare()')
    assert.equal(b.requests(), before)
    await b.run('actions.quizEnd()')
    assert.equal(b.state.quiz, null)
    assert.equal(b.run('current'), 'beranda')
  })
  test('Preview opens the full instrument directly and keeps answers across sections', async () => {
    const b = await browser('?coba=siswa')
    const intro = b.go('kuesioner')
    const { id, count } = b.state.schedule
    assert.equal(count, 25)
    assert.match(intro, /25 pertanyaan/)
    assert.doesNotMatch(intro, /token|kode aktivasi/i)
    await assert.rejects(b.post('start-mapping', { id: 'outdated' }))
    await b.submit('startMapping', {})
    const q = b.state.quiz
    assert.equal(q.total, 25)
    assert.deepEqual(structuredClone(q.groups), groups)
    q.answers['v4-wellbeing-1'] = { value: 1 }
    q.answers['v4-locus-1'] = { value: 0 }
    q.answers['v4-wellbeing-2'] = { value: 1 }
    b.run("actions.quizJump('2')")
    assert.match(b.html(), /25\. Saya merasa sulit untuk menenangkan diri atau bersantai/)
    b.run("actions.quizJump('0')")
    assert.equal(q.answers['v4-wellbeing-1'].value,1)
    assert.match(b.html(), /name="v4-locus-1" value="0" checked/)
    let number = 0
    for (const group of groups) {
      const html = b.html()
      for (const item of group.questions) {
        for (const [value, label] of item.options.entries()) assert.ok(html.includes('name="'+item.id+'" value="'+value+'"'))
        assert.ok(html.includes('<legend>' + ++number + '. ' + item.text + '</legend>'))
      }
      await b.run('actions.quizNext()')
    }
    assert.equal(number, 25)
    assert.match(b.html(), /3 dari 25 pertanyaan terjawab/)
    assert.match(b.html(), /Berani Lapor/)
    await b.run('actions.quizShare()')
    await b.run("actions.tryRole('bk')")
    assert.equal(b.state.checks.length, 1)
    assert.doesNotMatch(JSON.stringify(b.state.checks), /Isian pribadi|answers/)
    assert.match(b.go('hasil'), /25 butir|25 pertanyaan/)
    await b.post('schedule', { start: b.state.today, end: b.state.today, groups: ['v4-wellbeing', 'v4-distress'] })
    await b.run("actions.tryRole('siswa')")
    const updated = b.state.schedule
    assert.notEqual(updated.id, id)
    assert.equal(updated.count, 16)
    assert.match(b.go('kuesioner'), /16 pertanyaan/)
    await b.submit('startMapping', {})
    assert.deepEqual(structuredClone(b.state.quiz.groups), groups.slice(1))
    assert.equal(b.requests(), 0)
  })
  test('Guided conversations, contextual actions and urgent support', async () => {
    const b = await browser()
    b.go('sigi')
    assert.ok(
      b.run(
        'Object.values(flows).every(([,buttons])=>buttons.every(([,dest])=>flows[dest]||pages[dest]||actions[dest]||dest==="safe"))'
      )
    )
    for (const key of ['self', 'witness', 'story', 'reflect']) {
      await b.run('reply("' + key + '","Mulai")')
      assert.equal(b.run('flows[state.step][1]===safeOptions'), true)
      await b.run('actions.answer(2)')
      assert.equal(b.state.step, 'danger')
      assert.doesNotMatch(b.run('chatBody()'), /data-action="reportAs"/)
      await b.run('actions.answer(2)')
      assert.equal(b.state.step, key + 'Next')
    }
    for (const msg of [
      'Aku tidak aman',
      'Tolong',
      'Aku diancam',
      'Aku sedang dipukul',
      'aku nggak merasa aman'
    ]) {
      assert.equal(b.run('interpret("' + msg + '")'), 'danger')
    }
    await b.run('reply("start","<img src=x>")')
    assert.ok(!b.run('chatBody().includes("<img src=x>")'))
    assert.equal(b.run('interpret("teman saya sering diganggu")'), 'witness')
    assert.equal(b.run('interpret("saya jadi korban")'), 'self')
    assert.equal(b.run('interpret("aku ikut menertawakan teman")'), 'reflect')
    assert.equal(b.state.reports.length, 0)
  })
  test('Free accounts, authentication, privacy and session expiry on logout', async () => {
    const b = await browser()
    await assert.rejects(b.register('Admin', 'admin'))
    await assert.rejects(b.register('Guru palsu', 'bk', 'bad'))
    await b.register('Siswa <uji>', 'siswa')
    assert.match(b.html(), /Siswa &lt;uji&gt;/)
    assert.doesNotMatch(b.go('admin'), /Pengelolaan SIGAP/)
    await assert.rejects(b.post('skin', { skin: 'mint' }))
    await assert.rejects(b.post('school', { id: 1, action: 'premium', confirm: true }))
    await assert.rejects(b.post('report', report))
    b.go('sigi')
    await b.run('actions.answer(1)')
    const first = b.state.thread.id
    await b.run('actions.fresh();actions.answer(0)')
    assert.equal(b.state.threads.length, 1)
    await assert.rejects(b.post('thread', { id: first }))
    const requestsBeforeEmergency=b.requests()
    await b.run('reply("danger","Aku diancam")')
    assert.equal(b.state.step,'danger')
    assert.equal(b.requests(),requestsBeforeEmergency)
    assert.match(b.run('chatBody()'), /Jangan tunggu balasan/)
    await b.post('logout', {})
    assert.equal((await b.run("api('state')")).user, null)
    await assert.rejects(b.post('thread', { id: b.state.thread.id }))
    await assert.rejects(b.post('login', { name: 'Siswa <uji>', password: 'wrong-password' }))
    await b.submit('login', { name: 'siswa <uji>', password })
    assert.equal(b.state.path, 'self')
  })
  test('All four portals with independent schools and real API requests', async (t) => {
    const admin = await browser(),
      bk = await browser(),
      student = await browser(),
      other = await browser(),
      family = await browser(),
      second = await browser()
    await admin.submit('login', { name: 'admin', password })
    for (const data of [schoolData, { ...schoolData, name: 'Sekolah dua', npsn:'00000002', listed: false }]) {
      await student.post('apply', data)
    }
    assert.equal((await student.run("api('state')")).partners.length, 0)
    await admin.refresh()
    for (const s of admin.state.schools) {
      await assert.rejects(admin.post('school', { id: s.id, action: 'premium', confirm: true }))
      await admin.post('school-reference',{npsn:s.npsn,name:s.name,city:s.city,level:'SMP',source:'https://referensi.data.kemendikdasmen.go.id/satpen/cari',confirm:true})
      await admin.post('school', { id: s.id, action: 'premium', confirm: true })
    }
    await admin.refresh()
    assert.equal(admin.state.partners.length, 1)
    const [school2, school] = admin.state.schools
    await bk.register('Guru sekolah', 'bk', school.invite)
    await assert.rejects(other.register('Lain', 'bk', school.invite))
    await second.register('Guru lain', 'bk', school2.invite)
    await family.register('Wali', 'keluarga', school.member)
    await other.register('Siswa lain', 'siswa')
    await other.post('join', { code: school.member })
    await other.refresh()
    student.go('sigi')
    await student.run('reply("witness","Melihat");reply("safe","Aman")')
    assert.match(student.run('chatBody()'), /Berani Lapor sebagai saksi/)
    student.run('actions.reportAs("witness")')
    student.go('daftar')
    await student.register('Pengguna baru', 'siswa', school.member)
    assert.equal(student.state.draft.role, report.role)
    assert.equal(student.state.chats.length, 0)
    await t.test('Routes, menus, actions and forms render for each role', () => {
      for (const b of [admin, bk, student, family]) {
        for (const route of b.run('menus[state.role].map(m=>m[0])')) {
          b.go(route)
          validate(b)
        }
      }
    })
    await t.test('Guardian consent, revocation, cross-role denial and emergency reply', async () => {
      await assert.rejects(family.post('guardian-verify',{student:student.state.user.id,guardian:family.state.user.id,confirm:true}))
      const {invite}=await student.post('guardian-invite',{})
      await family.post('guardian-claim',{invite})
      await assert.rejects(family.post('guardian-claim',{invite}))
      const link={student:student.state.user.id,guardian:family.state.user.id,confirm:true}
      await assert.rejects(admin.post('guardian-verify',link))
      await student.post('guardian-consent',link)
      await admin.post('guardian-verify',link)
      await family.refresh()
      assert.equal(family.state.guardianLinks[0].state,'verified')
      await assert.rejects(family.post('individual-order',{student:student.state.user.id,product:'chat'}))
      await student.post('guardian-revoke',link)
      await family.refresh()
      assert.equal(family.state.guardianLinks[0].state,'revoked')
      family.go('sigi')
      assert.equal(family.run('interpret("anak saya diancam")'),'danger')
      assert.equal(family.run('interpret("anak saya memukul teman")'),'familyAct')
      assert.equal(family.run('interpret("tidak mengerti")'),'clarify')
      for(const b of [bk,admin])await assert.rejects(b.post('chat',{}))
    })
    await t.test('Premium history and skin are isolated per account', async () => {
      student.go('sigi')
      await student.run('actions.answer(1)')
      const first = student.state.thread.id
      await student.run('actions.answer(0)')
      await student.run('actions.fresh();actions.answer(3)')
      assert.equal(student.state.threads.length, 2)
      await student.run('actions.resume("' + first + '")')
      assert.equal(student.state.step, 'witnessNext')
      await student.run('actions.chooseSkin("mint")')
      await student.refresh()
      assert.equal(student.state.skin, 'mint')
      for (const b of [bk, other, family, admin, second])
        await assert.rejects(b.post('thread', { id: first }))
      await student.post('delete-chat', { id: first })
      await assert.rejects(student.post('thread', { id: first }))
    })
    await t.test('Direct school test, WIB reminder, all 25 questions and opt-in summary', async () => {
      const selected = groups.map((g) => g.id)
      assert.deepEqual(
        groups.map((g) => g.questions.length),
        [9, 8, 8]
      )
      assert.equal(new Set(groups.flatMap((g) => g.questions.map((q) => q.id))).size, 25)
      const schedule = { start: day(3), end: day(4), groups: selected }
      await assert.rejects(student.post('schedule', schedule))
      await assert.rejects(bk.post('schedule', { ...schedule, groups: ['long', 'short'] }))
      await bk.post('schedule', schedule)
      await bk.refresh()
      await student.refresh()
      assert.match(student.go('siswa'), /H-3 Tes Mental Mapping mu!/)
      assert.equal(student.state.schedule.token, undefined)
      assert.equal(bk.state.schedule.token, undefined)
      assert.match(student.go('kuesioner'), /Refleksi individu/)
      await student.submit('startMapping', {})
      assert.equal(student.state.quiz.id, null)
      await student.run('actions.quizEnd()')
      assert.doesNotMatch(JSON.stringify(student.state.schedule), /mengejek/)
      const old = bk.state.schedule
      await assert.rejects(student.post('start-mapping', { id: old.id }))
      await bk.post('schedule', { ...schedule, start: day(), replace: old.id })
      await bk.refresh()
      await student.refresh()
      await assert.rejects(student.post('start-mapping', { id: old.id }))
      await assert.rejects(student.post('finish', { id: bk.state.schedule.id }))
      await assert.rejects(family.post('start-mapping', { id: bk.state.schedule.id }))
      student.go('kuesioner')
      await student.submit('startMapping', {})
      const q = student.state.quiz
      assert.equal(q.total, 25)
      assert.deepEqual(structuredClone(q.groups), groups)
      q.answers = {
        'v4-wellbeing-1': { value: 3 },
        'v4-distress-5': { value: 3 },
        'v4-locus-1': { value: 0 }
      }
      assert.equal(student.run('summarize(state.quiz).urgency'),null)
      assert.equal(student.run('summarize(state.quiz).count'),3)
      assert.equal(student.run('summarize(state.quiz).subjects.length'),0)
      for (const count of [9, 8, 8]) {
        assert.equal((student.html().match(/<fieldset/g) || []).length, count)
        await student.run('actions.quizNext()')
      }
      assert.match(student.html(), /Berani Lapor/)
      assert.match(student.html(), /Ringkasan jawaban per bagian/)
      assert.doesNotMatch(student.html(), /Prioritas cek keamanan|Pemantauan dan edukasi/)
      await bk.refresh()
      assert.equal(bk.state.checks.length, 0)
      await student.run('actions.quizShare()')
      await assert.rejects(student.run('actions.quizShare()'))
      await bk.refresh()
      await second.refresh()
      assert.equal(bk.state.checks.length, 1)
      assert.equal(second.state.checks.length, 0)
      assert.doesNotMatch(JSON.stringify(bk.state.checks), /Jangan dibagikan|answers/)
      await assert.rejects(student.post('start-mapping', { id: bk.state.schedule.id }))
    })
    await t.test('Reports, hidden identities, attachments and follow-up stay in school', async () => {
      await assert.rejects(student.post('report', { ...report, agree: false }))
      const { id } = await student.post('report', { ...report, evidence: pdf })
      await bk.refresh()
      assert.equal(bk.state.reports[0].name, 'Tanpa nama')
      assert.equal(bk.state.reports[0].owner, undefined)
      assert.equal((await bk.http('/api/evidence/' + id)).status, 200)
      const review = {
        id,
        status: 'Ditinjau',
        date: day(1),
        time: '09:30',
        note: 'Pesan tinjauan',
        referral: true
      }
      for (const b of [family, other, second, admin]) {
        assert.equal((await b.http('/api/evidence/' + id)).status, 403)
        await assert.rejects(b.post('review', review))
        assert.doesNotMatch(JSON.stringify(await b.run("api('state')")), /Pesan untuk BK/)
      }
      await bk.post('review', review)
      await student.refresh()
      assert.match(student.go('riwayat'), /Pesan tinjauan/)
      assert.match(student.go('pendampingan'), /09:30/)
    })
    await t.test('BK materials, PDF access, YouTube and school seminar', async () => {
      const item = { title: 'E-modul', pdf, url: 'https://youtu.be/NhFZfIh5mZ4' }
      await assert.rejects(student.post('material', item))
      await assert.rejects(bk.post('material', { ...item, url: 'https://example.org/v' }))
      await assert.rejects(bk.post('material', { ...item, pdf: 'YWFh' }))
      await bk.post('material', item)
      await student.refresh()
      const m = student.run('modules.at(-1)')
      assert.match(m.url, /www.youtube.com\/watch/)
      assert.equal((await student.http('/api/module/' + m.id)).status, 200)
      assert.equal((await second.http('/api/module/' + m.id)).status, 403)
      await bk.post('toggle-material', { id: m.id })
      assert.equal((await student.http('/api/module/' + m.id)).status, 403)
      await bk.post('material', { title: 'Lokakarya', body: 'Aula', seminar: day(2), capacity: 10, audience: 'keluarga' })
      await family.refresh()
      await family.run('actions.event(modules.at(-1).id)')
      assert.equal(family.state.events.size, 1)
    })
    await t.test('Free student and Premium family seminars are isolated by role, school and plan', async () => {
      const event = { body: 'Aula', seminar: day(2), capacity: 1, pdf }
      await assert.rejects(bk.post('material', { ...event, title: 'Peserta tidak valid', audience: 'admin' }))
      await bk.post('material', { ...event, title: 'Sesi wali', audience: 'keluarga' })
      await family.refresh()
      const parents = family.run('modules.find(m=>m.title==="Sesi wali")')
      assert.ok(parents)
      assert.equal((await family.http('/api/module/' + parents.id)).status, 200)
      await assert.rejects(student.post('event', { id: parents.id }))
      assert.equal((await student.http('/api/module/' + parents.id)).status, 403)
      await admin.post('school', { id: school.id, action: 'free', confirm: true })
      await family.refresh()
      assert.match(family.go('seminar'), /Lihat paket sekolah/)
      assert.doesNotMatch(family.go('belajar'), /Sesi wali/)
      await assert.rejects(family.post('event', { id: parents.id }))
      await assert.rejects(bk.post('material', { ...event, title: 'Sesi Premium', audience: 'keluarga' }))
      assert.equal((await family.http('/api/module/' + parents.id)).status, 403)
      await bk.post('material', { ...event, title: 'Sesi siswa', audience: 'siswa' })
      await student.refresh()
      const students = student.run('modules.find(m=>m.title==="Sesi siswa")')
      assert.match(student.go('seminar'), /Sesi siswa/)
      assert.doesNotMatch(student.go('belajar'), /Sesi wali/)
      assert.equal((await student.http('/api/module/' + students.id)).status, 200)
      await student.run('actions.event("' + students.id + '")')
      assert.ok(student.state.events.has(students.id))
      await assert.rejects(other.post('event',{id:students.id}))
      const ticket=await student.post('event',{id:students.id})
      assert.equal(ticket.ticket,(await student.post('event',{id:students.id})).ticket)
      assert.match(student.go('seminar'), /Terdaftar/)
      await student.run('actions.event("' + students.id + '")')
      assert.ok(!student.state.events.has(students.id))
      assert.doesNotMatch(student.go('seminar'), /Terdaftar/)
      await assert.rejects(second.post('event', { id: students.id }))
      await admin.post('school', { id: school.id, action: 'premium', confirm: true })
      await family.refresh()
      assert.match(family.go('seminar'), /Sesi wali/)
      assert.doesNotMatch(family.go('belajar'), /Sesi siswa/)
      await assert.rejects(family.post('event', { id: students.id }))
      await family.post('event', { id: parents.id })
      await bk.post('toggle-material', { id: students.id })
      await assert.rejects(student.post('event', { id: students.id }))
    })
    await t.test(
      'A 5 MiB file survives the Vercel request split, with an owner-bound single-use ticket',
      async () => {
        const part = Buffer.alloc(2621440, 'a')
        part.write('%PDF-1.7')
        const tail = Buffer.alloc(2621440, 'b')
        tail.write('%%EOF', tail.length - 5)
        const request = { kind: 'pdf', part: part.toString('base64') }
        await assert.rejects(student.post('upload-part', request))
        const { ticket } = await bk.post('upload-part', request)
        const body = { title: 'PDF 5 MiB', pdf: { ticket, rest: tail.toString('base64') } }
        assert.ok(Buffer.byteLength(JSON.stringify(body)) < 4500000)
        await assert.rejects(second.post('material', body))
        await bk.post('material', body)
        await assert.rejects(bk.post('material', body))
        await student.refresh()
        const file = student.run('modules.find(m=>m.title==="PDF 5 MiB")')
        const result = await student.http('/api/module/' + file.id)
        const bytes = Buffer.from(await result.arrayBuffer())
        assert.equal(bytes.length, 5242880)
        assert.ok(bytes.equals(Buffer.concat([part, tail])))
        assert.equal((await second.http('/api/module/' + file.id)).status, 403)
      }
    )
    await t.test('Family requests, BK confirms, administrator revokes access', async () => {
      await family.submit('consult', { date: day(1), time: '09:00', topic: 'Komunikasi dengan sekolah' })
      await bk.refresh()
      const { id } = bk.state.appointments[0]
      await bk.post('confirm', { id })
      await family.refresh()
      assert.match(family.go('konsultasi'), /Dikonfirmasi/)
      await family.post('cancel', { id })
      await bk.refresh()
      assert.equal(bk.state.appointments.length, 0)
      await admin.post('account', { id: other.state.user.id })
      assert.equal((await other.run("api('state')")).user, null)
      await admin.post('school', { id: school.id, action: 'disable' })
      assert.equal((await student.run("api('state')")).user, null)
    })
  })

  if (!provision)
    test('Sessions and the latest chat survive a server restart', async (t) => {
      const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'sigap-'))
      const filename = path.join(tmp, 'restart.sqlite')
      let local
      t.after(async () => {
        if (local?.listening) await new Promise((resolve) => local.close(resolve))
        fs.rmSync(tmp, { recursive: true, force: true })
      })
      async function start() {
        local = await createServer({ filename })
        await new Promise((resolve) => local.listen(0, '127.0.0.1', resolve))
        return 'http://127.0.0.1:' + local.address().port + '/api/'
      }
      let url = await start()
      const headers = { 'Content-Type': 'application/json', 'X-Sigap': '1' }
      const post = (op, data) => fetch(url + op, { method: 'POST', headers, body: JSON.stringify(data) })
      const registered = await post('register', { name: 'Restart test', role: 'siswa', password })
      headers.cookie = registered.headers.get('set-cookie').split(';')[0]
      const account = async () => await (await fetch(url + 'state', { headers })).json()
      const before = await account()
      headers['X-Account'] = String(before.user.id)
      const data = {
        step: 'story',
        path: 'story',
        safe: false,
        chats: [['Cerita di sesi pertama', '12.30', true]]
      }
      const thread = await (await post('chat', data)).json()
      await new Promise((resolve) => local.close(resolve))
      url = await start()
      const after = await account()
      assert.equal(after.user.name, before.user.name)
      assert.equal(after.chats[0].id, thread.id)
      const restored = await (await post('thread', { id: thread.id })).json()
      assert.deepEqual(restored.chats, data.chats)
      assert.equal(restored.step, 'story')
      assert.equal(fs.readFileSync(filename).includes(Buffer.from(password)), false)
    })
}
