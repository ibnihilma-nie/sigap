'use strict'
// All session data intentionally lives in this tab's memory only.
const app = document.getElementById('app')
const modal = document.getElementById('modal')
const qs = (s, root = document) => root.querySelector(s)
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[ch])
const icon = (name, size=21) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name] || ''}</svg>`
const link = (url, label, symbol='', cls='button') => `<a href="#${esc(url)}" class="${cls}">${symbol?icon(symbol):''}${esc(label)}</a>`
const btn = (action, label, symbol='', cls='button', value='') => `<button type="button" data-action="${action}" data-value="${esc(value)}" class="${cls}" aria-label="${esc(label)}" title="${esc(label)}">${symbol?icon(symbol):''}${cls.includes('icon-only')?'':esc(label)}</button>`
const logo = `<a class="logo" href="#beranda" aria-label="SIGAP, beranda"><img src="assets/logo.svg" alt="">sigap.</a>`
const sigi = (cls='') => `<img class="sigi ${cls}" src="assets/sigi.webp" alt="Sigi, maskot perisai biru ungu">`
const scene = `<div class="scene" role="img" aria-label="Sigi mengulurkan tangan di halaman sekolah"></div>`
const avatar = `<span class="avatar">${sigi()}</span>`
const state = {
  role:'siswa', seen:new Set(), events:new Set(), reports:[], chats:[], step:'start',
  checks:[], appointments:[], readAlerts:false, notes:[], sort:'all', draft:null,
  selection:null, quiz:null, pending:false, lastCase:'SL-0427', learnTab:'Semua'
}
const roles = {
  siswa:['Siswa','Adit','GraduationCap','Belajar, bercerita, dan mencari bantuan.'],
  bk:['Guru BK','Bu Rini','BookUser','Tinjau laporan dan rencanakan pendampingan.'],
  keluarga:['Orang Tua','Pak Dani','UsersRound','Pelajari cara mendampingi anak di rumah.'],
  admin:['Administrator','Admin','Settings','Kelola sekolah mitra dan konten edukasi.']
}
const menus = {
  siswa:[['siswa','Beranda','Home'],['belajar','Belajar','BookOpen'],['kuesioner','Kuesioner','ClipboardCheck'],['sigi','Chatbot Sigi','MessageCircleMore'],['lapor','Berani Lapor','Megaphone'],['riwayat','Status Laporan','FileText'],['pendampingan','Pendampingan','HandHeart'],['profil','Profil','CircleUserRound']],
  bk:[['bk','Ringkasan','LayoutDashboard'],['kasus','Laporan Masuk','Inbox'],['hasil','Hasil Kuesioner','ClipboardCheck'],['jadwal','Pendampingan','CalendarDays'],['belajar','Materi Edukasi','BookOpen'],['profil','Profil','CircleUserRound']],
  keluarga:[['keluarga','Beranda','Home'],['parenting','Panduan Parenting','BookHeart'],['seminar','Seminar','CalendarDays'],['sigi','Chatbot Sigi','MessageCircleMore'],['konsultasi','Konsultasi','MessagesSquare'],['profil','Profil','CircleUserRound']],
  admin:[['admin','Ringkasan','LayoutDashboard'],['sekolah','Sekolah Mitra','School'],['akun','Akun & Akses','UserCog'],['konten','Konten Edukasi','BookOpen'],['pengaturan','Pengaturan','Settings']]
}
const actions = {}
const forms = {}
let toastTimer
function notify(msg) {
  const bar=qs('#toast')
  bar.textContent=msg
  bar.classList.add('open')
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>bar.classList.remove('open'),3700)
}
function dialog(title,body) {
  modal.innerHTML=`<div class="dialog-head"><h2 id="modal-title">${esc(title)}</h2>${btn('close','Tutup','X','icon-only')}</div>${body}`
  if(!modal.open) modal.showModal()
  modal.scrollTop=0
}
actions.close=()=>modal.close()
actions.menu=()=>{const on=app.classList.toggle('menu-open');qs('[data-action="menu"]')?.setAttribute('aria-expanded',String(on))}
actions.reset=()=>dialog('Akhiri sesi demo?',`<p>Semua cerita, catatan, dan perubahan di tab ini akan dihapus.</p><div class="row">${btn('close','Batal','','button soft')}${btn('clear','Akhiri sesi')}</div>`)
actions.clear=()=>{history.replaceState(null,'',location.pathname+'#beranda');location.reload()}
actions.help=()=>dialog('Butuh bantuan sekarang?',`<p>Kalau kamu terancam, menjauhlah ke tempat yang lebih aman jika bisa. Temui guru atau orang dewasa yang kamu percaya. Jangan tunggu balasan Sigi.</p>
  <div class="notice warn">${icon('Phone')}<div><strong>Ancaman atau kekerasan yang sedang terjadi</strong><p>Untuk bantuan polisi di Indonesia, hubungi <b>110</b>.</p><a class="inline" target="_blank" rel="noopener" href="https://www.polri.go.id/kontak/call-center-110">Informasi resmi Polri ${icon('ExternalLink',16)}</a></div></div>
  <div class="notice">${icon('ShieldCheck')}<div><strong>Layanan perlindungan anak</strong><p>SAPA 129 KemenPPPA menerima laporan di <b>129</b> atau WhatsApp <b>08-111-129-129</b>.</p><a class="inline" target="_blank" rel="noopener" href="https://laporsapa129.kemenpppa.go.id/">Buka layanan SAPA 129 ${icon('ExternalLink',16)}</a></div></div>
  <p class="meta">Layanan di atas nyata. SIGAP adalah demo dan tidak menghubungi siapa pun.</p>${btn('talk','Cara bicara dengan Guru BK','MessageCircle','button soft')}`)
actions.talk=()=>dialog('Menghubungi Guru BK',`<p>Temui guru BK di sekolah atau gunakan kontak resmi sekolahmu. Jika orang itu membuatmu tidak nyaman, pilih guru atau orang dewasa lain yang kamu percaya.</p><blockquote>“Bu, Pak, ada kejadian yang bikin aku tidak nyaman. Bisa kita bicara empat mata? Aku ingin tahu siapa saja yang perlu diberi tahu.”</blockquote>
  <div class="row">${btn('help','Bantuan segera','Phone','button soft')}${btn('close','Mengerti')}</div>`)
actions.privacy=()=>dialog('Privasi dalam simulasi',`<p>Pakai cerita dan data rekaan saja. Jangan ketik nama lengkap, nomor telepon, atau alamat asli.</p><p>Pesan Sigi tidak otomatis menjadi laporan. Saat berganti peran, percakapan dan draf yang belum dikirim dihapus. Laporan demo dapat dilihat di peran siswa dan Guru BK pada tab ini. Portal keluarga dan admin tidak menampilkan isi laporan.</p><p>Memuat ulang halaman akan mengembalikan data awal. Tidak ada laporan, lampiran, atau percakapan yang dikirim ke sekolah atau layanan AI.</p>${btn('close','Mengerti')}`)
function notice(text,sym='Info',cls='') {return `<div class="notice ${cls}">${icon(sym)}<div>${text}</div></div>`}
function heading(title,subtitle='') {return `<header class="heading"><h1>${esc(title)}</h1>${subtitle?`<p>${esc(subtitle)}</p>`:''}</header>`}
function empty(text) {return `<div class="empty">${icon('Inbox',32)}<p>${esc(text)}</p></div>`}
const trial='Simulasi dengan data rekaan. Perubahan hilang saat halaman dimuat ulang.'
const dateText=value=>new Date(value+'T12:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const hour=()=>new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})
const demoNote=()=>notice('Gunakan data rekaan. Demo ini tidak mengirim informasi ke sekolah. '+btn('privacy','Tentang privasi','','inline'),'LockKeyhole')

