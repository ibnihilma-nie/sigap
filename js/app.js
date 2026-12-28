'use strict'
const pages={
  siswa:studentHome,belajar:learning,kuesioner:questionnaire,sigi:chatView,lapor:newReport,
  riwayat:historyView,pendampingan:followUp,profil:profile,
  bk:bkHome,kasus:inbox,hasil:sharedResults,jadwal:schedule,
  keluarga:familyHome,parenting:familyLessons,seminar:seminars,konsultasi:consultation,
  admin:adminHome,sekolah:()=>manage('sekolah'),akun:()=>manage('akun'),
  konten:()=>manage('konten'),pengaturan:profile
}
const publicRoutes=['beranda','program','edukasi','tentang','founder','faq','paket','mitra']
let current=''
const allowed=route=>menus[state.role].some(([key])=>key===route)
function portal(route){
  const [role]=roles[state.role],name=esc(state.user.name)
  const menu=menus[state.role],title=menu.find(([key])=>key===route)[1]
  document.title=title+' · SIGAP'
  return `<div class="portal"><button class="shade" data-action="menu" aria-label="Tutup navigasi"></button>
    <aside class="sidebar">
      <div class="spread">${logo}${btn('menu','Tutup menu','X','icon-only mobile')}</div>
      <div class="identity">${avatar}<div><b>Halo, ${name}!</b><small>${role}</small></div></div>
      <nav aria-label="Menu ${role}">${menu.map(([key,label,sym])=>`<a class="nav-option" href="#${key}" ${route===key?'aria-current="page"':''}>${icon(sym)}${label}</a>`).join('')}</nav>
      <div class="rail-bottom">${btn('help','Bantuan segera','LifeBuoy','choice')}${preview?'':btn('explore','Coba Premium','Crown','nav-option')}${btn('reset','Keluar','LogOut','nav-option')}</div>
    </aside>
    <div class="workspace">
      <header class="topbar">
        ${btn('menu','Buka menu','Menu','icon-only mobile')}
        ${route===state.role?`<div class="greeting"><h2>Halo, ${name}! 👋</h2><small>Selamat datang di SIGAP.</small></div>`:btn('search','Cari materi, bantuan, atau informasi…','Search','search-box')}
        <div class="row">${link('paket',premium()?'Premium':'Gratis',premium()?'Crown':'Heart','pill plan-badge')}
          ${route===state.role?btn('search','Cari','Search','icon-only'):''}
          ${btn('alerts','Notifikasi','Bell','icon-only '+(state.readAlerts?'':'unread'))}
          <button class="row switch" data-action="account" aria-label="Menu akun">${avatar}${icon('ChevronDown',16)}</button></div>
      </header>
      <main id="utama" tabindex="-1">${pages[route]()}</main>
    </div></div>`
}
function render(scroll=false){
  if(modal.open)modal.close()
  const was=current
  let route=location.hash.slice(1)||'beranda'
  if(route==='pendiri'){
    route='founder'
    history.replaceState(null,'','#founder')
  }
  const auth=['masuk','daftar']
  if(!Object.hasOwn(pages,route)&&!publicRoutes.includes(route)&&!auth.includes(route))route='beranda'
  if(route!=='kasus'||!state.reports.some(r=>r.id===state.selection))state.selection=null
  if(publicRoutes.includes(route)) {
    state.destination=null
    app.innerHTML=home()
  } else if(route==='kuesioner'&&!state.user) {
    state.destination=null
    document.title='Mental Mapping · SIGAP'
    app.innerHTML=`<div class="public"><header class="site-header wrap">${logo}${link('beranda','Beranda','Home','inline')}</header>
      <main id="utama" class="wrap guest-mapping">${questionnaire()}</main></div>`
  } else if(route==='sigi'&&!state.user) {
    app.innerHTML=home(true)+`<div class="guest-shade" data-action="closeGuest"></div><aside class="guest-chat" aria-label="SIGI Chat">${chatView()}</aside>`
  } else if(!state.user){
    if(!auth.includes(route)){
      state.destination=route
      route='masuk'
    }
    app.innerHTML=login(route==='daftar')
  } else {
    if(!allowed(route)){
      if(!auth.includes(route))notify('Fitur ini tidak tersedia untuk peranmu.')
      route=state.role
      history.replaceState(null,'','#'+route)
    }
    app.innerHTML=portal(route)
  }
  if(preview)app.insertAdjacentHTML('afterbegin',previewBar())
  revealCards()
  if(motionPaused)syncMotion()
  current=route
  app.classList.remove('menu-open')
  if(publicRoutes.includes(route)&&route!=='beranda')document.getElementById(route)?.scrollIntoView({behavior:scroll?'smooth':'instant'})
  else if(scroll||was!==current||route==='lapor'||route==='kuesioner')window.scrollTo({top:0,behavior:'instant'})
  if(route==='sigi'){focusLatest();if(!state.user)qs('.guest-chat .icon-only')?.focus()}
}
function go(route){
  if(location.hash!=='#'+route)history.pushState(null,'','#'+route)
  render(true)
}
actions.account=()=>dialog('Akun saya',`<div class="stack">${link(state.role==='admin'?'pengaturan':'profil',state.user.name+' · '+roles[state.role][0],'UserRound','choice')}${link('paket',premium()?'Premium aktif':'Jelajahi Premium','Crown','choice')}${btn('explore',preview?'Ganti peran':'Coba Premium','Crown','choice')}${btn('reset','Keluar','LogOut','choice')}</div>`)
actions.closeGuest=()=>go('beranda')
async function navigate(route){
  // Reload shared dashboards on entry so other roles' updates appear without a page reload.
  const source=location.hash
  if(state.user&&allowed(route)&&route!=='sigi'){
    try {await refresh()}catch(error){notify(error.message)}
    if(location.hash!==source)return
  }
  go(route)
}
actions.alerts=async()=>{
  await refresh()
  state.readAlerts=true
  qs('.unread')?.classList.remove('unread')
  const report=ownReports()[0]
  const [route,label]={
    siswa:report?['riwayat','Laporan #'+report.id+' · '+report.status]:['belajar','Temukan e-modul di Ruang Belajar'],
    keluarga:['konsultasi',state.appointments.length?'Periksa konsultasi keluarga':'Ajukan konsultasi keluarga'],
    bk:['kasus',state.reports.filter(r=>r.status===statuses[0]).length+' laporan baru'],
    admin:['sekolah','Periksa pendaftaran sekolah mitra']
  }[state.role]
  dialog('Notifikasi',`<div class="stack">${state.role==='siswa'?reminder():''}${link(route,label,'Bell','choice')}</div>`)
}
function searchResults(value){
  const match=t=>t.toLowerCase().includes(value.toLowerCase().trim())
  const nav=menus[state.role].filter(([,label])=>match(label)).map(([key,label,sym])=>link(key,label,sym,'choice'))
  const content=['siswa','bk','keluarga'].includes(state.role)?modules.map((m,i)=>!m.hidden&&match(m.title+' '+m.type)?btn('read',m.title,m.symbol,'choice',i):''):[]
  return [match('Bantuan segera')?btn('help','Bantuan segera','LifeBuoy','choice'):'',...nav,...content].join('')||empty('Belum ada hasil. Coba kata lain.')
}
actions.search=()=>{
  dialog('Cari di SIGAP',`<div class="stack"><input id="search" type="search" aria-label="Kata pencarian" placeholder="Cari menu atau materi…" autocomplete="off"><div class="stack" id="results">${searchResults('')}</div></div>`)
  qs('#search').focus()
  qs('#search').oninput=e=>qs('#results').innerHTML=searchResults(e.target.value)
}
document.addEventListener('click',e=>{
  if(e.target===modal){
    const r=modal.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
  }
  const action=e.target.closest('[data-action]'),a=e.target.closest('a[href^="#"]')
  const dropdown=qs('.dropdown')
  if(dropdown&&!dropdown.hidden&&action?.dataset.action!=='programs')actions.programs()
  if(a&&!e.metaKey&&!e.ctrlKey){
    e.preventDefault()
    const route=a.getAttribute('href').slice(1)
    if(route==='utama'){qs('#utama').tabIndex=-1;qs('#utama').focus();return}
    if(route==='kasus')state.selection=null
    runAction(navigate,[route])
    return
  }
  if(action)runAction(actions[action.dataset.action],[action.dataset.value,action],action)
})
// One listening gesture per draft. The input event alone is enough.
document.addEventListener('input',e=>{
  if(!e.target.matches('.composer input[name="text"]')||motionPaused)return
  const sigi=qs('.chat-sigi')
  if(sigi&&sigi.dataset.motion!=='listening')sigi.dataset.motion='listening'
})
document.addEventListener('change',e=>{
  if(e.target.name==='role'&&qs('#codeLabel')){
    const bk=e.target.value==='bk'
    qs('#codeLabel').textContent=bk?'Kode undangan Guru BK':'Kode sekolah (opsional)'
    e.target.form.elements.code.required=bk
    qs('#joinInfo').textContent=bk?'Undangan satu kali dari pengelola SIGAP setelah sekolah diverifikasi.':'Bisa diisi nanti di Profil.'
  }
  if(e.target.name==='safety')qs('#urgent').hidden=e.target.value===safety[0]
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!modal.open){
    if(current==='sigi'&&!state.user)return actions.closeGuest()
    if(app.classList.contains('menu-open'))actions.menu()
    const dropdown=qs('.dropdown')
    if(dropdown&&!dropdown.hidden)actions.programs()
  }
})
document.addEventListener('submit',e=>{
  e.preventDefault()
  const form=e.target
  runAction(forms[form.dataset.form],[new FormData(form),form],e.submitter)
})
window.addEventListener('popstate',()=>{
  const role=new URLSearchParams(location.search).get('coba')
  if(preview&&Object.hasOwn(roles,role)&&role!==preview.role){
    const target=location.hash.slice(1)
    const available=menus[role].some(([key])=>key===target)||publicRoutes.includes(target)
    return switchPreview(role,available?target:role)
  }
  render(true)
})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
boot()
