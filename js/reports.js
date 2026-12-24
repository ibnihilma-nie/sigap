'use strict'
const statuses=['Diterima','Ditinjau','Dalam pendampingan','Selesai']
const types=['Verbal','Fisik','Sosial','Digital','Lainnya / belum yakin']
const positions=['Aku mengalaminya','Aku menyaksikannya','Aku terlibat dan ingin memperbaiki']
const safety=['Aku aman sekarang','Aku tidak yakin','Aku merasa terancam']
const privacy=['Sembunyikan nama di dasbor BK','Tampilkan nama akun demo ke Guru BK']
const steps=['Peran','Bentuk','Cerita','Kejadian','Keamanan','Privasi','Periksa']
const ownReports=()=>state.reports.filter(r=>r.own)
const visibleName=r=>r.anon?'Tanpa nama':r.name
function sample(id,own,type,stage,unsafe,story){
  return {id,own,type,story,role:positions[0],demo:true,name:own?'Adit':'Siswa contoh',anon:!own,
    day:'2026-12-10',place:'Lingkungan sekolah',safety:safety[unsafe?1:0],
    status:statuses[stage],meeting:own?'2027-01-12':'',time:'10:00',log:statuses.slice(0,stage+1).map((s,i)=>({status:s,date:dateText('2026-12-'+(10+i)),note:['Laporan dicatat.','Guru BK memeriksa kebutuhan siswa.','Pertemuan awal dijadwalkan.','Tindak lanjut selesai.'][i]}))}
}
state.reports=[
  sample('SL-0427',true,'Verbal',2,false,'Aku sering dipanggil dengan julukan yang tidak kusukai saat istirahat.'),
  sample('SL-0426',false,'Sosial',0,true,'Ada teman yang terus melarangku bergabung saat kerja kelompok.'),
  sample('SL-0425',false,'Digital',1,false,'Pesanku disebarkan untuk mengejekku di grup kelas.'),
  sample('SL-0424',false,'Fisik',3,false,'Aku pernah didorong beberapa kali di kantin.')
]
function choices(name,values,current){
  return values.map(v=>`<label class="choice"><input type="radio" name="${name}" value="${esc(v)}" ${current===v?'checked':''} required>${esc(v)}</label>`).join('')
}
const urgentNotice=()=>notice('Jika kamu terancam, cari orang dewasa tepercaya di tempat aman sekarang. Demo ini tidak memanggil petugas. '+btn('help','Bantuan segera','Phone','inline'),'TriangleAlert','warn')
function reportFields(d){
  switch(d.index){
    case 0:return `<h2>Apa peranmu dalam kejadian ini?</h2>${choices('role',positions,d.role)}`
    case 1:return `<h2>Apa yang terjadi?</h2><p>Pilih bentuk yang paling mendekati.</p>${choices('type',types,d.type)}`
    case 2:return `<h2>Ceritakan dengan bahasamu sendiri</h2><p>Pakai contoh rekaan. Hindari nama, nomor telepon, alamat, dan identitas siapa pun.</p><label>Cerita singkat<textarea rows="5" name="story" maxlength="1500" required placeholder="Saat istirahat, teman sekelasku…">${esc(d.story)}</textarea></label>`
    case 3:return `<h2>Kapan dan di mana kejadiannya?</h2>
      <label>Tanggal kejadian (opsional)<input type="date" name="day" max="${today()}" value="${esc(d.day)}"></label>
      <label>Tempat atau platform<input name="place" value="${esc(d.place)}" maxlength="100" required placeholder="Contoh, kantin atau grup kelas"></label>
      <label>Lampiran simulasi (opsional)<input name="evidence" type="file" accept=".jpg,.jpeg,.png,.pdf"></label>
      <small>JPG, PNG atau PDF hingga 5 MB. Pilih berkas contoh. Hanya nama berkas yang ditampilkan. Tidak ada unggahan.</small>
      ${d.file?`<div class="spread">${esc(d.file)}${btn('removeFile','Hapus lampiran','X','inline')}</div>`:''}`
    case 4:return `<h2>Apakah kamu aman sekarang?</h2>${choices('safety',safety,d.safety)}<div id="urgent" ${!d.safety||d.safety===safety[0]?'hidden':''}>${urgentNotice()}</div>`
    case 5:return `<h2>Bagaimana namamu ditampilkan?</h2>${choices('visibility',privacy,d.visibility)}
    <p>Pilihan ini hanya memengaruhi nama di layar Guru BK. Cerita dan nama lampiran tetap terlihat. Jangan cantumkan identitas asli.</p>`
    case 6:return `<h2>Periksa laporan latihanmu</h2>${detailsList(d)}${d.safety!==safety[0]?urgentNotice():''}
    <label class="choice"><input type="checkbox" name="agree" required>Aku paham bahwa ini simulasi. Laporan hanya muncul di tab ini dan tidak dikirim ke sekolah.</label>`
  }
}
function detailsList(r){
  return `<dl>${[['Peran',r.role],['Bentuk',r.type],['Cerita',r.story],['Tanggal',r.day?dateText(r.day):'Tidak disebutkan'],['Tempat',r.place],['Lampiran',r.file||'Tidak ada'],['Keamanan',r.safety],['Identitas',r.visibility||visibleName(r)]].map(([k,v])=>`<div><dt>${k}</dt><dd class="user-text">${esc(v)}</dd></div>`).join('')}</dl>`
}
function newReport(){
  const d=state.draft??={index:0,role:state.path==='witness'?positions[1]:null,visibility:privacy[0]}
  return `<div class="narrow stack"><div class="spread">${heading('Berani Lapor')}${btn('help','Bantuan segera','Phone','inline')}</div>${demoNote()}
    <form class="panel stack" data-form="report" autocomplete="off">
    <div class="spread"><b>Langkah ${d.index+1} dari ${steps.length} · ${steps[d.index]}</b>${btn('stopReport','Batalkan','X','inline')}</div>
    <progress max="${steps.length}" value="${d.index+1}" aria-label="Progres laporan"></progress>
    ${reportFields(d)}
    <div class="spread">${d.index?btn('reportPrev','Kembali','ChevronLeft','inline'):'<span></span>'}<button class="button">${d.index===6?'Kirim laporan simulasi':'Lanjut'} ${icon('ChevronRight',18)}</button></div>
    </form></div>`
}
function collectDraft(data){
  const d=state.draft
  for(const key of ['role','type','story','day','place','safety','visibility']){
    if(data.has(key))d[key]=data.get(key).trim()
  }
  const file=data.get('evidence')
  if(file?.name){
    if(file.size>5242880||!/\.(jpe?g|png|pdf)$/i.test(file.name)){
      notify('Gunakan JPG, PNG atau PDF hingga 5 MB.');return false
    }
    d.file=file.name
  }
  return true
}
forms.report=data=>{
  const d=state.draft
  if(!collectDraft(data))return
  if((d.index===2&&!d.story)||(d.index===3&&!d.place))return notify('Isi dulu bagian ini dengan contoh rekaan.')
  if(d.index<6){d.index++;return render()}
  if(!data.has('agree'))return
  const id='SL-'+String(424+state.reports.length).padStart(4,'0')
  const {role,type,story,day,place,safety:condition,file}=d
  state.reports.unshift({id,role,type,story,day,place,safety:condition,file,own:true,name:roles.siswa[1],anon:d.visibility===privacy[0],status:statuses[0],log:[{status:statuses[0],date:dateText(today()),note:'Laporan dicatat dalam simulasi.'}]})
  state.lastCase=id;state.draft=null;go('riwayat')
  dialog('Laporan simulasi dicatat',`<p>Kode laporanmu <b>#${id}</b>. Lihat perkembangannya di Status Laporan. Untuk mencoba tindak lanjut, ganti peran ke Guru BK di tab yang sama.</p>
    ${condition!==safety[0]?urgentNotice():notice('Sekolah tidak menerima laporan ini. Jika perlu bantuan nyata, hubungi guru yang kamu percaya.')}
    ${btn('close','Lihat status laporan','FileCheck','button wide')}`)
}
actions.stopReport=()=>dialog('Batalkan laporan?',`<p>Semua isian laporan ini akan dihapus.</p><div class="row">${btn('close','Tetap isi','','button soft')}${btn('discard','Hapus draf')}</div>`)
actions.discard=()=>{state.draft=null;go('siswa')}
actions.reportPrev=()=>{collectDraft(new FormData(qs('[data-form="report"]')));state.draft.index--;render()}
actions.removeFile=()=>{const f=qs('[data-form="report"]');f.elements.evidence.value='';collectDraft(new FormData(f));state.draft.file='';render()}
function timeline(r){
  return `<ol class="timeline">${r.log.map(l=>`<li><div class="spread"><b>${esc(l.status)}</b><small>${esc(l.date)}</small></div><p class="user-text">${esc(l.note)}</p></li>`).join('')}</ol>`
}
function historyView(){
  const rows=ownReports(),r=rows.find(r=>r.id===state.lastCase)||rows[0]
  return `<div class="stack"><div class="spread">${heading('Status Laporan','Pilih laporanmu untuk melihat riwayat tindak lanjut.')}${link('lapor','Buat laporan','Plus')}</div>
    ${demoNote()}<div class="columns"><aside class="stack">${rows.map(a=>`<button class="choice ${a===r?'selected':''}" data-action="track" data-value="${a.id}">${icon('ShieldCheck')}<span>#${a.id} · ${a.demo?'Contoh':'Simulasi'}<small>${a.status}</small></span></button>`).join('')}</aside>
    <section class="panel stack"><h2>Laporan #${r.id}</h2>${r.safety!==safety[0]?urgentNotice():''}${timeline(r)}
    <details><summary>Lihat rincian laporan ${icon('ChevronDown')}</summary>${detailsList(r)}</details>
    ${r.meeting?notice('Simulasi pertemuan pada '+dateText(r.meeting)+' pukul '+esc(r.time)+'.','CalendarDays'):''}
    ${link('pendampingan','Lihat pendampingan','HandHeart','button soft')}</section></div></div>`
}
actions.track=id=>{state.lastCase=id;render()}
