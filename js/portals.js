'use strict'
function stats(list){
  return `<div class="thirds stats">${list.map(([route,title,value,sym])=>`<a class="panel" href="#${route}"><span class="tile">${icon(sym,26)}</span><div><h2>${value}</h2>${title}</div>${icon('ChevronRight',18)}</a>`).join('')}</div>`
}
function casesTable(rows){
  if(!rows.length)return empty('Tidak ada laporan pada kategori ini.')
  return `<div class="cases">${rows.map(r=>`<button class="case" data-action="case" data-value="${r.id}">
    <span><b>#${r.id}</b><small>${esc(visibleName(r))}</small></span>
    <span>${esc(r.type)}<small>${r.urgency==='high'||r.safety!==safety[0]?'<strong class="critical">Prioritas cek keamanan</strong>':esc(r.place)}</small></span>
    <span class="pill">${r.status}</span>${icon('ChevronRight',18)}</button>`).join('')}</div>`
}
function bkHome(){
  const rows=state.reports
  return `<div class="stack">${heading('Ringkasan Guru BK',state.user.schoolName)}
  ${stats([['kasus','Laporan masuk',rows.length,'Inbox'],['jadwal','Pertemuan aktif',rows.filter(r=>r.meeting&&r.status!==statuses[3]).length,'CalendarDays'],['hasil','Ringkasan dibagikan',state.checks.length,'ClipboardCheck']])}
  <div class="notice">${icon("KeyRound")}<div>Kode sekolah untuk siswa dan orang tua <b class="token">${esc(state.member)}</b></div></div>
  <div class="panel stack"><div class="spread"><h2>Laporan terbaru</h2>${link('kasus','Semua laporan','','inline')}</div>${casesTable(rows.slice(0,4))}</div>${nextSteps([["hasil","Jadwalkan Mental Mapping","CalendarPlus"],["belajar","Kelola e-modul","BookOpen"]])}</div>`
}
function inbox(){
  if(state.selection)return caseDetail()
  const results=state.reports.filter(r=>state.sort==='all'||r.status===state.sort||(state.sort==='urgent'&&(r.urgency==='high'||r.safety!==safety[0])&&r.status!==statuses[3]))
  return `<div class="stack">${heading('Laporan Masuk','Buka laporan untuk meninjau dan mengatur tindak lanjut.')}
    <div class="row">${['all','urgent',...statuses].map((s,i)=>btn('sort',['Semua','Cek keamanan'][i]||s,'',state.sort===s?'chip active':'chip',s)).join('')}</div>
    <section class="panel">${casesTable(results)}</section>${privacyNote()}</div>`
}
actions.sort=id=>{state.sort=id;render()}
actions.case=id=>{state.selection=id;go('kasus')}
actions.allCases=()=>{state.selection=null;render()}
const options=(items,chosen)=>items.map(v=>`<option ${v===chosen?'selected':''}>${esc(v)}</option>`).join('')
function caseDetail(){
  const r=state.reports.find(a=>a.id===state.selection)
  return `<div class="stack"><div class="spread">${heading('Laporan #'+r.id)}${btn('allCases','Daftar laporan','ChevronLeft','inline')}</div>
  ${r.urgency==='high'||r.safety!==safety[0]?notice('Cek keamanan siswa lebih dulu. Jika ada bahaya, ikuti prosedur perlindungan sekolah. Tidak ada pemberitahuan otomatis ke pihak luar.','TriangleAlert','warn'):''}
  <div class="halves"><div class="panel stack"><h2>Detail laporan</h2>${detailsList(r)}${timeline(r)}</div>
    <form data-form="review" class="panel stack"><h2>Tindak lanjut</h2>
    <label>Status laporan<select name="status">${options(statuses,r.status)}</select></label>
    <label>Pesan untuk siswa<textarea rows="3" maxlength="450" name="note" placeholder="Tulis langkah berikutnya tanpa menyebut identitas…"></textarea></label>
    <div class="halves"><label>Tanggal konseling<input type="date" min="${today()}" name="date" value="${esc(r.meeting)}"></label><label>Jam pertemuan<input type="time" name="time" value="${esc(r.time||'09:00')}"></label></div>
    <label class="choice"><input type="checkbox" name="referral" ${r.referral?'checked':''}>Diskusikan rujukan psikolog dengan siswa</label>
    <label class="choice"><input type="checkbox" name="family" ${r.family?'checked':''}>Rencanakan diskusi tentang pelibatan wali yang aman</label>
    <small>Perubahan tampil di dasbor siswa terkait. Tidak ada pesan yang dikirim ke keluarga atau psikolog.</small>
    <button class="button">Simpan tindak lanjut</button></form></div>${nextSteps([['jadwal','Cek jadwal pendampingan','CalendarDays'],['kasus','Kembali ke laporan','Inbox']])}</div>`
}
forms.review=d=>save('review',{...Object.fromEntries(d),id:state.selection,referral:d.has('referral'),family:d.has('family')},'Tindak lanjut tersimpan.')
function sharedResults(){
  return `<div class="stack">${heading('Mental Mapping')}${scheduleForm()}<h2>Ringkasan dari siswa</h2><p>Hanya ringkasan yang dibagikan secara sukarela. Jawaban per pertanyaan tidak ditampilkan.</p>
  ${state.checks.map(c=>`<article class="panel stack"><h3>${esc(c.name)} · ${esc(c.date)}</h3><p>${esc(c.summary)}</p></article>`).join('')||empty('Belum ada ringkasan yang dibagikan siswa.')}</div>`
}
function schedule(){
  return `<section class="stack">${heading('Pendampingan','Pilih kode laporan untuk mengubah jadwal konseling.')}
    <div class="panel stack"><h2>Pertemuan siswa</h2>${state.reports.filter(r=>r.meeting&&r.status!==statuses[3]).sort((a,b)=>(a.meeting+a.time).localeCompare(b.meeting+b.time)).map(r=>btn('case','#'+r.id+' · '+dateText(r.meeting)+' pukul '+r.time,'CalendarDays','choice',r.id)).join('')||empty('Belum ada pertemuan.')}${link('kasus','Atur dari laporan masuk','Plus','inline')}</div>
    <div class="panel stack"><h2>Permintaan konsultasi keluarga</h2>${consultList(true)}</div></section>`
}
function familyHome(){
  return `<div class="stack"><section class="welcome"><div><h1>Dengarkan dulu,<br><span>temani langkahnya.</span></h1><p>Mulai percakapan dengan anak tanpa memaksa ia menceritakan semuanya.</p>${link('parenting','Baca panduan','BookHeart')}</div>${campus('peluk')}</section>
    ${stats([['seminar',premium()?'Lihat jadwal':'Paket Premium','Seminar orang tua','CalendarDays'],['konsultasi','Konsultasi keluarga','Guru BK','MessagesSquare'],['sigi','Tanya teman virtual','Sigi','MessageCircleMore']])}
    ${notice('Dasbor keluarga tidak memuat percakapan, kuesioner, atau isi laporan siswa.','LockKeyhole')}</div>`
}
function familyLessons(){
  return `<div class="narrow stack">${heading('Panduan Parenting','Kalimat sederhana untuk membuka percakapan.')}<div class="panel">${accordion(familyGuide)}</div>${link('konsultasi','Ajukan konsultasi','MessagesSquare')}</div>`
}
const seminarTopics=[['Pencegahan dan deteksi dini','Tanda perundungan, cara mencegah dan membangun sekolah aman'],['Komunikasi dan dukungan emosi','Mendengarkan anak, respons tanpa menyalahkan, dan membangun kepercayaan'],['Keamanan digital','Cyberbullying, privasi, bukti digital, dan batas penggunaan media sosial'],['Pemulihan dan tindak lanjut','Langkah setelah kejadian, pendampingan, dan pemulihan yang aman']]
function seminars(){
  const student=state.role==='siswa'
  if(!student&&!premium()&&!modules.some(m=>m.type==='Seminar'&&m.price>0))return `<div class="narrow stack">${seminarAccess()}${nextSteps([['parenting','Panduan orang tua','BookHeart'],['konsultasi','Konsultasi','MessagesSquare']])}</div>`
  const title=student?'Seminar siswa':'Seminar orang tua'
  const subtitle=student?'Gratis untuk siswa.':'Seminar sekolah Premium dan tiket individu sesuai jadwal.'
  const items=modules.map((m,i)=>m.type==='Seminar'&&m.audience===state.role?moduleCard(m,i):'').join('')
  return `<div class="stack">${heading(title,subtitle)}
    <section class="panel stack"><h2>Pilih materi sesuai kebutuhan</h2><div class="halves">${seminarTopics.map(([title,body])=>`<article class="choice"><strong>${esc(title)}</strong><p>${esc(body)}</p></article>`).join('')}</div><small>Topik adalah klasifikasi materi usulan; jadwal dan ketersediaan mengikuti seminar yang diterbitkan sekolah.</small></section>
    ${preview&&!student?btn('qrPreview','Coba QRIS seminar (dummy)','CreditCard','button soft','seminar'):''}
    ${items?`<div class="thirds">${items}</div>`:empty('Belum ada seminar terjadwal.')}
    ${nextSteps(student?[['belajar','Ruang Belajar','BookOpen'],['sigi','SIGI Chat','MessagesSquare']]:[['parenting','Panduan orang tua','BookHeart'],['konsultasi','Konsultasi','MessagesSquare']])}</div>`
}
function consultList(bk=false){
  return state.appointments.map(a=>`<div class="identity spread"><div>${bk?esc(a.name)+' · ':''}${esc(a.topic)}<small>${dateText(a.date)} · ${esc(a.time)} · ${a.confirmed?'Dikonfirmasi':'Menunggu konfirmasi'}</small></div>
    ${bk?(a.confirmed?icon('CircleCheck'):btn('confirmConsult','Konfirmasi','','inline',a.id)):btn('cancelConsult','Batalkan','','inline',a.id)}</div>`).join('')||empty('Belum ada permintaan konsultasi.')
}
function consultation(){
  if(!state.user.school)return `<div class="narrow stack">${heading('Konsultasi keluarga')}${notice('Untuk jalur individu, pilih pendampingan melalui orang tua atau psikolog mitra. Guru BK hanya menerima permintaan dari sekolah terhubung. Jika ada bahaya, gunakan Bantuan segera.','ShieldCheck')}${link('paket','Lihat layanan individu','Crown')}</div>`
  return `<div class="narrow stack">${heading('Konsultasi keluarga','Ajukan waktu untuk bertemu Guru BK.')}
   <form class="panel stack" data-form="consult"><label>Tingkat kebutuhan bantuan<select name="urgency" required><option value="low">Rendah — ingin belajar atau konsultasi pencegahan</option><option value="medium">Sedang — kejadian berulang atau mulai mengganggu aktivitas</option><option value="high">Tinggi — ada ancaman atau tidak aman saat ini</option></select></label><label>Topik<select name="topic">${options(['Dukungan untuk anak','Keamanan digital','Komunikasi dengan sekolah'])}</select></label><p class="meta">Konsultasi biasa dijadwalkan bersama Guru BK. Jika ada ancaman saat ini, segera cari bantuan; jangan menunggu jadwal.</p>
   <div class="halves"><label>Tanggal<input type="date" name="date" min="${today()}" required></label><label>Jam<select name="time">${options(['09:00','11:00','13:00'])}</select></label></div>
   <button class="button">Ajukan konsultasi</button></form>${consultList()}${nextSteps([['parenting','Baca panduan','BookHeart'],['sigi','SIGI Chat','MessagesSquare']])}${privacyNote()}</div>`
}
forms.consult=d=>{
  if(d.get('urgency')==='high'){
    actions.help()
    return
  }
  return save('consult',Object.fromEntries(d),'Permintaan konsultasi tercatat. Guru BK akan meninjau kebutuhan bantuan dan mengonfirmasi jadwal.')
}
actions.confirmConsult=id=>save('confirm',{id},'Waktu konsultasi dikonfirmasi.')
actions.cancelConsult=id=>save('cancel',{id},'Permintaan dibatalkan.')
function adminHome(){
  return `<div class="stack">${heading('Pengelolaan SIGAP','Kelola sekolah, akses akun, dan materi pembelajaran.')}
  ${stats([['sekolah','Sekolah aktif',state.schools.filter(s=>s.status==='active').length,'School'],['akun','Akun aktif',state.accounts.filter(a=>a.active).length,'UsersRound'],['konten','Materi aktif',modules.filter(m=>!m.hidden).length,'BookOpen']])}
  ${link('sekolah',state.schools.filter(s=>s.status==='pending').length+' pengajuan sekolah menunggu verifikasi','Inbox','choice')}
  ${notice('Administrator tidak melihat isi percakapan, jawaban, atau laporan siswa.','LockKeyhole')}</div>`
}
function schoolRow(s){
  const live=s.status==='active'
  const status=live?(s.plan==='premium'?'Premium':'Gratis'):s.status==='pending'?'Menunggu verifikasi':'Nonaktif'
  return `<article class="panel stack"><div class="spread"><h2>${esc(s.name)}</h2><span class="pill">${status}</span></div>
  <div>${esc(s.city)} · NPSN: ${esc(s.npsn||'Belum dicatat')} · ${esc(s.contact)} · ${esc(s.email)}<br><small>Pengajuan ${s.requested==='premium'?'Premium':'Gratis'} · ${s.listed?'Boleh ditampilkan':'Tidak dipublikasikan'}</small></div>
  ${live?notice('Kode anggota <b class="token">'+esc(s.member)+'</b><br>Undangan sekali pakai Guru BK <b class="token">'+esc(s.invite||'Sudah dipakai')+'</b>','KeyRound'):''}
  ${live&&s.plan==='free'&&s.requested==='premium'?notice('Guru BK mengajukan peningkatan ke Premium. Hubungi penanggung jawab sekolah.','Crown'):''}
  <div class="row">${[['free','Aktifkan Gratis'],['premium','Aktifkan Premium'],['invite','Undangan BK baru'],['disable',live?'Nonaktifkan':'Tolak pengajuan']]
    .filter(([key])=>live?key!==s.plan:key!=='invite'&&(key!=='disable'||s.status==='pending'))
    .map(([key,label])=>btn('schoolAction',label,'','chip',s.id+'-'+key)).join('')}</div></article>`
}
actions.schoolAction=value=>{
  const [id,action]=value.split('-')
  const s=state.schools.find(x=>x.id===+id)
  const message=preview?'Terapkan perubahan hanya pada sekolah uji. Tidak ada pembayaran.':{free:'Identitas sekolah sudah saya verifikasi dan paket Gratis bisa diaktifkan.',premium:'Identitas sekolah dan pembayaran Premium sudah saya verifikasi.',invite:'Ganti kode undangan lama dengan undangan baru untuk Guru BK terverifikasi.',disable:'Nonaktifkan sekolah ini beserta akses anggotanya.'}[action]
  dialog(s.name,`<form class="stack" data-form="schoolAction"><input type="hidden" name="id" value="${id}"><input type="hidden" name="action" value="${action}">
    <label class="choice"><input name="confirm" type="checkbox" required>${message}</label><button class="button">Konfirmasi</button></form>`)
}
forms.schoolAction=d=>save('school',{...Object.fromEntries(d),confirm:d.has('confirm')},'Status sekolah diperbarui.')
function toggleRow(m){
  return `<div class="identity spread"><div><b>${esc(m.title)}</b><small>${m.type} · ${m.hidden?'Tersembunyi':'Terbit'}</small></div>${btn('toggleMaterial',m.hidden?'Tampilkan':'Sembunyikan','','chip',m.id)}</div>`
}
actions.toggleMaterial=id=>save('toggle-material',{id})
actions.toggleAccount=id=>save('account',{id})
function manage(kind){
  const title={sekolah:'Sekolah Mitra',akun:'Akun & Akses',konten:'Konten Edukasi'}[kind]
  const rows=kind==='sekolah'?state.schools.map(schoolRow):kind==='akun'?state.accounts.map(a=>`<div class="identity spread">
    <div><b>${esc(a.name)}</b><small>${roles[a.role][0]} · ${esc(a.schoolName||'SIGAP')} · ${a.active?'Aktif':'Nonaktif'}</small></div>
    ${a.role==='admin'?'':btn('toggleAccount',a.active?'Nonaktifkan':'Aktifkan','','chip',a.id)}</div>`):modules.map(toggleRow)
  return `<div class="stack"><div class="spread">${heading(title)}
    ${kind==='sekolah'?btn('apply','Daftarkan sekolah','Plus')+(!preview?btn('referenceForm','Catat referensi resmi','School','chip'):''):kind==='konten'?btn('newMaterial','Tambah modul','Plus')+(!preview?btn('paidSeminarForm','Tambah seminar individu','CalendarDays','chip'):''):''}</div>
    ${rows.join('')||empty('Belum ada data.')}${kind==='akun'&&!preview?guardianAdmin():''}</div>`
}
function profile(){
  const [role]=roles[state.role]
  return `<div class="narrow stack">${heading(state.role==='admin'?'Pengaturan':'Profil')}
    <article class="panel stack"><div class="identity profile-id">${avatar}<div><b>${esc(state.user.name)}</b><small>${role} · ${esc(state.user.schoolName||'SIGAP')}</small></div></div>
    ${link('paket',premium()?'Premium aktif':'Lihat manfaat Premium','Crown','choice')}
    ${preview&&state.role==='keluarga'?btn('qrPreview','Coba pembayaran Premium (dummy)','CreditCard','choice','chat'):''}
    ${btn('privacy','Privasi','LockKeyhole','choice')}${btn('reset','Keluar','LogOut','choice')}</article>
    ${!preview&&['siswa','keluarga'].includes(state.role)?guardianPanel():''}
    ${!state.user.school&&state.role!=='admin'?joinForm():''}</div>`
}

function guardianPanel(){
  const student=state.role==='siswa'
  return `<section class="panel stack"><h2>Hubungan akun wali</h2><p>Wali tidak menerima isi chat, laporan atau jawaban mapping. Hubungan hanya untuk akses layanan yang disetujui.</p>
  ${student?btn('guardianInvite','Buat kode undangan wali','KeyRound','button soft'):`<form class="stack" data-form="guardianClaim"><label>Kode dari siswa<input name="invite" required maxlength="40" autocomplete="off"></label><button class="button">Ajukan hubungan</button></form>`}
  ${(state.guardianLinks||[]).map(l=>`<div class="choice stack"><b>${esc(l.name)}</b><small>${esc(({pending:'Menunggu persetujuan siswa',consented:'Menunggu pemeriksaan wali oleh administrator',verified:'Terverifikasi',revoked:'Dicabut'})[l.state])}</small>${student&&l.state==='pending'?btn('guardianConsent','Setujui wali ini','Check','chip',l.guardian):''}${l.state!=='revoked'?btn('guardianRevoke','Cabut akses','X','chip',student?l.guardian:l.student):''}</div>`).join('')}
  ${!student?(state.guardianLinks||[]).filter(l=>l.state==='verified').map(l=>btn('individualChat','Ajukan Premium Chat untuk '+l.name,'Crown','chip',l.student)).join(''):''}
  ${!student?(state.orders||[]).map(o=>`<div class="choice"><b>${esc(o.product)} · Rp${o.amount.toLocaleString('id-ID')}</b><small>${esc(o.state)}</small>${o.state==='pending'?btn('payQr','Buka atau cek QRIS','CreditCard','chip',o.id):''}</div>`).join(''):''}
  ${student?btn('mappingRevoke','Tarik ringkasan mapping dari Guru BK','LockKeyhole','chip'):''}</section>`
}
actions.guardianInvite=async()=>{const r=await api('guardian-invite',{});dialog('Kode undangan wali','<p>Berikan hanya kepada wali tepercaya. Berlaku 10 menit, sekali pakai.</p><p class="user-text">'+esc(r.invite)+'</p>')}
forms.guardianClaim=d=>save('guardian-claim',Object.fromEntries(d),'Permintaan tercatat.')
actions.guardianConsent=id=>dialog('Setujui hubungan wali?',`<p>Setujui hanya jika ini benar-benar wali yang kamu kenal. Tim SIGAP harus memeriksa kewenangan wali sebelum akses aktif.</p>${btn('confirmGuardian','Setujui','Check','button',id)}`)
actions.confirmGuardian=id=>save('guardian-consent',{guardian:Number(id),confirm:true},'Persetujuan dicatat.')
actions.guardianRevoke=id=>save('guardian-revoke',state.role==='siswa'?{guardian:Number(id)}:{student:Number(id)},'Akses dicabut.')
actions.mappingRevoke=()=>save('mapping-revoke',{},'Ringkasan tidak lagi tampil pada dasbor BK.')
function guardianAdmin(){return `<section class="panel stack"><h2>Verifikasi hubungan wali</h2><p>Periksa identitas dan kewenangan wali secara privat melalui SOP. Jangan unggah dokumen pribadi ke SIGAP.</p>${(state.guardianLinks||[]).map(l=>`<div class="choice">Siswa #${l.student} · Wali #${l.guardian} ${btn('guardianVerify','Verifikasi','Check','chip',l.student+'-'+l.guardian)}</div>`).join('')||empty('Tidak ada permintaan menunggu.')}</section>`}
actions.guardianVerify=value=>{const [student,guardian]=value.split('-');dialog('Verifikasi wali',`<form class="stack" data-form="guardianVerify"><input type="hidden" name="student" value="${student}"><input type="hidden" name="guardian" value="${guardian}"><label class="choice"><input type="checkbox" name="confirm" required>Identitas dan kewenangan wali sudah diperiksa secara terpisah.</label><button class="button">Verifikasi</button></form>`)}
forms.guardianVerify=d=>save('guardian-verify',{...Object.fromEntries(d),confirm:d.has('confirm')},'Hubungan wali terverifikasi.')
actions.referenceForm=()=>dialog('Catat referensi sekolah resmi',`<form class="stack" data-form="reference"><a href="https://referensi.data.kemendikdasmen.go.id/satpen/cari" target="_blank" rel="noopener noreferrer">Buka referensi Kemendikdasmen</a><label>NPSN<input name="npsn" required maxlength="8" pattern="[A-Za-z0-9]{8}"></label><label>Nama resmi<input name="name" required maxlength="100"></label><label>Wilayah<select name="city">${options(['Jakarta Selatan','Jakarta Timur','Jakarta Barat','Jakarta Utara','Jakarta Pusat','Kabupaten Kepulauan Seribu','Kota Tangerang Selatan','Kota Tangerang','Kabupaten Tangerang','Kota Depok','Kota Bogor','Kabupaten Bogor','Kota Bekasi','Kabupaten Bekasi'])}</select></label><label>Jenjang<select name="level">${options(['SMP','MTs'])}</select></label><label class="choice"><input name="confirm" type="checkbox" required>Saya telah memeriksa NPSN, nama, wilayah dan jenjang dari sumber resmi.</label><button class="button">Simpan referensi</button></form>`)
forms.reference=d=>save('school-reference',{...Object.fromEntries(d),source:'https://referensi.data.kemendikdasmen.go.id/satpen/cari',confirm:d.has('confirm')},'Referensi resmi tercatat.')

actions.individualChat=id=>dialog('Premium Chat individu',`<p>Harga final tersedia dari server sebelum QRIS dibuka. Hanya untuk siswa yang telah menyetujui wali terverifikasi. Pembayaran tidak membagikan isi chat.</p>${btn('orderChat','Buat pesanan','Crown','button',id)}`)
actions.orderChat=async id=>{const o=await save('individual-order',{student:Number(id),product:'chat'});dialog('Pesanan QRIS',`<p>Total Rp${o.amount.toLocaleString('id-ID')}. Jangan membayar jika nominal berbeda.</p>${btn('payQr','Buka QRIS','CreditCard','button',o.id)}`)}
actions.payQr=async id=>{const r=await save('qris-checkout',{id});dialog('Status pembayaran',`<p>${r.sandbox?'Sandbox pengujian — tidak memberikan akses produksi. ':''}Status: ${esc(r.state)}.</p>${r.ticket?'<p>ID tiket: '+esc(r.ticket)+'</p>':''}${r.qrUrl?`<a class="button" href="${esc(r.qrUrl)}" target="_blank" rel="noopener noreferrer">Buka QRIS resmi</a>`:''}${btn('payQr','Cek status','RotateCcw','chip',id)}`)}

actions.paidSeminarForm=()=>dialog('Publikasikan seminar orang tua',`<form class="stack" data-form="paidSeminar"><label>Judul<input name="title" required maxlength="120"></label><label>Topik<input name="category" required maxlength="80"></label><label>Tanggal<input type="date" name="date" required min="${today()}"></label><label>Kapasitas<input type="number" name="capacity" min="1" max="10000" required></label><label>Waktu, lokasi, penyelenggara dan informasi kegiatan<textarea name="body" maxlength="1800" required></textarea></label><p>Harga mengikuti konfigurasi server. Publikasikan hanya kegiatan yang benar-benar tersedia.</p><button class="button">Terbitkan</button></form>`)
forms.paidSeminar=d=>save('paid-seminar-create',Object.fromEntries(d),'Seminar diterbitkan.')
actions.reservePaid=async id=>{const o=await save('seminar-order',{id});dialog('Reservasi kursi',`<p>Kursi ditahan sementara. Total Rp${o.amount.toLocaleString('id-ID')}. Tiket hanya terbit setelah pembayaran terverifikasi.</p>${btn('payQr','Buka QRIS','CreditCard','button',o.id)}`)}

// Decorative QR placeholder only: cannot be scanned, does not encode a payment payload,
// and never calls a checkout endpoint or grants a ticket or entitlement.
actions.qrPreview=kind=>{
  if(!preview||state.role!=='keluarga')return
  const seminar=kind==='seminar'
  const cells=Array.from({length:169},(_,i)=>{
    const x=i%13,y=Math.floor(i/13)
    return `<span class="${(x*7+y*11+x*y*3)%9<4?'on':''}"></span>`
  }).join('')
  dialog('Pratinjau QRIS',`<div class="stack"><span class="pill">DEMO · Bukan alat pembayaran</span>
    <p>${seminar?'Seminar orang tua':'SIGI Chat Premium / bulan'} · Rp${seminar?'25.000':'20.000'}</p>
    <div class="qr-placeholder" role="img" aria-label="Ilustrasi QR dummy, tidak dapat dipindai"><div class="qr-placeholder-grid" aria-hidden="true">${cells}</div><strong>DEMO</strong></div>
    <p>QR dummy tidak dapat dipindai. Tidak ada transaksi, aktivasi Premium, atau tiket yang diterbitkan.</p>
    ${btn('close','Tutup','','button soft')}</div>`)
}
