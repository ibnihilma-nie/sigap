'use strict'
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
const blankState=()=>({
  user:null, role:'siswa', partners:[], seen:new Set(), events:new Set(), reports:[], chats:[], step:'start',
  checks:[], appointments:[], readAlerts:false, notes:[], sort:'all', draft:null,
  selection:null, quiz:null, lastCase:null, learnTab:'Semua', skin:'auto', groups:[], schools:[], accounts:[]
})
const state=blankState()
const roles={
  siswa:['Siswa','GraduationCap'],bk:['Guru BK','BookUser'],
  keluarga:['Orang Tua','UsersRound'],admin:['Administrator','Settings']
}
const premium=()=>state.user?.plan==='premium'
const menus = {
  siswa:[['siswa','Beranda','Home'],['belajar','Belajar','BookOpen'],['kuesioner','Mental Mapping','ClipboardCheck'],['sigi','SIGI Chat','MessageCircleMore'],['lapor','Berani Lapor','Megaphone'],['riwayat','Status Laporan','FileText'],['pendampingan','Pendampingan','HandHeart'],['profil','Profil','CircleUserRound']],
  bk:[['bk','Ringkasan','LayoutDashboard'],['kasus','Laporan Masuk','Inbox'],['hasil','Mental Mapping','ClipboardCheck'],['jadwal','Pendampingan','CalendarDays'],['belajar','Materi Edukasi','BookOpen'],['profil','Profil','CircleUserRound']],
  keluarga:[['keluarga','Beranda','Home'],['belajar','Ruang Belajar','BookOpen'],['parenting','Panduan Parenting','BookHeart'],['seminar','Seminar','CalendarDays'],['sigi','SIGI Chat','MessageCircleMore'],['konsultasi','Konsultasi','MessagesSquare'],['profil','Profil','CircleUserRound']],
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
actions.reset=()=>dialog('Keluar dari SIGAP?',`<p>Catatan pribadi, jawaban sementara, dan draf yang belum dikirim akan dihapus dari tab ini.</p><div class="row">${btn('close','Batal','','button soft')}${btn('clear','Keluar')}</div>`)
actions.clear=async()=>{await api('logout',{});location.replace(location.pathname+'#beranda');location.reload()}
actions.help=()=>dialog('Butuh bantuan sekarang?',`<p>Kalau kamu terancam, menjauhlah ke tempat yang lebih aman jika bisa. Temui guru atau orang dewasa yang kamu percaya. Jangan tunggu balasan Sigi.</p>
  <div class="notice warn">${icon('Phone')}<div><strong>Ancaman atau kekerasan yang sedang terjadi</strong><p>Untuk bantuan polisi di Indonesia, hubungi <b>110</b>.</p><a class="inline" target="_blank" rel="noopener" href="https://www.polri.go.id/kontak/call-center-110">Informasi resmi Polri ${icon('ExternalLink',16)}</a></div></div>
  <div class="notice">${icon('ShieldCheck')}<div><strong>Layanan perlindungan anak</strong><p>SAPA 129 KemenPPPA menerima laporan di <b>129</b> atau WhatsApp <b>08-111-129-129</b>.</p><a class="inline" target="_blank" rel="noopener" href="https://laporsapa129.kemenpppa.go.id/">Buka layanan SAPA 129 ${icon('ExternalLink',16)}</a></div></div>
  <p class="meta">Hubungi layanan tersebut secara langsung. SIGAP tidak menelepon petugas.</p>${btn('talk','Cara bicara dengan Guru BK','MessageCircle','button soft')}`)
actions.talk=()=>dialog('Menghubungi Guru BK',`<p>Temui guru BK di sekolah atau gunakan kontak resmi sekolahmu. Jika orang itu membuatmu tidak nyaman, pilih guru atau orang dewasa lain yang kamu percaya.</p><blockquote>“Bu, Pak, ada kejadian yang bikin aku tidak nyaman. Bisa kita bicara empat mata? Aku ingin tahu siapa saja yang perlu diberi tahu.”</blockquote>
  <div class="row">${btn('help','Bantuan segera','Phone','button soft')}${btn('close','Mengerti')}</div>`)
actions.privacy=()=>dialog('Privasi di SIGAP',`<p>Saat kamu masuk, percakapan disimpan di akunmu. Hanya kamu yang bisa membukanya melalui SIGAP. Chat tamu tetap di tab ini. Sigi tidak mengirim laporan otomatis.</p><p>Laporan dan lampiran yang kamu kirim tersedia untuk Guru BK sekolahmu. Jika nama disembunyikan, akunmu tetap terhubung di server untuk tindak lanjut. Hindari informasi pengenal dalam cerita dan berkas.</p><p>Jawaban Mental Mapping hanya ada di tab ini. Server mencatat penyelesaian. Guru BK dapat membaca ringkasan beserta nama akun hanya jika kamu memilih membagikannya.</p>${btn('close','Mengerti')}`)
function notice(text,sym='Info',cls='') {return `<div class="notice ${cls}">${icon(sym)}<div>${text}</div></div>`}
function heading(title,subtitle='') {return `<header class="heading"><h1>${esc(title)}</h1>${subtitle?`<p>${esc(subtitle)}</p>`:''}</header>`}
function empty(text) {return `<div class="empty">${icon('Inbox',32)}<p>${esc(text)}</p></div>`}
const dateText=value=>new Date(value+'T12:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})
const today=()=>state.today||new Date(Date.now()+7*3600000).toISOString().slice(0,10)
const hour=()=>new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})
const privacyNote=()=>notice('Jaga informasi pribadimu. '+btn('privacy','Tentang privasi','','inline'),'LockKeyhole')
