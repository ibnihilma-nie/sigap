'use strict'
const pages={
  siswa:studentHome,belajar:learning,kuesioner:questionnaire,sigi:chatView,lapor:newReport,
  riwayat:historyView,pendampingan:followUp,profil:profile,
  bk:bkHome,kasus:inbox,hasil:sharedResults,jadwal:schedule,
  keluarga:familyHome,parenting:familyLessons,seminar:seminars,konsultasi:consultation,
  admin:adminHome,sekolah:()=>manage('sekolah'),akun:()=>manage('akun'),
  konten:()=>manage('konten'),pengaturan:profile
}
const publicRoutes=['beranda','program','edukasi','tentang','faq']
let current=''
function setRole(id){
  if(id!==state.role){
    state.role=id;resetChat();state.notes=[];state.quiz=null;state.draft=null
    state.selection=null;state.sort='all';state.learnTab='Semua';state.readAlerts=false
  }
}
function portal(route){
  const [role,name]=roles[state.role]
  const menu=menus[state.role],title=menu.find(([key])=>key===route)[1]
  document.title=title+' · SIGAP'
  return `<div class="portal"><button class="shade" data-action="menu" aria-label="Tutup navigasi"></button>
    <aside class="sidebar">
      <div class="spread">${logo}${btn('menu','Tutup menu','X','icon-only mobile')}</div>
      <div class="identity">${avatar}<div><b>Halo, ${name}!</b><small>${role}</small></div></div>
      <nav aria-label="Menu ${role}">${menu.map(([key,label,sym])=>`<a class="nav-option" href="#${key}" ${route===key?'aria-current="page"':''}>${icon(sym)}${label}</a>`).join('')}</nav>
      <div class="rail-bottom">${btn('help','Bantuan segera','LifeBuoy','choice')}${link('masuk','Ganti peran','UsersRound','nav-option')}</div>
    </aside>
    <div class="workspace">
      <header class="topbar">
        ${btn('menu','Buka menu','Menu','icon-only mobile')}
        ${route===state.role?`<div class="greeting"><h2>Halo, ${name}! 👋</h2><small>Selamat datang di SIGAP.</small></div>`:btn('search','Cari materi, bantuan, atau informasi…','Search','search-box')}
        <div class="row"><button data-action="privacy" class="pill demo">Mode demo</button>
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
  if(!Object.hasOwn(pages,route)&&!publicRoutes.includes(route)&&route!=='masuk')route='beranda'
  if(route!=='kasus')state.selection=null
  if(route==='kasus'&&state.selection&&!state.reports.some(r=>r.id===state.selection))state.selection=null
  document.title='SIGAP — Ruang Aman, Suara Berarti'
  if(publicRoutes.includes(route))app.innerHTML=home()
  else if(route==='masuk')app.innerHTML=login()
  else {
    let role=state.role
    if(publicRoutes.includes(was)&&menus.siswa.some(([id])=>id===route))role='siswa'
    if(!menus[role].some(([key])=>key===route))role=Object.keys(menus).find(id=>menus[id].some(([key])=>key===route))
    const disabled=accounts.some(a=>a.name===roles[role][1]&&a.role===role&&!a.active)
    if(role!=='admin'&&(disabled||!schools[0].active)){
      if(location.hash!=='#masuk')history.replaceState(null,'','#masuk')
      route='masuk';app.innerHTML=login();notify('Akses demo nonaktif. Periksa pengaturan Administrator.')
    }else{setRole(role);app.innerHTML=portal(route)}
  }
  current=route
  app.classList.remove('menu-open')
  if(publicRoutes.includes(route)&&route!=='beranda')document.getElementById(route)?.scrollIntoView({behavior:scroll?'smooth':'instant'})
  else if(scroll||was!==current||route==='lapor'||route==='kuesioner')window.scrollTo({top:0,behavior:'instant'})
  if(route==='sigi')focusLatest()
}
function go(route){
  if(location.hash!=='#'+route)history.pushState(null,'','#'+route)
  render(true)
}
actions.account=()=>dialog('Akun simulasi',`<div class="stack">${link(state.role==='admin'?'pengaturan':'profil',roles[state.role][1]+' · '+roles[state.role][0],'UserRound','choice')}${link('masuk','Ganti peran','UsersRound','choice')}${btn('reset','Akhiri sesi','LogOut','choice')}</div>`)
actions.alerts=()=>{
  state.readAlerts=true
  qs('.unread')?.classList.remove('unread')
  const [route,label]={
    siswa:['riwayat','Laporan #'+ownReports()[0].id+' · '+ownReports()[0].status],
    keluarga:['konsultasi',state.appointments.length?'Periksa konsultasi keluarga':'Coba ajukan konsultasi keluarga'],
    bk:['kasus',state.reports.filter(r=>r.status===statuses[0]).length+' laporan baru'],
    admin:['sekolah','Periksa daftar sekolah mitra']
  }[state.role]
  dialog('Notifikasi demo',link(route,label,'Bell','choice'))
}
function searchResults(value){
  const match=t=>t.toLowerCase().includes(value.toLowerCase().trim())
  const nav=menus[state.role].filter(([,label])=>match(label)).map(([key,label,sym])=>link(key,label,sym,'choice'))
  const content=['siswa','bk'].includes(state.role)?modules.map((m,i)=>!m.hidden&&match(m.title+' '+m.type)?btn('read',m.title,m.symbol,'choice',i):''):[]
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
    go(route);return
  }
  if(action)actions[action.dataset.action]?.(action.dataset.value,action)
})
document.addEventListener('change',e=>{
  if(e.target.name==='safety')qs('#urgent').hidden=e.target.value===safety[0]
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!modal.open){
    if(app.classList.contains('menu-open'))actions.menu()
    const dropdown=qs('.dropdown')
    if(dropdown&&!dropdown.hidden)actions.programs()
  }
})
document.addEventListener('submit',e=>{
  e.preventDefault()
  const form=e.target
  forms[form.dataset.form]?.(new FormData(form),form)
})
window.addEventListener('popstate',()=>render(true))
render()
