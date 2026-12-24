// Run from the repository root with node --test. No third-party packages.
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const base=path.resolve(__dirname,'..')
const root=fs.existsSync(path.join(base,'index.html'))?base:path.join(base,'dist')
const index=fs.readFileSync(path.join(root,'index.html'),'utf8')
const scripts=[...index.matchAll(/<script defer src="\.\/([^"]+)"/g)].map(m=>m[1])
function simulate(){
  const node=()=>({classList:{add(){},remove(){}},toggleAttribute(){},showModal(){this.open=true},close(){this.open=false}})
  const nodes={app:node(),modal:node()}
  const document={getElementById:id=>nodes[id]||node(),querySelector:()=>node(),addEventListener(){}}
  const location={hash:''}
  const ctx=vm.createContext({
    document,location,window:{scrollTo(){},addEventListener(){}},
    history:{pushState:(_,__,hash)=>location.hash=hash},
    clearTimeout(){},setTimeout(){},URLSearchParams
  })
  const run=code=>vm.runInContext(code,ctx)
  for(const file of scripts)vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx,{filename:file})
  return run
}
test('Every role and every route renders and links to known actions',()=>{
  const run=simulate()
  assert.match(run('app.innerHTML'),/Suara Berarti/)
  for(const route of run('[...Object.keys(pages),"masuk","beranda"]')){
    run('go("'+route+'")')
    const html=run('app.innerHTML')
    assert.match(html,/<main /)
    for(const [,key] of html.matchAll(/data-action="([^"]+)"/g))assert.equal(run('typeof actions["'+key+'"]'),'function',key)
    for(const [,key] of html.matchAll(/data-form="([^"]+)"/g))assert.equal(run('typeof forms["'+key+'"]'),'function',key)
    for(const [,key] of html.matchAll(/href="#([^"]+)"/g))assert.ok(run('[...Object.keys(pages),...publicRoutes,"masuk"].includes("'+key+'")'),key)
  }
})
test('Every quick reply resolves, each student path asks about safety, and chat alone creates no report',()=>{
  const run=simulate()
  assert.ok(run('Object.values(flows).every(([,buttons])=>buttons.every(([,dest])=>flows[dest]||pages[dest]||actions[dest]||dest==="safe"))'))
  for(const key of ['self','witness','story','reflect']){
    run('go("sigi"); reply("'+key+'","Mulai")')
    assert.equal(run('flows[state.step][1]===safeOptions'),true)
    run('actions.answer(2)')
    assert.equal(run('state.step'),'danger')
    run('actions.answer(2)')
    assert.equal(run('state.step'),key+'Next')
  }
  assert.equal(run('state.reports.length'),4)
  for(const msg of ['Aku tidak aman','Tolong','Aku diancam','Aku sedang dipukul','aku nggak merasa aman']){
    assert.equal(run('interpret("'+msg+'")'),'danger')
  }
  run('reply("story","<img src=x>")')
  assert.ok(!run('chatBody().includes("<img src=x>")'))
  run('go("keluarga"); go("sigi")')
  assert.equal(run('state.step'),'family')
  assert.equal(run('state.chats.length'),1)
})
test('Report requires confirmation, hides name, survives role switch and receives updates',()=>{
  const run=simulate()
  run('go("lapor")')
  const submit=body=>run('forms.report(new URLSearchParams('+JSON.stringify(body)+'))')
  submit({role:'Aku mengalaminya'});submit({type:'Verbal'});submit({story:'  '})
  assert.equal(run('state.draft.index'),2)
  submit({story:'<script>contoh unik</script>'});submit({day:'',place:'Di kelas'})
  submit({safety:'Aku tidak yakin'});submit({visibility:'Sembunyikan nama di dasbor BK'})
  submit({})
  assert.equal(run('state.reports.length'),4)
  submit({agree:'on'})
  assert.equal(run('ownReports()[0].id'),'SL-0428')
  assert.doesNotMatch(run('historyView()'),/<script>/)
  run('go("bk"); actions.case("SL-0428")')
  assert.match(run('caseDetail()'),/Tanpa nama/)
  assert.match(run('caseDetail()'),/Cek keamanan siswa/)
  run('forms.review(new URLSearchParams({note:"Pesan tinjauan",status:"Ditinjau",date:"2027-01-10",time:"09:30",referral:"on"}))')
  for(const role of ['admin','keluarga']){
    run('go("'+role+'")')
    for(const route of run('menus[state.role].map(row=>row[0])')){
      run('go("'+route+'")')
      assert.doesNotMatch(run('app.innerHTML'),/contoh unik|Pesan tinjauan/)
    }
  }
  run('go("siswa"); go("riwayat")')
  assert.match(run('app.innerHTML'),/Pesan tinjauan/)
  assert.match(run('followUp()'),/rujukan ke psikolog/)
  assert.match(run('followUp()'),/09:30/)
})
test('Optional reflection shares only a summary after an explicit choice',()=>{
  const run=simulate()
  run('go("kuesioner"); actions.quizStart(); actions.quizPick(1); actions.quizNext(); for(let i=0;i<3;i++)actions.quizSkip()')
  assert.equal(run('state.checks.length'),0)
  run('actions.quizShare("Contoh ringkasan"); actions.quizShare("Ulang"); go("bk")')
  assert.equal(run('state.checks.length'),1)
  assert.equal(run('state.quiz'),null)
  assert.match(run('sharedResults()'),/Contoh ringkasan/)
  assert.ok(!run('"answers" in state.checks[0]'))
})
test('Only fictional student aliases can be registered',()=>{
  const run=simulate()
  run('forms.register(new URLSearchParams({nickname:"<img>"}))')
  assert.equal(run('roles.siswa[1]'),'Adit')
  run('forms.register(new URLSearchParams({nickname:"Tara"}))')
  assert.equal(run('roles.siswa[1]'),'Tara')
  assert.match(run('app.innerHTML'),/Halo, Tara/)
})
test('Family and counselor can simulate appointment request and confirmation',()=>{
  const run=simulate()
  run('go("keluarga");go("konsultasi");forms.consult(new URLSearchParams({topic:"Keamanan digital",date:"2027-01-12",time:"11:00"}))')
  assert.match(run('consultList()'),/Menunggu konfirmasi/)
  run('go("bk");go("jadwal");actions.confirmConsult(0);go("keluarga");go("konsultasi")')
  assert.match(run('app.innerHTML'),/Dikonfirmasi/)
  run('actions.cancelConsult(0)')
  assert.equal(run('state.appointments.length'),0)
})
test('Admin can hide a lesson and role changes clear private drafts',()=>{
  const run=simulate()
  run('go("lapor");state.notes.push("pribadi");go("admin");go("konten");actions.toggle("konten-0");go("siswa");go("belajar")')
  assert.equal(run('state.draft'),null)
  assert.equal(run('state.notes.length'),0)
  assert.doesNotMatch(run('app.innerHTML'),/Bercanda atau merundung/)
})
test('All bundled resources exist',()=>{
  for(const [,file] of index.matchAll(/(?:href|src)="\.\/(.*?)"/g))assert.ok(fs.existsSync(path.join(root,file)),file)
  for(const file of ['sigi.webp','sekolah.webp','inter.woff2','poppins.woff2'])assert.ok(fs.statSync(path.join(root,'assets',file)).size>1000)
})
