'use strict'
// Conversation nodes are local. Only an explicit review in the report wizard creates a case.
const safeOptions=[['Ya, aku aman','safe','CircleCheck'],['Tidak, aku terancam','danger','TriangleAlert'],['Aku tidak yakin','danger','CircleHelp']]
const careOptions=[['Cara bicara dengan guru','talk','MessagesSquare'],['Berani Lapor','lapor','Megaphone'],['Aku ingin lanjut cerita','story','Heart'],['Kembali ke pilihan awal','start','RotateCcw']]
const flows={
  start:['Hai! Aku Sigi, pendamping informasi SIGAP, bukan konselor profesional. 💜\nApa yang bisa kubantu hari ini?',[
    ['Aku mengalami perundungan','self','UsersRound'],['Aku melihat perundungan','witness','Eye'],
    ['Aku mungkin pernah merundung','reflect','UserRound'],['Aku ingin tahu tentang bullying','learn','BookOpen'],
    ['Aku ingin bercerita','story','Heart']]],
  self:['Terima kasih sudah berani cerita. Kamu tidak pantas diperlakukan seperti itu. Apakah kamu aman sekarang?',safeOptions],
  witness:['Terima kasih sudah peduli. Apakah kamu dan temanmu berada di tempat yang aman sekarang?',safeOptions],
  reflect:['Mau melihat kembali tindakanmu adalah langkah awal yang baik. Hentikan dulu tindakan yang bisa menyakiti temanmu. Apakah semua orang aman sekarang?',safeOptions],
  story:['Kamu boleh cerita sedikit saja. Hindari nama dan alamat asli. Sebelum lanjut, apakah kamu aman sekarang?',safeOptions],
  danger:['Utamakan keselamatanmu. Jika bisa, segera pindah ke tempat aman dan temui guru atau orang dewasa tepercaya. Jangan menghadapi siapa pun sendirian. Sigi tidak bisa memanggil bantuan. Jangan tunggu balasan di sini.',[
    ['Lihat bantuan segera','help','Phone'],['Cara meminta bantuan','talk','HandHelping'],['Sekarang aku sudah aman','safe','ShieldCheck']]],
  selfNext:['Kamu bisa memilih hal yang paling mengganggumu. Tidak perlu menceritakan detail yang membuatmu tidak nyaman.',[
    ['Ejekan atau julukan','verbal','MessageCircle'],['Pukulan atau dorongan','physical','Shield'],['Dikucilkan','social','UsersRound'],['Pesan atau unggahan','digital','MonitorCheck'],['Aku belum siap cerita','pause','Heart']]],
  witnessNext:['Jangan ikut menertawakan atau meneruskan pesan. Kalau situasinya aman, dekati temanmu secara pribadi. Kamu ingin mencoba langkah yang mana?',[
    ['Cara menyapa teman','friend','MessageCircle'],['Ajak bicara Guru BK','talk','HandHeart'],['Berani Lapor sebagai saksi','lapor','Megaphone']]],
  reflectNext:['Berhentilah menyebarkan ejekan dan beri temanmu ruang. Bicarakan dengan guru cara memperbaiki dampaknya. Temanmu boleh memilih untuk tidak bertemu atau memaafkanmu.',[
    ['Bagaimana meminta maaf?','sorry','Heart'],['Bicara dengan Guru BK','talk','MessageCircle'],['Belajar lebih lanjut','belajar','BookOpen']]],
  storyNext:['Aku siap mendengarkan. Coba tulis satu kalimat tentang hal yang paling kamu pikirkan. Aku bisa salah memahami maksudmu.',[['Aku ingin dibantu memilih langkah','support','HandHeart'],['Cukup dulu','pause','Heart']]],
  friend:['Coba katakan, “Aku lihat kejadian tadi. Kamu mau ditemani? Kalau kamu ingin bicara dengan guru, aku bisa ikut.” Dengarkan pilihannya dan jaga ceritanya.',careOptions],
  sorry:['Jika temanmu bersedia mendengar, sebutkan tindakanmu dan apa yang akan kamu ubah. Misalnya, “Aku minta maaf sudah mengejekmu. Aku akan berhenti memakai julukan itu.” Jangan menuntut jawaban.',[['Minta bantuan guru','talk','HandHeart'],['Kembali ke awal','start','RotateCcw']]],
  verbal:['Panggilan yang menyakitkan bisa membuat sekolah terasa berat. Jika aman, kamu boleh bilang, “Aku tidak suka dipanggil begitu.” Kamu juga boleh langsung meminta guru menemanimu.',careOptions],
  physical:['Jika kamu terluka, segera beri tahu orang dewasa dan minta bantuan medis. Mintalah guru menemanimu di tempat yang terasa aman.',careOptions],
  social:['Sengaja dikucilkan bisa terasa menyakitkan. Adakah satu teman atau guru yang bisa menemanimu saat istirahat? Kamu bisa mulai dari orang itu.',careOptions],
  digital:['Jangan teruskan unggahannya. Kamu bisa membisukan, memblokir, atau melaporkan akun lewat aplikasi. Minta bantuan orang dewasa sebelum mengumpulkan bukti apa pun.',careOptions],
  pause:['Boleh berhenti kapan saja. Kalau kamu siap, pilih orang yang kamu percaya untuk mendengarkanmu.',[['Kembali ke awal','start','RotateCcw'],['Lihat pendampingan','pendampingan','HandHeart']]],
  learn:['Perundungan bisa berupa ejekan, pukulan, pengucilan, atau tindakan di internet. Biasanya terjadi berulang dan orang yang disakiti kesulitan membela diri. Kamu boleh meminta bantuan sejak kejadian pertama.',[['Baca materi','belajar','BookOpen'],['Aku melihat kejadian','witness','Eye'],['Aku mengalaminya','self','Heart']]],
  support:['Terima kasih sudah cerita. Apa yang paling kamu butuhkan sekarang?',careOptions],
  clarify:['Aku tidak yakin memahami ceritamu. Boleh pilih situasi yang paling sesuai? Aku tidak bisa menilai tingkat bahaya atau memberi diagnosis. Jika ada ancaman saat ini, segera cari orang dewasa tepercaya.',safeOptions],
  family:['Halo, saya Sigi. Saya membantu orang tua mencari informasi dan langkah dukungan, bukan menilai atau mendiagnosis anak. Apa yang ingin Anda bahas?',[
    ['Anak saya bercerita','familyCare','HandHeart'],['Anak saya menyakiti teman','familyAct','UsersRound'],['Saya ingin berkonsultasi','konsultasi','MessagesSquare'],['Ada ancaman sekarang','danger','TriangleAlert']]],
  familyCare:['Dengarkan dengan tenang, terima kasih atas ceritanya, lalu tanyakan apa yang membuatnya merasa aman. Libatkan anak saat membahas langkah bersama pihak sekolah.',[['Panduan orang tua','parenting','BookHeart'],['Ajukan konsultasi','konsultasi','MessagesSquare'],['Kembali','family','RotateCcw']]],
  familyAct:['Bantu anak menghentikan tindakannya dan memahami dampaknya. Ajak guru merencanakan perubahan yang bisa dipantau, tanpa memaksakan pertemuan.',[['Panduan orang tua','parenting','BookHeart'],['Ajukan konsultasi','konsultasi','MessagesSquare'],['Kembali','family','RotateCcw']]]
}
const startNode=()=>state.role==='keluarga'?'family':'start'
// Rule-based routing; uncertain text asks a question rather than inventing facts.
function interpret(message){
  const t=message.toLowerCase().trim().replace(/\s+/g,' ')
  const urgent=/(sedang (dipukul|diancam|diserang)|dikejar sekarang|ada senjata|ingin (bunuh diri|mati)|mau (bunuh diri|mati)|melukai diri|menyakiti diri|tidak aman sekarang|gak aman sekarang|nggak aman sekarang|darurat|tolong sekarang|^tolong[!. ]*$|(?:aku|saya|anak saya) (?:diancam|terancam|(?:tidak|nggak|gak|ga|belum) (?:merasa )?aman))/.test(t)
  if(urgent)return 'danger'
  if(state.role==='keluarga'){
    if(/(anak|putra|putri).*(mengejek|menyakiti|memukul|merundung|membully)|(anak saya pelaku)/.test(t))return 'familyAct'
    if(/aman\?|bahaya\?|terancam\?/.test(t))return 'clarify'
    if(/anak|putra|putri|bully|perundungan/.test(t))return 'familyCare'
    return 'clarify'
  }
  if(flows[state.step][1]===safeOptions||state.step==='danger'){
    if(/^(tidak|enggak|gak|ga|nggak|belum|ragu)|kurang yakin|tidak yakin/.test(t))return 'danger'
    if(/^(ya|iya|aman|aku aman|saya aman|sudah aman|aku sudah aman)\b/.test(t))return 'safe'
    return 'clarify'
  }
  if(/aku (pernah |ikut )?(mengejek|merundung|memukul|membully)|aku menyakiti teman/.test(t))return 'reflect'
  if(/melihat|saksi|temanku di|aku lihat|ngeliat|temenku di|temanku jadi korban/.test(t))return 'witness'
  if(/apa itu|apa artinya|pengertian|definisi/.test(t))return 'learn'
  if(/aku (di|sering di)?(ejek|pukul|bully|rundung|kucil)|saya (di|sering di)?(ejek|pukul|bully|rundung|kucil)/.test(t))return 'self'
  if(!state.safe)return classify(t)
  if(/ejek|julukan|hina/.test(t))return 'verbal'
  if(/pukul|tendang|dorong/.test(t))return 'physical'
  if(/kucil|jauhi/.test(t))return 'social'
  if(/grup|online|chat|video|medsos/.test(t))return 'digital'
  return 'support'
}
// Small local nearest-neighbor intent model. No text is sent to an external model.
// Safety checks above take precedence. Low-confidence matches ask the user to choose.
const examples={
  witness:['aku lihat temanku di bully','teman saya sering diganggu','ada anak lain dipukuli di kelas','teman aku jadi korban','temen aku dibully','aku menyaksikan perundungan','kawan saya dikucilkan'],
  self:['saya jadi korban','aku diganggu terus','mereka mengejek saya','mereka memanggilku dengan nama jelek','aku nggak diajak main','mereka mengucilkan aku','saya kena bully'],
  reflect:['aku pernah membully teman','aku ikut menertawakan teman','aku yang membully','saya merundung teman saya','aku menyakiti teman','aku sering ngeledek'],
  learn:['ingin belajar tentang bullying','cara mencegah perundungan','jelaskan arti bullying','apa itu perundungan','apa ciri bullying']
}
const words=s=>new Set(s.toLowerCase().match(/[a-z]+/g)?.filter(w=>!['dan','di','yang','dengan'].includes(w)))
const corpus=Object.entries(examples).flatMap(([category,phrases])=>phrases.map(s=>({category,tokens:words(s)})))
const weights=new Map()
for(const {tokens} of corpus)for(const word of tokens)weights.set(word,1+(weights.get(word)||0))
const weight=word=>Math.log(1+corpus.length/(weights.get(word)||1))**2
const norm=tokens=>Math.sqrt([...tokens].reduce((n,w)=>n+weight(w),0))
function classify(text){
  const input=words(text)
  let best=0.57, result='story'
  for(const {category,tokens} of corpus){
    const common=[...tokens].filter(t=>input.has(t))
    if(common.length<2)continue
    const score=common.reduce((n,w)=>n+weight(w),0)/(norm(tokens)*norm(input))
    if(score>best){best=score;result=category}
  }
  return result
}
function resetChat(){
  Object.assign(state,{chats:[],step:startNode(),path:null,safe:false,thread:null,replace:null})
}
async function restoreChat(id=state.threads?.[0]?.id){
  if(!id)return resetChat()
  const data=await api('thread',{id})
  Object.assign(state,{chats:data.chats,step:Object.hasOwn(flows,data.step)?data.step:startNode(),
    path:data.path,safe:data.safe,thread:{id,updated:data.updated},replace:null})
}
async function persistChat(){
  const {step,chats,safe,path,thread,replace}=state
  const saved=await api('chat',{...thread,step,chats,safe,path,replace})
  state.thread=saved
  state.replace=null
  if(premium())state.threads=[saved,...state.threads.filter(c=>c.id!==saved.id)].slice(0,20)
  else state.threads=[saved]
}
function focusLatest(){
  const log=qs('.conversation')
  if(!log)return
  // A tall set of choices should not push Sigi's face and reply off a small screen.
  const messages=log.querySelectorAll?.('.message')
  const last=messages?.[messages.length-1]
  if(!last)return
  const top=last.getBoundingClientRect().top-log.getBoundingClientRect().top
  log.scrollTop=Math.max(0,log.scrollTop+top-12)
}
function outfit(){
  if(state.step==='danger')return 'classic'
  if(state.skin==='classic'||premium()&&state.skin!=='auto')return state.skin
  if(state.step==='learn'||state.path==='reflect')return 'mint'
  if(state.path==='witness')return 'ocean'
  if(state.safe&&state.path==='self')return 'sunset'
  return 'classic'
}
// Recover past guided replies from their text without adding fields to saved chats.
const replySteps = new Map(Object.entries(flows).map(([step, [text]]) => [text, step]))
function replyExpression(index) {
  if (state.step === 'danger') return null
  const step = index === state.chats.length - 1 ? state.step : replySteps.get(state.chats[index][0])
  const previous = state.chats[index - 1]
  return chatExpression(step, previous?.[2] ? previous[0] : '')
}
function paintChat(react=false){
  const log=qs('.conversation')
  if(!log)return
  qs('.chat-layout').dataset.skin=outfit()
  const art=qs('.chat-mascot')
  if(art)art.innerHTML=chatMascot(react)
  log.innerHTML=chatBody()
  focusLatest()
}
async function reply(next,text){
  if(next==='help'||next==='talk')return actions[next]()
  if(next==='lapor')return actions.reportAs(state.path)
  if(!state.user&&next==='belajar')return go('edukasi')
  if(!Object.hasOwn(flows,next)&&next!=='safe')return go(next)
  if(state.saving&&next!=='danger')return notify('Tunggu sebentar, pesan sedang disimpan.')
  if(['self','witness','reflect','story'].includes(next)){state.path=next;state.safe=false}
  if(['start','family','learn'].includes(next)){state.path=null;state.safe=false}
  if(next==='danger')state.safe=false
  if(next==='safe'){
    state.safe=true
    next=state.role==='keluarga'?'family':(state.path||'story')+'Next'
  }
  state.step=next
  state.chats.push([text,hour(),true],[flows[next][0],hour(),false])
  state.chats=state.chats.slice(-100)
  paintChat(true)
  if(!state.user||next==='danger')return
  state.saving=true
  try{await persistChat()}
  catch(e){state.unsaved=true;paintChat();throw e}
  finally{state.saving=false}
  if(state.unsaved){state.unsaved=false;paintChat()}
}
function chatBody(){
  const category={self:'Mengalami',witness:'Saksi',reflect:'Refleksi tindakan',story:'Bercerita'}[state.path]
  const recommend=state.safe&&['witness','self'].includes(state.path)
  const suggested={learn:2,reflectNext:0,sorry:0,digital:2,storyNext:1,pause:1}[state.step]
  return state.chats.map(([msg,time,mine],i)=>`<div class="message ${mine?'mine':''}">${mine?icon('CircleUserRound',32):replyAvatar(i)}<div><div class="bubble">${esc(msg)}</div><small>${esc(time)}</small></div></div>`).join('')+
    `${state.unsaved?notice('Pesan belum tersimpan. '+btn('retryChat','Coba lagi','','inline'),'Info','warn'):''}
    <div class="replies ${state.step==='start'?'opening':''}">
    ${category&&state.step!=='danger'?`<div class="chat-context"><span class="pill">${category}</span>${btn('changePath','Ubah pilihan','','inline')}</div>`:''}
    ${recommend?btn('reportAs',state.path==='witness'?'Berani Lapor sebagai saksi':'Berani Lapor','Megaphone','button',state.path):''}
    ${suggested!=null&&!modules[suggested].hidden?btn('read','E-modul · '+modules[suggested].title,'BookOpen','choice',suggested):''}
    ${flows[state.step][1].map(([label,dest,symbol],i)=>dest==='lapor'&&recommend?'':btn('answer',label,symbol,'choice',i)).join('')}</div>`
}
function chatView(){
  if(!state.chats.length){
    state.step=startNode()
    state.chats.push([flows[state.step][0],hour(),false])
  }
  const guest=!state.user
  return `<section class="chat-layout${motionPaused?' still':''}" data-skin="${outfit()}">
    <div class="chat-title">${heading('SIGI Chat',guest?'Chat tamu hanya di tab ini. Hindari informasi pribadi.':preview?'Coba tampilan Sigi dan buka riwayat dengan ikon mahkota.':'Jawaban terpandu sesuai peran · Tidak menggantikan Guru BK atau psikolog.')}
    <span class="chat-mascot">${chatMascot()}</span>
    ${guest?btn('closeGuest','Tutup SIGI Chat','X','icon-only'):''}</div>
    <article class="chat panel">
      <header class="spread">${btn('help','Bantuan segera','Phone','inline')}<div class="row">
      ${btn('skin','Tampilan Sigi','Smile',preview?'inline demo-outfit':'icon-only')}
      ${btn('history','Riwayat','Crown','inline gold')}
      ${btn('restart','Chat baru','Plus','inline')}</div></header>
      <div class="conversation" role="log" aria-label="Percakapan dengan Sigi" tabindex="0">${chatBody()}</div>
      <form data-form="chat" class="composer">${btn('privacy','Privasi percakapan','LockKeyhole','icon-only')}<input aria-label="Pesan untuk Sigi" name="text" placeholder="Ketik pesanmu di sini…" autocomplete="off" maxlength="600" required><button class="button" aria-label="Kirim pesan">${icon('SendHorizontal')}</button></form>
    </article></section>`
}
actions.answer=i=>{
  const [text,next]=flows[state.step][1][i]
  return reply(next,text)
}
actions.changePath=()=>reply('start','Aku mau mengubah pilihan.')
actions.retryChat=async()=>{await persistChat();state.unsaved=false;paintChat()}
forms.chat=(data,form)=>{
  const text=data.get('text').trim()
  if(!text)return
  if(state.saving&&interpret(text)!=='danger')return notify('Pesan sebelumnya sedang disimpan. Kirim lagi sebentar lagi.')
  form.reset()
  qs('[name="text"]').focus()
  return reply(interpret(text),text)
}
actions.restart=()=>{
  if(state.saving)return notify('Pesan sedang disimpan.')
  const hint=!state.user?'Pesan tamu sebelumnya akan dihapus.':premium()?'Kamu bisa membuka obrolan sebelumnya lewat Riwayat.':'Pesan pertama di chat baru akan menggantikan obrolan sebelumnya.'
  dialog('Mulai chat baru?',`<p>${hint}</p><div class="row">${btn('close','Batal','','button soft')}${btn('fresh','Mulai chat baru','Plus')}</div>`)
}
actions.fresh=()=>{
  resetChat();state.unsaved=false;state.replace=state.threads?.[0]?.id
  render()
}
actions.history=()=>{
  if(!state.user)return dialog('Simpan percakapan',`<p>Masuk untuk menyimpan percakapan berikutnya. Pesan tamu tetap di tab ini.</p>${link('masuk','Masuk ke SIGAP')} ${premiumLink()}`)
  const threads=state.threads||[]
  dialog('Riwayat SIGI Chat',`<div class="stack">
    ${threads.map((c,i)=>`<div class="thread"><button data-action="resume" data-value="${c.id}" class="choice ${state.thread?.id===c.id?'selected':''}">${icon('MessageCircle')}<div>Percakapan ${threads.length-i}<small>${new Date(c.updated).toLocaleString('id-ID')}</small></div></button>
    ${btn('removeChat','Hapus obrolan','Trash2','icon-only',c.id)}</div>`).join('')||empty('Belum ada percakapan tersimpan.')}
    ${premium()?'<small>Hingga 20 obrolan terakhir. Pilih satu untuk melanjutkan.</small>':`<div class="notice">${icon('Crown')}<div>Gratis menyimpan satu chat aktif. Buka hingga 20 obrolan dengan Premium.<br>${premiumLink()} ${link('paket','Lihat paket sekolah','MoveRight','inline')}</div></div>`}
    ${btn('restart','Chat baru','Plus')}</div>`)
}
actions.resume=async id=>{await restoreChat(id);state.unsaved=false;render()}
actions.removeChat=id=>dialog('Hapus percakapan?',`<p>${preview?'Pesan dihapus dari tab ini.':'Pesan dalam obrolan ini akan dihapus dari server.'}</p><div class="row">${btn('close','Batal','','button soft')}${btn('deleteChat','Hapus percakapan','Trash2','button urgent',id)}</div>`)
actions.deleteChat=async id=>{
  await api('delete-chat',{id})
  await refresh()
  if(id===state.thread?.id)await restoreChat()
  render()
}
actions.skin=()=>dialog('Tampilan Sigi',`<p>Pilih Otomatis agar warna Sigi mengikuti situasi percakapanmu.</p><div class="skin-list">
  ${Object.entries({auto:'Otomatis',classic:'Klasik',mint:'Daun',sunset:'Senja',ocean:'Laut'}).map(([id,title],i)=>`<button class="choice ${state.skin===id?'selected':''}" data-action="chooseSkin" data-value="${id}" data-skin="${id}">${avatar}${title}${i>1?icon('Crown',17):''}</button>`).join('')}</div>
  ${btn('chatMotion',motionPaused?'Aktifkan animasi Sigi':'Jeda animasi Sigi','Smile','choice chat-motion')}
  <p class="meta">Ekspresi Sigi mengikuti kata-kata dan pilihan yang kamu kirim. Sigi bisa salah memahami ceritamu.</p>`)
actions.chatMotion=()=>{
  actions.toggleMotion()
  const mascot=qs('.chat-sigi')
  if(mascot)mascot.dataset.motion='idle'
  qs('.chat-layout')?.classList.toggle('still',motionPaused)
  modal.close()
}
actions.chooseSkin=async skin=>{
  if(!premium()&&!['classic','auto'].includes(skin))return dialog('Tampilan Premium',`<p>Pilih warna Sigi favoritmu di semua percakapan dengan Premium sekolah.</p>${premiumLink()}${link('paket','Jelajahi Premium','Crown','inline')}`)
  if(state.user)await api('skin',{skin})
  state.skin=skin
  modal.close();paintChat()
}
