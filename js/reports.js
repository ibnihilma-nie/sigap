'use strict'
const statuses=['Diterima','Ditinjau','Dalam pendampingan','Selesai']
const types=['Verbal','Fisik','Sosial','Digital','Lainnya / belum yakin']
const positions=['Aku mengalaminya','Aku menyaksikannya','Aku terlibat dan ingin memperbaiki']
const safety=['Aku aman sekarang','Aku tidak yakin','Aku merasa terancam']
const privacy=['Sembunyikan nama di dasbor BK','Tampilkan nama akun ke Guru BK']
const steps=['Peran','Bentuk','Cerita','Kejadian','Keamanan','Privasi','Periksa']
const actors=['Teman sekelas','Kakak kelas','Adik kelas','Teman di luar sekolah','Orang dewasa di sekolah','Orang lain','Belum tahu / tidak ingin menjawab']
const urgencyOfReport=r=>r.safety===safety[2]?'high':r.safety===safety[1]||r.type==='Fisik'&&r.role===positions[0]?'medium':'low'
const ownReports=()=>state.reports.filter(r=>r.own)
const visibleName=r=>r.anon?'Tanpa nama':r.name
function choices(name,values,current){
  return values.map(v=>`<label class="choice"><input type="radio" name="${name}" value="${esc(v)}" ${current===v?'checked':''} required>${esc(v)}</label>`).join('')
}
const urgentNotice=()=>notice('Jika kamu terancam, cari orang dewasa tepercaya di tempat aman sekarang. SIGAP tidak memanggil petugas. '+btn('help','Bantuan segera','Phone','inline'),'TriangleAlert','warn')
function reportFields(d){
  switch(d.index){
    case 0:return `<h2>Apa peranmu dalam kejadian ini?</h2>${choices('role',positions,d.role)}`
    case 1:return `<h2>Apa yang terjadi?</h2><p>Pilih bentuk yang paling mendekati.</p>${choices('type',types,d.type)}
    <h3>Siapa yang melakukan perundungan atau tindakan itu?</h3><p>Pilih berdasarkan hubungan, bukan nama asli. Kamu boleh memilih "belum tahu".</p>
    ${choices('actor',actors,d.actor)}`
    case 2:return `<h2>Ceritakan dengan bahasamu sendiri</h2><p>Hindari nama, nomor telepon, alamat, dan identitas siapa pun.</p><label>Cerita singkat<textarea rows="5" name="story" maxlength="1500" required placeholder="Saat istirahat, teman sekelasku…">${esc(d.story)}</textarea></label>`
    case 3:return `<h2>Kapan dan di mana kejadiannya?</h2>
      <label>Tanggal kejadian (opsional)<input type="date" name="day" max="${today()}" value="${esc(d.day)}"></label>
      <label>Tempat atau platform<input name="place" value="${esc(d.place)}" maxlength="100" required placeholder="Kantin atau grup kelas"></label>
      ${preview?'<small>Lampiran dinonaktifkan selama mode coba.</small>':`<label>Lampiran (opsional)<input name="evidence" type="file" accept=".jpg,.jpeg,.png,.pdf"></label>
      <small>JPG, PNG atau PDF hingga 5 MB. Berkas dikirim ke Guru BK bersama laporan. Hindari informasi pengenal.</small>`}
      ${d.file?`<div class="spread">${esc(d.file)}${btn('removeFile','Hapus lampiran','X','inline')}</div>`:''}`
    case 4:return `<h2>Apakah kamu aman sekarang?</h2>${choices('safety',safety,d.safety)}<div id="urgent" ${!d.safety||d.safety===safety[0]?'hidden':''}>${urgentNotice()}</div>`
    case 5:return `<h2>Bagaimana namamu ditampilkan?</h2>${choices('visibility',privacy,d.visibility)}
    <p>Pilihan ini hanya memengaruhi nama di layar Guru BK. Cerita dan isi lampiran tetap terlihat. Jangan cantumkan identitas asli.</p>`
    case 6:return `<h2>Periksa laporanmu</h2><p>Urgensi ini membantu Guru BK menentukan prioritas, bukan memastikan seseorang sebagai pelaku atau menilai tingkat bahaya secara otomatis.</p>${detailsList(d)}${d.safety!==safety[0]?urgentNotice():''}
    <label class="choice"><input type="checkbox" name="agree" required>${preview?'Aku mengerti laporan uji ini hanya muncul di tab ini.':'Aku menyetujui pengiriman laporan ini ke Guru BK di '+esc(state.user.schoolName)+'.'}</label>`
  }
}
function detailsList(r){
  return `<dl>${[['Peran',r.role],['Bentuk',r.type],['Pihak terlibat',r.actor||'Tidak disebutkan'],['Urgensi awal',({high:'Prioritas segera',medium:'Perlu dicek',low:'Pemantauan'})[urgencyOfReport(r)]],['Cerita',r.story],['Tanggal',r.day?dateText(r.day):'Tidak disebutkan'],['Tempat',r.place],['Lampiran',r.file||'Tidak ada'],['Keamanan',r.safety],['Identitas',r.visibility||visibleName(r)]].map(([k,v])=>`<div><dt>${k}</dt><dd class="user-text">${esc(v)}</dd></div>`).join('')}</dl>${r.file&&r.id?`<a class="inline" href="/api/evidence/${r.id}" download>Unduh lampiran ${icon('Download')}</a>`:''}`
}
actions.reportAs=path=>{
  if(state.draft?.index>0) {
    return dialog('Lanjutkan draf sebelumnya?',`<p>Masih ada draf laporan di tab ini. Membuat laporan baru akan menghapus draf sebelumnya.</p>
      <div class="row">${link('lapor','Lanjutkan draf')}${btn('replaceDraft','Buat laporan baru','','button soft',path)}</div>`)
  }
  actions.replaceDraft(path)
}
actions.replaceDraft=path=>{state.draft=null;state.reportPath=path;go('lapor')}
function newReport(){
  if(!state.user.school)return `<div class="narrow stack">${heading('Berani Lapor','Bantuan gratis untuk siswa individu.')}${urgentNotice()}${notice('SIGAP belum memiliki petugas penerima laporan individu. Ceritamu tidak dikirim ke sekolah tanpa hubungan sekolah yang sah. Kamu dapat meminta bantuan orang dewasa tepercaya secara privat.','LockKeyhole')}${btn('talk','Cara meminta bantuan','HandHeart','choice')}${link('sigi','Bicarakan langkah aman dengan SIGI','MessagesSquare','choice')}${joinForm()}</div>`
  const path=state.reportPath||state.path
  const d=state.draft??={index:0,role:positions[{self:0,witness:1,reflect:2}[path]],visibility:privacy[0]}
  state.reportPath=null
  return `<div class="narrow stack"><div class="spread">${heading('Berani Lapor')}${btn('help','Bantuan segera','Phone','inline')}</div>${preview?notice('Mode coba. Laporan ini tidak dikirim ke sekolah. '+exitPreview('lapor'),'Info','warn'):privacyNote()}
    <form class="panel stack" data-form="report" autocomplete="off">
    <div class="spread"><b>Langkah ${d.index+1} dari ${steps.length} · ${steps[d.index]}</b>${btn('stopReport','Batalkan','X','inline')}</div>
    <progress max="${steps.length}" value="${d.index+1}" aria-label="Progres laporan"></progress>
    ${reportFields(d)}
    <div class="spread">${d.index?btn('reportPrev','Kembali','ChevronLeft','inline'):'<span></span>'}<button class="button">${d.index===6?'Kirim laporan':'Lanjut'} ${icon('ChevronRight',18)}</button></div>
    </form></div>`
}
function collectDraft(data){
  const d=state.draft
  for(const key of ['role','type','actor','story','day','place','safety','visibility']){
    if(data.has(key))d[key]=data.get(key).trim()
  }
  const file=data.get('evidence')
  if(file?.name){
    if(file.size>5242880||!/\.(jpe?g|png|pdf)$/i.test(file.name)){
      notify('Gunakan JPG, PNG atau PDF hingga 5 MB.');return false
    }
    d.file=file.name;d.evidence=file
  }
  return true
}
forms.report=async data=>{
  const d=state.draft
  if(!collectDraft(data))return
  if((d.index===2&&!d.story)||(d.index===3&&!d.place))return notify('Isi dulu bagian ini.')
  if(d.index<6){d.index++;return render()}
  if(!data.has('agree'))return
  const {id}=await api('report',{...d,evidence:await fileData(d.evidence,'evidence'),anon:d.visibility===privacy[0],agree:true})
  state.lastCase=id;state.draft=null
  await refresh()
  go('riwayat')
  dialog(preview?'Laporan uji tersimpan di tab ini':'Laporan sudah dikirim',`<p>Kode laporanmu <b>#${id}</b>. Lihat perkembangannya di Status Laporan.</p>
    ${d.safety!==safety[0]?urgentNotice():''}
    ${btn('close','Lihat status laporan','FileCheck','button wide')}${nextSteps([['pendampingan','Lihat pendampingan','HandHeart']])}`)
}
actions.stopReport=()=>dialog('Batalkan laporan?',`<p>Semua isian laporan ini akan dihapus.</p><div class="row">${btn('close','Tetap isi','','button soft')}${btn('discard','Hapus draf')}</div>`)
actions.discard=()=>{state.draft=null;go('siswa')}
actions.reportPrev=()=>{collectDraft(new FormData(qs('[data-form="report"]')));state.draft.index--;render()}
actions.removeFile=()=>{const f=qs('[data-form="report"]');f.elements.evidence.value='';collectDraft(new FormData(f));state.draft.file='';state.draft.evidence=null;render()}
function timeline(r){
  return `<ol class="timeline">${r.log.map(l=>`<li><div class="spread"><b>${esc(l.status)}</b><small>${esc(l.date)}</small></div><p class="user-text">${esc(l.note)}</p></li>`).join('')}</ol>`
}
function historyView(){
  const rows=ownReports(),r=rows.find(r=>r.id===state.lastCase)||rows[0]
  if(!r)return `<div class="stack">${heading('Status Laporan')}${empty('Belum ada laporan.')}${link('lapor','Berani Lapor','Megaphone')}</div>`
  return `<div class="stack"><div class="spread">${heading('Status Laporan','Pilih laporanmu untuk melihat riwayat tindak lanjut.')}${link('lapor','Buat laporan','Plus')}</div>
    ${privacyNote()}<div class="columns"><aside class="stack">${rows.map(a=>`<button class="choice ${a===r?'selected':''}" data-action="track" data-value="${a.id}">${icon('ShieldCheck')}<span>#${a.id}<small>${a.status}</small></span></button>`).join('')}</aside>
    <section class="panel stack"><h2>Laporan #${r.id}</h2>${r.safety!==safety[0]?urgentNotice():''}${timeline(r)}
    <details><summary>Lihat rincian laporan ${icon('ChevronDown')}</summary>${detailsList(r)}</details>
    ${r.meeting?notice('Pertemuan pada '+dateText(r.meeting)+' pukul '+esc(r.time)+'.','CalendarDays'):''}
    ${link('pendampingan','Lihat pendampingan','HandHeart','button soft')}</section></div></div>`
}
actions.track=id=>{state.lastCase=id;render()}
