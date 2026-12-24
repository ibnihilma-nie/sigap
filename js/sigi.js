'use strict'
// Conversation nodes are local. Only an explicit review in the report wizard creates a case.
const safeOptions=[['Ya, aku aman','safe','CircleCheck'],['Tidak, aku terancam','danger','TriangleAlert'],['Aku tidak yakin','danger','CircleHelp']]
const careOptions=[['Cara bicara dengan guru','talk','MessagesSquare'],['Coba buat laporan','lapor','Megaphone'],['Aku ingin lanjut cerita','story','Heart'],['Kembali ke pilihan awal','start','RotateCcw']]
const flows={
  start:['Hai! Aku Sigi, teman virtual SIGAP. 💜\nApa yang bisa kubantu hari ini?',[
    ['Aku mengalami perundungan','self','UsersRound'],['Aku melihat perundungan','witness','Eye'],
    ['Aku mungkin pernah merundung','reflect','UserRound'],['Aku ingin tahu tentang bullying','learn','BookOpen'],
    ['Aku ingin bercerita','story','Heart']]],
  self:['Terima kasih sudah berani cerita. Kamu tidak pantas diperlakukan seperti itu. Apakah kamu aman sekarang?',safeOptions],
  witness:['Terima kasih sudah peduli. Apakah kamu dan temanmu berada di tempat yang aman sekarang?',safeOptions],
  reflect:['Mau melihat kembali tindakanmu adalah langkah awal yang baik. Hentikan dulu tindakan yang bisa menyakiti temanmu. Apakah semua orang aman sekarang?',safeOptions],
  story:['Kamu boleh cerita sedikit saja. Gunakan contoh rekaan tanpa nama atau alamat asli. Sebelum lanjut, apakah kamu aman sekarang?',safeOptions],
  danger:['Utamakan keselamatanmu. Jika bisa, segera pindah ke tempat aman dan temui guru atau orang dewasa tepercaya. Jangan menghadapi siapa pun sendirian. Sigi tidak bisa memanggil bantuan. Jangan tunggu balasan di sini.',[
    ['Lihat bantuan segera','help','Phone'],['Cara meminta bantuan','talk','HandHelping'],['Sekarang aku sudah aman','safe','ShieldCheck']]],
  selfNext:['Kamu bisa memilih hal yang paling mengganggumu. Tidak perlu menceritakan detail yang membuatmu tidak nyaman.',[
    ['Ejekan atau julukan','verbal','MessageCircle'],['Pukulan atau dorongan','physical','Shield'],['Dikucilkan','social','UsersRound'],['Pesan atau unggahan','digital','MonitorCheck'],['Aku belum siap cerita','pause','Heart']]],
  witnessNext:['Jangan ikut menertawakan atau meneruskan pesan. Kalau situasinya aman, dekati temanmu secara pribadi. Kamu ingin mencoba langkah yang mana?',[
    ['Contoh kalimat untuk teman','friend','MessageCircle'],['Ajak bicara Guru BK','talk','HandHeart'],['Coba lapor sebagai saksi','lapor','Megaphone']]],
  reflectNext:['Berhentilah menyebarkan ejekan dan beri temanmu ruang. Bicarakan dengan guru cara memperbaiki dampaknya. Temanmu boleh memilih untuk tidak bertemu atau memaafkanmu.',[
    ['Bagaimana meminta maaf?','sorry','Heart'],['Bicara dengan Guru BK','talk','MessageCircle'],['Belajar lebih lanjut','belajar','BookOpen']]],
  storyNext:['Aku siap mendengarkan. Coba tulis satu kalimat tentang hal yang paling kamu pikirkan. Aku hanya bisa mengenali beberapa kata kunci.',[['Aku ingin dibantu memilih langkah','support','HandHeart'],['Cukup dulu','pause','Heart']]],
  friend:['Coba katakan, “Aku lihat kejadian tadi. Kamu mau ditemani? Kalau kamu ingin bicara dengan guru, aku bisa ikut.” Dengarkan pilihannya dan jaga ceritanya.',careOptions],
  sorry:['Jika temanmu bersedia mendengar, sebutkan tindakanmu dan apa yang akan kamu ubah. Misalnya, “Aku minta maaf sudah mengejekmu. Aku akan berhenti memakai julukan itu.” Jangan menuntut jawaban.',[['Minta bantuan guru','talk','HandHeart'],['Kembali ke awal','start','RotateCcw']]],
  verbal:['Panggilan yang menyakitkan bisa membuat sekolah terasa berat. Jika aman, kamu boleh bilang, “Aku tidak suka dipanggil begitu.” Kamu juga boleh langsung meminta guru menemanimu.',careOptions],
  physical:['Jika kamu terluka, segera beri tahu orang dewasa dan minta bantuan medis. Mintalah guru menemanimu di tempat yang terasa aman.',careOptions],
  social:['Sengaja dikucilkan bisa terasa menyakitkan. Adakah satu teman atau guru yang bisa menemanimu saat istirahat? Kamu bisa mulai dari orang itu.',careOptions],
  digital:['Jangan teruskan unggahannya. Kamu bisa membisukan, memblokir, atau melaporkan akun lewat aplikasi. Minta bantuan orang dewasa sebelum mengumpulkan bukti apa pun.',careOptions],
  pause:['Boleh berhenti kapan saja. Kalau kamu siap, pilih orang yang kamu percaya untuk mendengarkanmu.',[['Kembali ke awal','start','RotateCcw'],['Lihat pendampingan','pendampingan','HandHeart']]],
  learn:['Perundungan bisa berupa ejekan, pukulan, pengucilan, atau tindakan di internet. Biasanya terjadi berulang dan orang yang disakiti kesulitan membela diri. Kamu boleh meminta bantuan sejak kejadian pertama.',[['Baca materi','belajar','BookOpen'],['Aku melihat kejadian','witness','Eye'],['Aku mengalaminya','self','Heart']]],
  support:['Terima kasih sudah cerita. Apa yang paling kamu butuhkan sekarang?',careOptions],
  clarify:['Aku belum memahami maksudmu. Kamu bisa pilih jawaban yang paling dekat. Kalau ada bahaya, cari orang dewasa tepercaya sekarang.',safeOptions],
  family:['Halo, saya Sigi. Apa yang ingin Anda bahas hari ini?',[
    ['Anak saya bercerita','familyCare','HandHeart'],['Anak saya menyakiti teman','familyAct','UsersRound'],['Saya ingin berkonsultasi','konsultasi','MessagesSquare'],['Ada ancaman sekarang','danger','TriangleAlert']]],
  familyCare:['Dengarkan dengan tenang, terima kasih atas ceritanya, lalu tanyakan apa yang membuatnya merasa aman. Libatkan anak saat membahas langkah bersama pihak sekolah.',[['Panduan orang tua','parenting','BookHeart'],['Simulasi konsultasi','konsultasi','MessagesSquare'],['Kembali','family','RotateCcw']]],
  familyAct:['Bantu anak menghentikan tindakannya dan memahami dampaknya. Ajak guru merencanakan perubahan yang bisa dipantau, tanpa memaksakan pertemuan.',[['Panduan orang tua','parenting','BookHeart'],['Simulasi konsultasi','konsultasi','MessagesSquare'],['Kembali','family','RotateCcw']]]
}
const startNode=()=>state.role==='keluarga'?'family':'start'
function interpret(message){
  const t=message.toLowerCase().trim()
  if(/(ancam|bahaya|(tidak|belum|gak|ga|nggak|tak|gk|ngga|enggak) (merasa |ngerasa |begitu )?aman|tak yakin|sedang dipukul|dipukul sekarang|takut|tolong|darurat|sekarang dipukul|bunuh|melukai diri|menyakiti diri|ingin mati|mau mati|berdarah|senjata)/.test(t))return 'danger'
  if(state.role==='keluarga'&&state.step!=='danger')return /menyakiti|mengejek/.test(t)?'familyAct':'familyCare'
  if(flows[state.step][1]===safeOptions||state.step==='danger'){
    if(/^(tidak|enggak|gak|ga|nggak|belum|ragu)|yakin\?|kurang yakin/.test(t))return 'danger'
    return /^(ya|iya|aman|aku aman|saya aman|sudah aman|aku sudah aman)\b/.test(t)?'safe':'clarify'
  }
  if(/melihat|saksi|temanku di/.test(t))return 'witness'
  if(/aku (pernah )?(mengejek|merundung|memukul)/.test(t))return 'reflect'
  if(/apa itu|apa artinya|pengertian/.test(t))return 'learn'
  if(!state.safe)return /diejek|dipukul|dirundung|dibully|dikucilkan/.test(t)?'self':'story'
  if(/ejek|julukan|hina/.test(t))return 'verbal'
  if(/pukul|tendang|dorong/.test(t))return 'physical'
  if(/kucil|jauhi/.test(t))return 'social'
  if(/grup|online|chat|video/.test(t))return 'digital'
  return 'support'
}
function reply(next,text){
  if(next==='help'||next==='talk')return actions[next]()
  if(!flows[next]&&next!=='safe')return go(next)
  if(['self','witness','reflect','story'].includes(next)){state.path=next;state.safe=false}
  if(next==='danger'||next==='start')state.safe=false
  if(next==='safe'){
    state.safe=true
    next=state.role==='keluarga'?'family':(state.path||'story')+'Next'
  }
  state.step=next
  qs(".chat-title .sigi")?.toggleAttribute("hidden",next==="danger")
  state.chats.push([text,hour(),true],[flows[next][0],hour(),false])
  qs('.conversation').innerHTML=chatBody()
  focusLatest()
}
function focusLatest(){
  const log=qs('.conversation')
  if(log)log.scrollTop=log.scrollHeight
}
function chatBody(){
  return state.chats.map(([msg,time,mine])=>`<div class="message ${mine?'mine':''}">${mine?icon('CircleUserRound',32):state.step==='danger'?icon('Shield',32):avatar}<div><div class="bubble">${esc(msg)}</div><small>${esc(time)}</small></div></div>`).join('')+
    `<div class="replies ${state.step==='start'?'opening':''}">${flows[state.step][1].map(([label,,symbol],i)=>btn('answer',label,symbol,'choice',i)).join('')}</div>`
}
function chatView(){
  if(!state.chats.length){
    state.step=startNode()
    state.chats.push([flows[state.step][0],hour(),false])
  }
  return `<section class="chat-layout"><div class="chat-title">${heading('Chatbot Sigi','Teman virtual dengan jawaban terpandu. Gunakan cerita rekaan.')}${state.step!=='danger'?sigi():''}</div>
    <article class="chat panel">
      <header class="spread">${btn('help','Bantuan segera','Phone','inline') }${btn('restart','Mulai ulang','RotateCcw','inline')}</header>
      <div class="conversation" role="log" aria-label="Percakapan dengan Sigi" tabindex="0">${chatBody()}</div>
      <form data-form="chat" class="composer">${btn('privacy','Privasi percakapan','LockKeyhole','icon-only')}<input aria-label="Pesan untuk Sigi" name="text" placeholder="Ketik pesanmu di sini…" autocomplete="off" maxlength="600" required><button class="button" aria-label="Kirim pesan">${icon('SendHorizontal')}</button></form>
    </article></section>`
}
actions.answer=i=>{const [text,next]=flows[state.step][1][i];reply(next,text)}
forms.chat=(data,form)=>{
  const text=data.get('text').trim()
  if(!text)return
  form.reset()
  reply(interpret(text),text)
  qs('[name="text"]').focus()
}
function resetChat(){state.chats=[];state.step=startNode();state.safe=false;state.path=null}
actions.restart=()=>dialog('Mulai percakapan baru?',`<p>Pesan di percakapan ini akan dihapus dari tab.</p><div class="row">${btn('close','Batal','','button soft')}${btn('eraseChat','Hapus dan mulai ulang')}</div>`)
actions.eraseChat=()=>{resetChat();render()}
