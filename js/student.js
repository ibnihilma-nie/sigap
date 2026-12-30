'use strict'
function studentHome(){
  const report=ownReports()[0]
  return `<div class="stack dashboard">${reminder()}
    <section class="welcome"><div><h1 class="slogan">Kamu <span>tidak sendirian.</span></h1>
    <p>SIGAP hadir untuk mendengarkan dan menemanimu menghadapi perundungan di sekolah.</p>
    ${link('sigi','Mulai Cerita dengan Sigi','MessageCircle')}</div>${campus('semangat')}</section>
    <section class="panel stack"><div class="spread"><h2>Fitur utama</h2>${link('program','Lihat semua fitur','','inline')}</div>
    <div class="thirds tracks">${programs.map(([name,desc,dest,,sym],i)=>`<a class="track tone-${i}" href="#${dest}"><span class="tile">${icon(sym,26)}</span><div><h3>${name}</h3><p>${desc}</p></div>${icon('ChevronRight',18)}</a>`).join('')}</div></section>
    <div class="thirds activities">
      <article class="panel stack"><span class="pill">${icon('BookOpen',18)} Modul edukasi</span><h2>Belajar bersama lawan perundungan</h2><p>Kenali bentuk dan dampaknya lewat cerita sehari-hari.</p>${link('belajar','Mulai Belajar')}</article>
      <article class="panel stack"><span class="pill">${icon('ClipboardCheck',18)} Mental Mapping</span><h2>Yuk, cek kondisi lingkunganmu!</h2><p>Langsung mulai tes mandiri atau ikuti jadwal sekolah.</p>${link('kuesioner','Buka Mental Mapping')}</article>
      <article class="panel stack"><span class="pill">${icon('Megaphone',18)} Status laporan</span><h2>Laporanmu</h2>
      ${report?`<a class="identity" href="#riwayat">${icon('ShieldCheck')}<div><b>#${report.id}</b><small>${report.status}</small></div>${icon('ChevronRight',16)}</a>`:'<p>Belum ada laporan.</p>'}${link('lapor','Berani Lapor','Megaphone')}</article>
    </div></div>`
}
function moduleCard(m,i,compact=false){
  if(m.hidden)return ''
  if(m.type==='Video'&&m.channel)return videoCard(m)
  return `<article class="panel stack module"><div class="spread"><span class="tile">${icon(m.symbol,27)}</span><small>${m.type} · ${esc(m.meta)}</small></div>
    <h3>${esc(m.title)}</h3>${m.type==='Seminar'&&state.events.has(m.id)?`<span class="pill">${icon('Check',16)} Terdaftar</span>`:''}<p>${esc(m.body[0])}</p>
    ${btn('read',!compact&&state.seen.has(m.id)?'Baca lagi':m.type==='Video'?'Lihat video':m.type==='Seminar'?'Detail seminar':'Baca materi','','inline',i)}</article>`
}
function seminarAccess(){
  return `<div class="panel stack"><span class="pill">${icon('Crown')} Premium</span>
    <h2>Seminar orang tua</h2><p>Ikuti sesi bersama Guru BK untuk mendampingi anak. Fitur ini tersedia saat sekolah berlangganan Premium.</p>
    ${link('paket','Lihat paket sekolah','Crown','button soft')}${!state.user.school?link('profil','Hubungkan sekolah','School','inline'):''}</div>`
}
function learning(){
  return `<div class="stack"><div class="lesson-intro">${heading('Ruang Belajar','Temukan e-modul, video, dan kegiatan sekolah.')}${sigi('baca')}</div>
    ${state.role==='bk'?`<div class="row">${btn('newMaterial','Unggah e-modul atau video','FilePlus')}${btn('newSeminar','Tambah seminar','CalendarPlus','button soft')}</div>`:''}
    <div class="row">${['Semua','Modul','Video','Seminar'].map(t=>btn('learnTab',t,'',state.learnTab===t?'chip active':'chip',t)).join('')}</div>
    ${state.role==='keluarga'&&!premium()&&state.learnTab==='Seminar'&&!modules.some(m=>m.type==='Seminar'&&m.price>0)?seminarAccess():`
    <div class="thirds">${modules.map((m,i)=>state.learnTab==='Semua'||m.type===state.learnTab||(state.learnTab==='Video'&&m.url?.startsWith('https://www.youtube.com'))?moduleCard(m,i):'').join('')||empty('Belum ada materi di bagian ini.')}</div>`}
    ${state.role==='bk'?`<section class="panel stack"><h2>Materi sekolah</h2>${modules.filter(m=>m.school).map(m=>toggleRow(m)).join('')||empty('Belum ada unggahan.')}</section>`:''}
    ${nextSteps([['kuesioner','Mental Mapping','ClipboardCheck'],['sigi','SIGI Chat','MessagesSquare'],['hasil','Atur Mental Mapping','CalendarDays']])}</div>`
}
actions.learnTab=t=>{state.learnTab=t;render()}
actions.read=i=>{
  const m=modules[i]
  if(!m||m.hidden)return
  dialog(m.title,`<span class="pill">${m.type} · ${esc(m.meta)}</span>${m.body.map(p=>`<p>${esc(p)}</p>`).join('')}
    <div class="stack">${m.hasPdf?`<a class="button soft" href="/api/module/${m.id}" download>${icon('Download')} Unduh e-modul PDF</a>`:''}
    ${m.url?external(m.url,m.source):''}</div><div class="row">
    ${m.type==='Seminar'?eventButton(m):btn('mark',state.seen.has(m.id)?'Selesai':'Tandai sudah dibaca','Check','button',i)}
    ${state.role!=='bk'?link('sigi','Tanya Sigi','MessagesSquare','button soft'):''}</div>`)
}
function eventButton(m){
  if(state.role==='bk'||state.role==='admin')return !preview&&!m.price?btn('seminarCapacity','Atur kapasitas','CalendarDays','chip',m.id):'<small>Pendaftaran tersedia untuk peserta seminar.</small>'
  const ticket=state.tickets?.find(t=>t.material===m.id)?.ticket
  if(m.price>0&&state.role==='keluarga')return ticket?'<small>ID tiket: '+esc(ticket)+'</small>':btn('reservePaid','Reservasi kursi','CalendarDays','button',m.id)
  if(m.audience!==state.role || (state.role==='keluarga'&&!premium()))return ''
  if(m.seminar<today())return '<small>Seminar telah berakhir.</small>'
  return (ticket?'<small>ID tiket: '+esc(ticket)+'</small>':'')+btn('event',state.events.has(m.id)?'Batalkan pendaftaran':'Daftar seminar','CalendarDays','button',m.id)
}
actions.mark=i=>{
  state.seen.add(modules[i].id)
  render()
  dialog('Materi selesai',nextSteps([['kuesioner','Mental Mapping','ClipboardCheck'],['sigi','SIGI Chat','MessagesSquare'],['hasil','Jadwal tes','CalendarDays']]))
}
actions.event=async id=>{
  const cancel=state.events.has(id)
  const result=await save('event',{id,cancel},cancel?'Pendaftaran dibatalkan.':'Pendaftaran tersimpan.')
  if(!cancel)dialog('Terdaftar di seminar',(result?.ticket?'<p>ID tiket: <b>'+esc(result.ticket)+'</b></p>':'')+nextSteps([['sigi','Tanya Sigi','MessagesSquare'],['konsultasi','Konsultasi keluarga','Heart'],['kuesioner','Mental Mapping','ClipboardCheck']]))
}
function materialDialog(seminar=false){
  dialog(seminar?'Seminar sekolah':'Tambah materi',`<form class="stack" data-form="material">
    <label>Judul<input name="title" maxlength="120" required></label>
    ${seminar?`<label>Peserta seminar<select name="audience" required>
      <option value="siswa">Siswa · Gratis</option>
      <option value="keluarga" ${premium()?'':'disabled'}>Orang tua · Premium</option></select></label>
      ${premium()?'':'<small>Seminar untuk orang tua tersedia pada paket Premium.</small>'}`:''}
    ${seminar?'<label>Kapasitas kursi<input type="number" name="capacity" min="1" max="10000" required></label><label>Kategori<input name="category" maxlength="80" required></label>':''}
    ${seminar?'<label>Tanggal seminar<input name="seminar" type="date" min="'+today()+'" required></label>':''}
    <label>${seminar?'Waktu, lokasi, dan informasi kegiatan':'Deskripsi atau isi modul'}<textarea rows="3" maxlength="1800" name="body" ${seminar?'required':''}></textarea></label>
    ${state.role==='bk'?`${preview?'<small>Gunakan teks atau tautan YouTube untuk mencoba. Unggahan PDF tersedia di akun Guru BK.</small>':'<label>E-modul PDF (maks. 5 MB)<input type="file" accept=".pdf,application/pdf" name="pdf"></label>'}
    <label>Referensi video YouTube<input name="url" type="url" maxlength="1000" placeholder="https://youtu.be/…"></label>`:''}
    <small>Gunakan materi yang diizinkan untuk dibagikan. ${state.role==='bk'?'Materi tersedia untuk akun di sekolahmu.':'Materi tersedia bagi semua sekolah.'}</small>
    <button class="button">Terbitkan</button></form>`)
}
actions.newMaterial=()=>materialDialog()
actions.newSeminar=()=>materialDialog(true)
forms.material=async data=>{
  state.learnTab='Semua'
  await save('material',{...Object.fromEntries(data),pdf:await fileData(data.get('pdf'))},'Materi diterbitkan.')
}
function followUp(){
  const sessions=ownReports().filter(r=>r.meeting||r.referral)
  return `<div class="stack">${heading('Pendampingan','Lihat jadwalmu dan siapkan hal yang ingin kamu ceritakan.')}
    <section class="panel stack"><h2>Jadwal dan rujukan</h2>${sessions.map(r=>notice(`<b>#${r.id}</b> · ${r.meeting?dateText(r.meeting)+' pukul '+esc(r.time)+' di ruang BK':'Belum dijadwalkan'}${r.referral?'<p>Guru BK menyarankan diskusi tentang rujukan ke psikolog.</p>':''}`,'CalendarDays')).join('')||empty('Belum ada jadwal.')}${link('riwayat','Lihat status laporan','FileText','inline')}</section>
    <div class="halves"><form class="panel stack" data-form="note"><h2>Catatan pribadiku</h2><p>Catatan hanya tersimpan di tab ini sampai kamu keluar atau memuat ulang.</p>
      <label>Yang ingin kusampaikan<textarea name="note" rows="3" placeholder="Aku ingin ditemani saat…" maxlength="500" required></textarea></label><button class="button">Simpan catatan</button>
      ${state.notes.map((n,i)=>`<div class="spread"><p class="user-text">${esc(n)}</p>${btn('removeNote','Hapus catatan','Trash2','icon-only',i)}</div>`).join('')}</form>
    <article class="panel stack"><h2>Kalau aku butuh bantuan lain?</h2><p>Kamu bisa menanyakan pilihan konseling atau rujukan psikolog kepada Guru BK. Ajak orang dewasa yang membuatmu nyaman.</p>${btn('talk','Cara bicara dengan Guru BK','MessagesSquare','button soft')}${btn('help','Butuh bantuan segera','LifeBuoy','inline')}</article></div>
    ${nextSteps([['sigi','Buka SIGI Chat','MessageCircle'],['belajar','Lihat e-modul','BookOpen']])}${privacyNote()}</div>`
}
forms.note=d=>{const n=d.get('note').trim();if(n){state.notes.unshift(n);render();notify('Catatan disimpan di sesi ini.')}}
actions.removeNote=i=>{state.notes.splice(+i,1);render()}

actions.seminarCapacity=id=>dialog('Atur kapasitas seminar',`<form class="stack" data-form="seminarCapacity"><input type="hidden" name="id" value="${esc(id)}"><label>Kapasitas<input type="number" name="capacity" required min="1" max="10000"></label><label>Kategori<input name="category" required maxlength="80"></label><button class="button">Simpan</button></form>`)
forms.seminarCapacity=d=>save('seminar-capacity',Object.fromEntries(d),'Kapasitas diperbarui.')
