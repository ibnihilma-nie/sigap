'use strict'
function founders(){
  const team=[['Khaira','jpeg'],['Hilma','webp'],['Ghaitsa','webp'],['Olivia','jpeg']]
  return `<section id="founder" class="wrap founders" aria-labelledby="founders-title">
    <div class="eyebrow">Founder</div><h2 id="founders-title">Kenalan dengan Founder SIGAP</h2>
    <div class="portraits">${team.map(([name,format])=>{
      const file=name.toLowerCase()
      return `<figure><div class="portrait ${file}"><img loading="lazy" decoding="async" src="assets/founders/${file}.${format}" alt="Foto ${name}"></div>
        <figcaption><h3>${name}</h3><span>Founder SIGAP</span></figcaption></figure>`
    }).join('')}</div>
  </section>`
}
// Observe each card separately so the second row can wait for the next scroll.
let cardObserver
function revealCards(){
  cardObserver?.disconnect()
  if(!window.IntersectionObserver||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const cards=app.querySelectorAll('#founder figure, #program .program, .tracks .track')
  if(!cards.length)return
  cardObserver=new IntersectionObserver((entries,observer)=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting)continue
      target.classList.replace('awaiting','arrived')
      observer.unobserve(target)
    }
  },{rootMargin:'0px 0px -24px'})
  for(const card of cards){
    card.classList.add('awaiting')
    cardObserver.observe(card)
  }
}
function education(){
  const visible=modules.filter(m=>!m.hidden&&m.id.startsWith('base-'))
  const videos=visible.filter(m=>m.type==='Video')
  const pdfs=visible.filter(m=>m.url?.startsWith('https://drive.google.com/'))
  return `<section class="learn-band" id="edukasi"><div class="wrap">
    <div class="lesson-intro"><div><div class="eyebrow">Ruang belajar</div><h2>Bagaimana kalau ini terjadi di kelasku?</h2></div>${sigi('baca')}</div>
    ${videos.length?`<div class="spread learn-heading"><h3>Video edukasi</h3><small>Terbuka di YouTube ${icon('ExternalLink',15)}</small></div>
      <div class="thirds video-shelf">${videos.map(videoCard).join('')}</div>`:''}
    ${pdfs.length?`<h3 class="learn-heading">E-modul</h3><div class="thirds">${pdfs.map(m=>moduleCard(m,modules.indexOf(m),true)).join('')}</div>`:''}
  </div></section>`
}
function videoCard(m){
  const id=m.url.split('v=')[1]
  return `<a href="${esc(m.url)}" target="_blank" rel="noopener noreferrer" class="video-card" aria-label="${esc(m.title)} · Tonton di YouTube">
    <div class="video-cover"><img loading="lazy" decoding="async" referrerpolicy="no-referrer" width="320" height="180" src="assets/youtube-${esc(id)}.jpeg" alt=""><span>${icon('CirclePlay',26)}</span></div>
    <div class="video-info"><small>${esc(m.channel)}</small><h3>${esc(m.title)}</h3>
    <span class="inline">Tonton di YouTube ${icon('ExternalLink',16)}</span></div>
  </a>`
}
function home(inert=false){
  return `<div class="public" ${inert?'inert':''}>
    <header class="site-header wrap">${logo}
      <nav id="navigation" aria-label="Navigasi utama">
        <a href="#tentang">Tentang Kami</a>
        <div class="drop"><button data-action="programs" aria-expanded="false">Fitur ${icon('ChevronDown',18)}</button>
        <div class="dropdown" hidden>${programs.map(([name],i)=>btn('program',name,programs[i][4],'nav-option',i)).join('')}${link('program','Semua fitur','LayoutDashboard','nav-option')}</div></div>
        <a href="#edukasi">Edukasi</a><a href="#paket">Paket</a><a href="#mitra">Mitra</a>${btn('help','Bantuan','','nav-help')}
      </nav>
      <div class="row">${link(state.user?state.role:'masuk',state.user?'Dasbor':'Masuk','UserRound','button enter')}${btn('menu','Buka menu','Menu','icon-only mobile')}</div>
    </header>
    <main id="utama">
      <section class="hero wrap">
        <div class="intro">
          <div class="eyebrow">Bersama ciptakan sekolah aman</div>
          <h1>Ruang Aman,<br><span>Suara Berarti.</span></h1>
          <p>Setiap cerita layak didengar.<br>Kenali, cegah, dan hadapi perundungan bersama SIGAP.</p>
          <div class="row">${link('sigi','SIGI Chat','MessageCircleMore')}${btn('support','Cari Bantuan','HandHeart','button outline')}</div>
          ${exploreEntry()}
        </div>${greeting}
      </section>
      <section id="program" class="wrap programs">
        <div class="eyebrow">Fitur utama</div>
        <h2>Bersamamu di setiap langkah.</h2>
        <div class="thirds">${programs.map(([name,desc],i)=>`<article class="program tone-${i}">
          <div class="art art-${i}" aria-hidden="true"></div><h3>${name}</h3><p>${desc}</p>
          <button type="button" data-action="program" data-value="${i}" aria-label="Pelajari lebih lanjut tentang ${name}">Pelajari lebih lanjut</button>
        </article>`).join('')}</div>
      </section>
      <section id="tentang" class="wrap space split">
        <div class="buddy">${sigi('peluk')}<span class="hello-label">Hai, aku Sigi!</span></div>
        <div><div class="eyebrow">Tentang SIGAP</div><h2>Kamu bisa mulai dari satu cerita.</h2>
          <p>SIGAP membantu siswa SMP mengenali perundungan, mencari dukungan, dan memahami langkah yang bisa diambil bersama Guru BK dan orang tua.</p>
          <p>Belum tahu harus mulai dari mana? Pilih jawaban atau tulis pesan untuk berbicara dengan Sigi, teman virtual SIGAP.</p>
          <div class="row">${link('sigi','Buka SIGI Chat','MessageCircleMore')}${link('founder','Kenali Founder SIGAP','UsersRound','inline meet-link')}</div></div>
      </section>
      ${founders()}${education()}
      ${plans()}${partners()}
      <section class="wrap space split faq" id="faq"><div><div class="eyebrow">Tanya jawab</div><h2>Ada yang ingin kamu tanyakan?</h2>
        <p>Cari tahu cara menggunakan SIGAP dan siapa yang bisa membantumu.</p>${btn('help','Bantuan segera','LifeBuoy','button outline')}</div><div>${accordion(faq)}</div>
      </section>
      <section class="wrap final-cta"><h2>Siap mendengarkan suara siswa?</h2><p>Hubungkan siswa, keluarga, dan Guru BK lewat SIGAP untuk sekolahmu.</p>${btn('apply','Daftarkan sekolah','School')}</section>
    </main>
    <footer class="wrap">${logo}<p>Ruang aman untuk siswa, guru, dan keluarga.</p>${btn('privacy','Privasi','LockKeyhole','inline')}</footer>
    <a class="floating-sigi" href="#sigi">${chatAvatar} SIGI Chat</a>
  </div>`
}
actions.programs=()=>{const list=qs('.dropdown');list.hidden=!list.hidden;qs('.drop button').setAttribute('aria-expanded',String(!list.hidden))}
actions.program=i=>{
  const [title,,dest,label,,desc]=programs[i]
  const alternate=[['belajar','Ruang belajar'],['riwayat','Status laporan'],['sigi','SIGI Chat']][i]
  dialog(title,`<div class="art art-${i}"></div><p>${desc}</p><div class="row">${link(dest,label)}${link(...alternate,'','button soft')}</div>`)
}
actions.support=()=>dialog('Bantuan apa yang kamu butuhkan?',`<p>Jika ada bahaya sekarang, cari guru atau orang dewasa tepercaya di dekatmu.</p>
  <div class="stack">${btn('help','Aku butuh bantuan segera','Phone','button urgent')}
  ${link('sigi','Aku ingin cerita dengan Sigi','MessageCircleMore','choice')}
  ${link('lapor','Berani Lapor','Megaphone','choice')}
  ${btn('talk','Cara bicara dengan Guru BK','UsersRound','choice')}</div>
  <p class="meta">Sigi tidak dapat memanggil petugas. Laporan dibaca melalui dasbor Guru BK.</p>`)
function login(register=false){
  const pending=programs.find(p=>p[2]===state.destination)
  return `<div class="public login"><header class="site-header wrap">${logo}${link('beranda','Kembali ke beranda','','inline')}</header>
    <main id="utama" class="wrap split"><div><div class="eyebrow">Selamat datang di SIGAP</div>
      <h1>${register?'Buat akunmu.':'Senang kamu di sini.'}</h1><p>${pending?'Masuk untuk melanjutkan ke '+pending[0]+'.':'Satu akun untuk belajar, bercerita, dan menemukan dukungan.'}</p>${sigi(register?'peluk':'semangat')}</div>
    <form class="panel stack" data-form="${register?'register':'login'}">
      <div class="tabs">${link('masuk','Masuk','',register?'':'selected')}${link('daftar','Daftar','',register?'selected':'')}</div>
      <label>Nama pengguna<input name="name" autocomplete="username" placeholder="Ketik namamu" minlength="2" maxlength="48" required></label>
      ${register?'<small>Pilih nama panggilan yang unik. Hindari nama lengkap.</small>':''}
      <label>Kata sandi<input type="password" name="password" autocomplete="${register?'new':'current'}-password" placeholder="Minimal 10 karakter" minlength="10" maxlength="128" required></label>
      ${register?`<label>Peran<select name="role"><option value="siswa">Siswa</option><option value="keluarga">Orang Tua</option><option value="bk">Guru BK</option></select></label>
      <label><span id="codeLabel">Kode sekolah (opsional)</span><input autocomplete="off" name="code" maxlength="32"></label>
      <small id="joinInfo">Bisa diisi nanti di Profil. Guru BK perlu undangan dari pengelola.</small>`:''}
      <button class="button">${register?'Daftar dan masuk':'Masuk ke dasbor'} ${icon('MoveRight')}</button>
      ${register?btn('apply','Daftarkan sekolahmu','School','inline'):link('daftar','Belum punya akun? Daftar sekarang','','inline')}
      ${exploreEntry()}
      ${btn('help','Butuh bantuan segera?','Phone','inline')}
    </form></main></div>`
}
// Usulan harga dari Panduan SIGAP; belum ada checkout/payment gateway aktif.
const sigapPrices={
  school:[['Hingga 150 siswa',4500000],['151–300 siswa',7500000],['301–600 siswa',12000000]],
  individual:[['Mental Mapping (1 kali)',35000],['SIGI Chat Premium / bulan',20000],['Seminar orang tua / tiket',25000],['Pendampingan psikolog / sesi',200000],['Paket individu / semester',149000]]
}
const rupiah=n=>'Rp'+n.toLocaleString('id-ID')
function plans(){
  const benefits=items=>'<ul>'+items.map(t=>'<li>'+icon('CircleCheck',19)+esc(t)+'</li>').join('')+'</ul>'
  return `<section id="paket" class="wrap space pricing"><div class="eyebrow">Pilihan akses SIGAP</div><h2>Pilih jalur sekolah atau individu.</h2>
  <p>Harga berikut masih usulan untuk uji coba; pembayaran belum tersedia secara otomatis di website.</p>
  <div class="halves">
  <article class="panel stack"><span class="pill">${icon('School')} Paket sekolah · per semester</span><h3>Untuk sekolah mitra</h3>
    ${sigapPrices.school.map(([n,p])=>'<div class="spread"><b>'+esc(n)+'</b><strong>'+rupiah(p)+'</strong></div>').join('')}
    ${benefits(['Mental Mapping 1 kali per siswa','SIGI Chat','Seminar orang tua 1 kali','Dashboard dan pendampingan Guru BK','Sesi psikolog berbayar terpisah'])}
    ${btn('apply','Ajukan langganan sekolah','School','','premium')}</article>
  <article class="panel stack premium"><span class="pill">${icon('Heart')} Layanan individu</span><h3>Untuk siswa dan orang tua di luar sekolah mitra</h3>
    ${sigapPrices.individual.map(([n,p])=>'<div class="spread"><span>'+esc(n)+'</span><strong>'+rupiah(p)+'</strong></div>').join('')}
    ${benefits(['Paket individu: mapping 1x, chat 6 bulan, seminar 1x','Akses laporan untuk orang tua hanya dengan persetujuan anak dan verifikasi','Berani Lapor dan Bantuan segera tetap gratis'])}
    ${link('daftar','Daftar akun individu','UserRound','button soft')}
    <small>Hubungan akun orang tua tersedia setelah persetujuan dan verifikasi. Pembayaran QRIS hanya dapat digunakan jika integrasi merchant diaktifkan; produk lain menunggu kesiapan layanan.</small>
  </article></div></section>`
}
function partners(){
  return `<section id="mitra" class="learn-band"><div class="wrap stack">
    <div class="spread"><div><div class="eyebrow">Sekolah mitra</div><h2>Bersama SIGAP</h2></div>${btn('apply','Bergabung sebagai mitra','School')}</div>
    ${state.partners.length?`<div class="thirds">${state.partners.map(s=>`<article class="panel identity">${icon('School',30)}<div><b>${esc(s.name)}</b><small>${esc(s.city)} · Premium</small></div></article>`).join('')}</div>`:notice('Belum ada sekolah berlangganan yang memilih untuk tampil di sini.','School')}
  </div></section>`
}
actions.apply=plan=>dialog('Pendaftaran sekolah',`<form class="stack" data-form="apply">
  <label>Nama sekolah<input name="name" required maxlength="100"></label>
  <label>Area sekolah (Jabodetabek)<select name="city" required><option value="">Pilih wilayah</option>${['Jakarta Selatan','Jakarta Timur','Jakarta Barat','Jakarta Utara','Jakarta Pusat','Kabupaten Kepulauan Seribu','Kota Tangerang Selatan','Kota Tangerang','Kabupaten Tangerang','Kota Depok','Kota Bogor','Kabupaten Bogor','Kota Bekasi','Kabupaten Bekasi'].map(v=>'<option>'+esc(v)+'</option>').join('')}</select></label>
   <label>NPSN sekolah<input name="npsn" minlength="8" maxlength="8" pattern="[A-Za-z0-9]{8}" placeholder="Nomor identitas sekolah" required></label>
   <small>Periksa NPSN dan nama sekolah melalui referensi resmi Kemendikdasmen. SIGAP belum terhubung otomatis ke Dapodik; data pengajuan harus diverifikasi administrator. Kode sekolah SIGAP berbeda dari NPSN dan kode registrasi Dapodik.</small>
   <a class="inline" href="https://referensi.data.kemendikdasmen.go.id/satpen/cari" rel="noopener noreferrer" target="_blank">Cari sekolah resmi berdasarkan NPSN atau wilayah</a>
  <label>Penanggung jawab<input name="contact" required maxlength="80"></label>
  <label>Email resmi sekolah<input type="email" name="email" required maxlength="160"></label>
  <label>Paket<select name="plan"><option value="free">Gratis</option><option value="premium" ${plan==='free'?'':'selected'}>Premium · Berbayar</option></select></label>
  <label class="choice"><input type="checkbox" name="listed">Izinkan nama sekolah dan kota tampil di daftar mitra saat Premium aktif.</label>
  <small>${preview?'Gunakan data rekaan. Pengajuan hanya terlihat di mode coba Administrator.':'Pengajuan diperiksa oleh pengelola SIGAP. Tidak ada penagihan otomatis.'}</small>
  <button class="button">${preview?'Simpan pengajuan uji':'Kirim pengajuan'}</button></form>`)
forms.apply=async data=>{
  await api('apply',{...Object.fromEntries(data),listed:data.has('listed')})
  if(preview){
    await refresh()
    return dialog('Pengajuan uji tersimpan',`<p>Buka menu Sekolah di dasbor coba Administrator untuk meninjau pengajuanmu. Tidak ada pesan yang dikirim atau biaya yang dikenakan.</p>${btn('tryRole','Buka dasbor Administrator','UsersRound','button','admin')}`)
  }
  dialog('Pengajuan diterima',`<p>Pengelola SIGAP akan memeriksa informasi sekolah sebelum mengaktifkan akses. Undangan Guru BK diberikan melalui kontak sekolah yang terverifikasi.</p>${btn('close','Mengerti')}`)
}
actions.upgrade=()=>dialog('Ajukan Premium',`<p>Pengelola akan meninjau permintaan untuk ${esc(state.user.schoolName)} dan menghubungi penanggung jawab sekolah. Tidak ada penagihan otomatis.</p>${btn('requestPremium','Kirim permintaan','Crown')}`)
actions.requestPremium=async()=>{
  await api('upgrade',{})
  dialog('Permintaan tercatat',`<p>Paket sekolah tetap Gratis sampai pengelola mengonfirmasi langganan.</p>${btn('close','Mengerti')}`)
}
