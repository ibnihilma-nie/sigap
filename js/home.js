'use strict'
function home(){
  return `<div class="public">
    <header class="site-header wrap">${logo}
      <nav id="navigation" aria-label="Navigasi utama">
        <a href="#beranda" class="current">Beranda</a><a href="#tentang">Tentang Kami</a>
        <div class="drop"><button data-action="programs" aria-expanded="false">Program ${icon('ChevronDown',18)}</button>
        <div class="dropdown" hidden>${programs.map(([name],i)=>btn('program',name,programs[i][4],'nav-option',i)).join('')}${link('program','Semua program','LayoutDashboard','nav-option')}</div></div>
        <a href="#edukasi">Edukasi</a>${btn('help','Bantuan','','nav-help')}
      </nav>
      <div class="row">${link('masuk','Masuk','UserRound','button enter')}${btn('menu','Buka menu','Menu','icon-only mobile')}</div>
    </header>
    <main id="utama">
      <section class="hero wrap">
        <div class="intro">
          <div class="eyebrow">Bersama ciptakan sekolah aman</div>
          <h1>Ruang Aman,<br><span>Suara Berarti.</span></h1>
          <p>Setiap cerita layak didengar.<br>Kenali, cegah, dan hadapi perundungan bersama SIGAP.</p>
          <div class="row">${btn('support','Cari Bantuan','HandHeart')}${link('tentang','Kenali SIGAP','','button outline')}</div>
        </div>${scene}
      </section>
      <section id="program" class="wrap programs">
        <div class="eyebrow">Tiga langkah perubahan</div>
        <h2>Bersamamu di setiap langkah.</h2>
        <div class="thirds">${programs.map(([name,desc],i)=>`<article class="program tone-${i}">
          <div class="art art-${i}" aria-hidden="true"></div><h3>${name}</h3><p>${desc}</p>
          <button type="button" data-action="program" data-value="${i}" aria-label="Pelajari lebih lanjut tentang ${name}">Pelajari lebih lanjut</button>
        </article>`).join('')}</div>
      </section>
      <section id="tentang" class="wrap space split">
        <div class="buddy">${sigi()}<span>Hai, aku Sigi!</span></div>
        <div><div class="eyebrow">Tentang SIGAP</div><h2>Kamu bisa mulai dari satu cerita.</h2>
          <p>SIGAP membantu siswa SMP mengenali perundungan, mencari dukungan, dan memahami langkah yang bisa diambil bersama Guru BK dan orang tua.</p>
          <p>Belum tahu harus mulai dari mana? Pilih jawaban atau tulis pesan untuk mencoba percakapan dengan Sigi, teman virtual SIGAP.</p>
          ${link('sigi','Coba Chatbot Sigi','MessageCircleMore')}</div>
      </section>
      <section class="learn-band" id="edukasi"><div class="wrap">
        <div class="eyebrow">Ruang belajar</div><h2>Bagaimana kalau ini terjadi di kelasku?</h2>
        <div class="thirds">${modules.slice(0,3).map((m,i)=>moduleCard(m,i,true)).join('')}</div>
      </div></section>
      <section class="wrap space split faq" id="faq"><div><div class="eyebrow">Tanya jawab</div><h2>Ada yang ingin kamu tanyakan?</h2>
        <p>Cari tahu cara menggunakan SIGAP dan siapa yang bisa membantumu.</p>${btn('help','Bantuan segera','LifeBuoy','button outline')}</div><div>${accordion(faq)}</div>
      </section>
      <section class="wrap final-cta"><h2>Kenali. Ceritakan. Pulihkan.</h2><p>Coba peran siswa, Guru BK, orang tua, atau pengelola di sekolah simulasi.</p>${link('masuk','Coba SIGAP','UserRound')}</section>
    </main>
    <footer class="wrap">${logo}<p>Prototipe edukasi. Laporan tidak dikirim ke sekolah.</p>${btn('privacy','Privasi demo','LockKeyhole','inline')}</footer>
  </div>`
}
actions.programs=()=>{const list=qs('.dropdown');list.hidden=!list.hidden;qs('.drop button').setAttribute('aria-expanded',String(!list.hidden))}
actions.program=i=>{
  const [title,,dest,label,,desc]=programs[i]
  const alternate=[['kuesioner','Coba kuesioner'],['lapor','Simulasi laporan'],['riwayat','Status laporan']][i]
  dialog(title,`<div class="art art-${i}"></div><p>${desc}</p><div class="row">${link(dest,label)}${link(...alternate,'','button soft')}</div>`)
}
actions.support=()=>dialog('Bantuan apa yang kamu butuhkan?',`<p>Jika ada bahaya sekarang, cari guru atau orang dewasa tepercaya di dekatmu.</p>
  <div class="stack">${btn('help','Aku butuh bantuan segera','Phone','button urgent')}
  ${link('sigi','Aku ingin cerita dengan Sigi','MessageCircleMore','choice')}
  ${link('lapor','Coba laporkan kejadian','Megaphone','choice')}
  ${btn('talk','Cara bicara dengan Guru BK','UsersRound','choice')}</div>
  <p class="meta">Sigi dan laporan di sini adalah simulasi. Tidak ada petugas yang menerima pesan.</p>`)
function login(){
  return `<div class="public login"><header class="site-header wrap">${logo}${link('beranda','Kembali ke beranda','','inline')}</header>
    <main id="utama" class="wrap split"><div><div class="eyebrow">Selamat datang di SIGAP</div>
      <h1>Masuk sebagai siapa?</h1><p>Pilih akun contoh untuk menjelajahi SIGAP. Kamu bisa berganti peran di tab yang sama.</p>${sigi()}</div>
    <section class="panel stack">${Object.entries(roles).map(([id,[role,,sym,desc]])=>`<button class="role choice" data-action="login" data-value="${id}"><span class="tile">${icon(sym,26)}</span><span><b>${role}</b><small>${desc}</small></span></button>`).join('')}
      ${notice('Mode demo tanpa kata sandi. Gunakan data rekaan saja.','LockKeyhole')}
      ${btn('register','Buat profil siswa demo','UserRoundPen','inline')}</section>
    </main></div>`
}
actions.login=id=>{
  const [,person,sym]=roles[id]
  const account=accounts.find(a=>a.role===id&&a.name===person)
  if(account?.active===false||(!schools[0].active&&id!=='admin')) return dialog('Akses demo dinonaktifkan',`<p>Aktifkan kembali sekolah atau akun melalui Administrator, atau muat ulang untuk mereset demo.</p>${btn('close','Kembali')}`)
  dialog('Masuk sebagai '+roles[id][0],`<div class="identity"><span class="tile">${icon(sym,28)}</span><div><b>${person}</b><small>${id==='admin'?'Pengelola SIGAP':esc(schools[0].name)}</small></div></div><p>Ini akun simulasi. Saat berganti peran, percakapan dan draf pribadi dihapus. Laporan latihan tetap ada hingga tab dimuat ulang.</p>${btn('enter','Masuk ke dasbor','UserRound','button wide',id)}`)
}
actions.enter=id=>{setRole(id); go(id)}


const nicknames=['Adit','Aulia','Raka','Dina','Satria','Tara']
actions.register=()=>{
  if(state.reports.some(r=>!r.demo)||state.checks.length||state.notes.length||state.quiz||state.draft||state.chats.length)
    return dialog('Sesi sedang berjalan',`<p>Profil siswa sudah dipakai. Akhiri sesi untuk membuat profil baru. Semua data latihan di tab ini akan dihapus saat sesi diakhiri.</p><div class="row">${btn('close','Kembali','','button soft')}${btn('reset','Akhiri sesi')}</div>`)
  if(!accounts[1].active||!schools[0].active)return notify('Akses siswa demo sedang nonaktif.')
  dialog('Buat profil siswa demo',`<form class="stack" data-form="register"><p>Pilih nama rekaan untuk akun siswa di ${esc(schools[0].name)}. Profil berlaku selama sesi di tab ini.</p><label>Nama panggilan<select name="nickname">${options(nicknames,roles.siswa[1])}</select></label><button class="button">Buat dan masuk</button></form>`)
}
forms.register=data=>{
  const name=data.get('nickname')
  if(!nicknames.includes(name))return
  accounts[1].name=roles.siswa[1]=name
  ownReports().forEach(r=>r.name=name)
  actions.enter('siswa')
}

