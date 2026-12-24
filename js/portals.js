'use strict'
function stats(list){
  return `<div class="thirds stats">${list.map(([route,title,value,sym])=>`<a class="panel" href="#${route}"><span class="tile">${icon(sym,26)}</span><div><h2>${value}</h2>${title}</div>${icon('ChevronRight',18)}</a>`).join('')}</div>`
}
function casesTable(rows){
  if(!rows.length)return empty('Tidak ada laporan pada kategori ini.')
  return `<div class="cases">${rows.map(r=>`<button class="case" data-action="case" data-value="${r.id}">
    <span><b>#${r.id}</b><small>${esc(visibleName(r))} · ${r.demo?'Contoh':'Simulasi'}</small></span>
    <span>${esc(r.type)}<small>${r.safety!==safety[0]?'<strong class="critical">Perlu cek keamanan</strong>':esc(r.place)}</small></span>
    <span class="pill">${r.status}</span>${icon('ChevronRight',18)}</button>`).join('')}</div>`
}
function bkHome(){
  const rows=state.reports
  return `<div class="stack">${heading('Ringkasan Guru BK',schools[0].name+' · Data simulasi')}
  ${stats([['kasus','Laporan masuk',rows.length,'Inbox'],['jadwal','Pertemuan aktif',rows.filter(r=>r.meeting&&r.status!==statuses[3]).length,'CalendarDays'],['hasil','Ringkasan dibagikan',state.checks.length,'ClipboardCheck']])}
  <div class="panel stack"><div class="spread"><h2>Laporan terbaru</h2>${link('kasus','Semua laporan','','inline')}</div>${casesTable(rows.slice(0,4))}</div>${demoNote()}</div>`
}
function inbox(){
  if(state.selection)return caseDetail()
  const results=state.reports.filter(r=>state.sort==='all'||r.status===state.sort||(state.sort==='urgent'&&r.safety!==safety[0]&&r.status!==statuses[3]))
  return `<div class="stack">${heading('Laporan Masuk','Buka laporan untuk meninjau dan mengatur tindak lanjut.')}
    <div class="row">${['all','urgent',...statuses].map((s,i)=>btn('sort',['Semua','Cek keamanan'][i]||s,'',state.sort===s?'chip active':'chip',s)).join('')}</div>
    <section class="panel">${casesTable(results)}</section>${demoNote()}</div>`
}
actions.sort=id=>{state.sort=id;render()}
actions.case=id=>{state.selection=id;go('kasus')}
actions.allCases=()=>{state.selection=null;render()}
const options=(items,chosen)=>items.map(v=>`<option ${v===chosen?'selected':''}>${esc(v)}</option>`).join('')
function caseDetail(){
  const r=state.reports.find(a=>a.id===state.selection)
  return `<div class="stack"><div class="spread">${heading('Laporan #'+r.id)}${btn('allCases','Daftar laporan','ChevronLeft','inline')}</div>
  ${r.safety!==safety[0]?notice('Cek keamanan siswa lebih dulu. Jika ada bahaya, ikuti prosedur perlindungan sekolah. Tidak ada pemberitahuan otomatis dalam simulasi.','TriangleAlert','warn'):''}
  <div class="halves"><div class="panel stack"><h2>Detail laporan</h2>${detailsList(r)}${timeline(r)}</div>
    <form data-form="review" class="panel stack"><h2>Tindak lanjut</h2>
    <label>Status laporan<select name="status">${options(statuses,r.status)}</select></label>
    <label>Pesan untuk siswa<textarea rows="3" maxlength="450" name="note" placeholder="Tulis langkah berikutnya tanpa menyebut identitas…"></textarea></label>
    <div class="halves"><label>Tanggal konseling<input type="date" min="${today()}" name="date" value="${esc(r.meeting)}"></label><label>Jam pertemuan<input type="time" name="time" value="${esc(r.time||'09:00')}"></label></div>
    <label class="choice"><input type="checkbox" name="referral" ${r.referral?'checked':''}>Diskusikan rujukan psikolog dengan siswa</label>
    <label class="choice"><input type="checkbox" name="family" ${r.family?'checked':''}>Rencanakan diskusi tentang pelibatan wali yang aman</label>
    <small>Perubahan tampil di dasbor siswa contoh terkait. Tidak ada pesan yang dikirim ke keluarga atau psikolog.</small>
    <button class="button">Simpan tindak lanjut</button></form></div></div>`
}
forms.review=d=>{
  const r=state.reports.find(a=>a.id===state.selection)
  if(d.get('date')&&!d.get('time'))return notify('Lengkapi jam pertemuan.')
  if(!statuses.includes(d.get('status')))return
  r.status=d.get('status');r.meeting=d.get('date');r.time=d.get('time')
  r.referral=d.has('referral');r.family=d.has('family')
  const notes=[d.get('note').trim(),r.meeting?'Konseling pada '+dateText(r.meeting)+' pukul '+r.time+'.':'',r.referral?'Mari membahas pilihan rujukan psikolog.':'',r.family?'Kita bisa membahas siapa yang aman untuk dilibatkan.':'']
  r.log.push({status:r.status,date:dateText(today()),note:notes.filter(Boolean).join(' ')||'Status diperbarui oleh Guru BK.'})
  render();notify('Tindak lanjut simulasi tersimpan.')
}
function sharedResults(){
  return `<div class="stack">${heading('Hasil Kuesioner','Hanya ringkasan yang dibagikan secara sukarela. Jawaban per pertanyaan tidak ditampilkan.')}
  ${state.checks.map(c=>`<article class="panel stack"><h3>${esc(c.name)} · ${esc(c.date)}</h3><p>${esc(c.summary)}</p></article>`).join('')||empty('Belum ada ringkasan yang dibagikan siswa.')}</div>`
}
function schedule(){
  return `<section class="stack">${heading('Pendampingan','Pilih kode laporan untuk mengubah jadwal konseling.')}
    <div class="panel stack"><h2>Pertemuan siswa</h2>${state.reports.filter(r=>r.meeting&&r.status!==statuses[3]).sort((a,b)=>(a.meeting+a.time).localeCompare(b.meeting+b.time)).map(r=>btn('case','#'+r.id+' · '+dateText(r.meeting)+' pukul '+r.time,'CalendarDays','choice',r.id)).join('')||empty('Belum ada pertemuan.')}${link('kasus','Atur dari laporan masuk','Plus','inline')}</div>
    <div class="panel stack"><h2>Permintaan konsultasi keluarga</h2>${consultList(true)}</div></section>`
}
function familyHome(){
  return `<div class="stack"><section class="welcome"><div><h1>Dengarkan dulu,<br><span>temani langkahnya.</span></h1><p>Mulai percakapan dengan anak tanpa memaksa ia menceritakan semuanya.</p>${link('parenting','Baca panduan','BookHeart')}</div>${scene}</section>
    ${stats([['seminar','Ikuti seminar','Seminar','CalendarDays'],['konsultasi','Konsultasi keluarga','Guru BK','MessagesSquare'],['sigi','Tanya teman virtual','Sigi','MessageCircleMore']])}
    ${notice('Dasbor keluarga tidak memuat percakapan, kuesioner, atau isi laporan siswa.','LockKeyhole')}</div>`
}
function familyLessons(){
  return `<div class="narrow stack">${heading('Panduan Parenting','Kalimat sederhana untuk membuka percakapan.')}<div class="panel">${accordion(familyGuide)}</div>${link('konsultasi','Coba konsultasi','MessagesSquare')}</div>`
}
function seminars(){
  return `<div class="narrow stack">${heading('Seminar orang tua')}<article class="panel stack"><span class="pill">22 Januari 2027 · 09.00 WIB</span><h2>Mendengarkan tanpa menghakimi</h2><p>Latihan mendampingi anak bercerita dan menyusun pertanyaan untuk Guru BK. Acara dan pendaftaran ini hanya simulasi.</p>${eventButton('family')}</article></div>`
}
function consultList(bk=false){
  return state.appointments.map((a,i)=>`<div class="identity spread"><div>${esc(a.topic)}<small>${dateText(a.date)} · ${a.time} · ${a.confirmed?'Dikonfirmasi':'Menunggu konfirmasi'}</small></div>
    ${bk?(a.confirmed?icon('CircleCheck'):btn('confirmConsult','Konfirmasi','','inline',i)):btn('cancelConsult','Batalkan','','inline',i)}</div>`).join('')||empty('Belum ada permintaan konsultasi.')
}
function consultation(){
  return `<div class="narrow stack">${heading('Konsultasi keluarga','Ajukan waktu untuk bertemu Guru BK dalam simulasi.')}
   <form class="panel stack" data-form="consult"><label>Topik<select name="topic">${options(['Dukungan untuk anak','Keamanan digital','Komunikasi dengan sekolah'])}</select></label>
   <div class="halves"><label>Tanggal<input type="date" name="date" min="${today()}" required></label><label>Jam<select name="time">${options(['09:00','11:00','13:00'])}</select></label></div>
   <button class="button">Ajukan konsultasi demo</button></form>${consultList()}${demoNote()}</div>`
}
forms.consult=d=>{state.appointments.unshift(Object.fromEntries(d));render();notify('Permintaan demo dicatat.')}
actions.confirmConsult=i=>{state.appointments[i].confirmed=true;render()}
actions.cancelConsult=i=>{state.appointments.splice(i,1);render()}
function adminHome(){
  return `<div class="stack">${heading('Pengelolaan SIGAP','Kelola data simulasi sekolah dan materi pembelajaran.')}
  ${stats([['sekolah','Sekolah aktif',schools.filter(s=>s.active).length,'School'],['akun','Akun aktif',accounts.filter(a=>a.active).length,'UsersRound'],['konten','Materi aktif',modules.filter(m=>!m.hidden).length,'BookOpen']])}
  ${notice('Administrator tidak melihat cerita siswa, hasil kuesioner, atau isi laporan.','LockKeyhole')}
  ${link('pengaturan','Pengaturan simulasi','Settings','inline')}</div>`
}
const resources={sekolah:schools,akun:accounts,konten:modules}
function manage(kind){
  const title={sekolah:'Sekolah Mitra',akun:'Akun & Akses',konten:'Konten Edukasi'}[kind]
  return `<div class="stack">${heading(title,trial)}<div class="panel stack">
    <div class="spread"><h2>Daftar ${title.toLowerCase()}</h2>${btn('add','Tambah','Plus','button',kind)}</div>
    ${resources[kind].map((a,i)=>`<div class="identity spread"><div><b>${esc(a.name||a.title)}</b><small>${esc(a.city||a.type||roles[a.role]?.[0])} · ${a.active===false||a.hidden?'Nonaktif':'Aktif'}</small></div>${btn('toggle',a.active===false||a.hidden?'Aktifkan':'Nonaktifkan','','chip',kind+'-'+i)}</div>`).join('')}</div>
    ${notice('Data tambahan hanya untuk latihan pengelolaan. Empat akun bawaan digunakan untuk masuk. Tidak ada undangan atau akses sungguhan.')}</div>`
}
actions.toggle=value=>{
  const [kind,i]=value.split('-'),record=resources[kind][i]
  if(kind==='konten')record.hidden=!record.hidden
  else record.active=!record.active
  render()
}
actions.add=kind=>{
  const field=(label,key)=>`<label>${label}<input name="${key}" maxlength="80" required></label>`
  const fields={
    sekolah:field('Nama sekolah','name')+field('Kota','city'),
    akun:field('Nama contoh','name')+`<label>Peran<select name="role">${Object.entries(roles).slice(0,3).map(([id,[name]])=>`<option value="${id}">${name}</option>`).join('')}</select></label>`,
    konten:field('Judul materi','title')+'<label>Isi modul<textarea rows="4" name="body" maxlength="1800" required></textarea></label>'
  }
  dialog('Tambah '+({akun:'akun',konten:'modul',sekolah:'sekolah'})[kind],`<form class="stack" data-form="add"><input type="hidden" name="kind" value="${kind}">${fields[kind]}<small>Gunakan data rekaan.</small><button class="button">Simpan</button></form>`)
}
forms.add=data=>{
  const {kind,...item}=Object.fromEntries(data)
  if(kind==='konten')Object.assign(item,{type:'Modul',meta:'Materi sekolah',body:[item.body],symbol:'BookOpen'})
  else item.active=true
  resources[kind].push(item);render();notify('Data simulasi ditambahkan.')
}
function profile(){
  const [role,name,sym]=roles[state.role]
  return `<div class="narrow stack">${heading(state.role==='admin'?'Pengaturan':'Profil demo')}
    <article class="panel stack"><div class="identity"><span class="tile">${icon(sym)}</span><div><b>${name}</b><small>${role} · ${state.role==='admin'?'SIGAP':esc(schools[0].name)}</small></div></div>
    ${btn('privacy','Privasi simulasi','LockKeyhole','choice')}${link('masuk','Ganti peran','UsersRound','choice')}
    ${btn('reset','Akhiri dan hapus sesi','LogOut','choice')}</article>${demoNote()}</div>`
}
