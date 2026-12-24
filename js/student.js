'use strict'
function studentHome(){
  const report=ownReports()[0]
  return `<div class="stack dashboard">
    <section class="welcome"><div><h1 class="slogan">Kamu <span>tidak sendirian.</span></h1>
    <p>SIGAP hadir untuk mendengarkan dan menemanimu menghadapi perundungan di sekolah.</p>
    ${link('sigi','Mulai Cerita dengan Sigi','MessageCircle')}</div>${scene}</section>
    <section class="panel stack"><div class="spread"><h2>Tiga Program SIGAP</h2>${link('program','Lihat semua program','','inline')}</div>
    <div class="thirds tracks">${programs.map(([name,desc,dest,,sym],i)=>`<a class="track tone-${i}" href="#${dest}"><span class="tile">${icon(sym,26)}</span><div><h3>${name}</h3><p>${desc}</p></div>${icon('ChevronRight',18)}</a>`).join('')}</div></section>
    <div class="thirds activities">
      <article class="panel stack"><span class="pill">${icon('BookOpen',18)} Modul edukasi</span><h2>Belajar bersama lawan perundungan</h2><p>Kenali bentuk dan dampaknya lewat cerita sehari-hari.</p>${link('belajar','Mulai Belajar')}</article>
      <article class="panel stack"><span class="pill">${icon('ClipboardCheck',18)} Kuesioner dini</span><h2>Yuk, cek kondisi lingkunganmu!</h2><p>Empat pertanyaan ringan tentang pengalaman di sekolah.</p>${link('kuesioner','Isi Kuesioner')}</article>
      <article class="panel stack"><span class="pill">${icon('Megaphone',18)} Status laporan</span><h2>Laporanmu</h2>
      ${report?`<a class="identity" href="#riwayat">${icon('ShieldCheck')}<div><b>#${report.id}</b><small>${report.status} · ${report.demo?'Contoh':'Simulasi'}</small></div>${icon('ChevronRight',16)}</a>`:''}${link('lapor','Berani Lapor','Megaphone')}</article>
    </div></div>`
}
function moduleCard(m,i,compact=false){
  if(m.hidden)return ''
  return `<article class="panel stack module"><div class="spread"><span class="tile">${icon(m.symbol,27)}</span><small>${m.type} · ${esc(m.meta)}</small></div>
    <h3>${esc(m.title)}</h3><p>${esc(m.body[0])}</p>
    ${btn('read',!compact&&state.seen.has(i)?'Baca lagi':m.type==='Video'?'Lihat video':m.type==='Seminar'?'Detail seminar':'Baca materi','','inline',i)}</article>`
}
function learning(){
  return `<div class="stack">${heading('Ruang belajar','Pahami perundungan dan belajar membantu teman lewat contoh nyata di sekitar kita.')}
    <div class="row">${['Semua','Modul','Video','Seminar'].map(t=>btn('learnTab',t,'',state.learnTab===t?'chip active':'chip',t)).join('')}</div>
    <div class="thirds">${modules.map((m,i)=>state.learnTab==='Semua'||m.type===state.learnTab?moduleCard(m,i):'').join('')||empty('Belum ada materi di bagian ini.')}</div>
    ${state.role==='siswa'?notice('Sudah membaca materi? '+link('kuesioner','Coba refleksi singkat','ClipboardCheck','inline'),'Lightbulb'):''}</div>`
}
actions.learnTab=t=>{state.learnTab=t;render()}
actions.read=i=>{
  const m=modules[i]
  dialog(m.title,`<span class="pill">${m.type} · ${esc(m.meta)}</span>${m.body.map(p=>`<p>${esc(p)}</p>`).join('')}
    ${m.url?external(m.url,m.source):''}<div class="row">
    ${m.type==='Seminar'?eventButton(i):btn('mark',state.seen.has(+i)?'Selesai':'Tandai sudah dibaca','Check','button',i)}
    ${state.role==='siswa'?link('sigi','Tanya Sigi','MessagesSquare','button soft'):''}</div>`)
}
function eventButton(key){
  return btn('event',state.events.has(key)?'Batalkan pendaftaran':'Daftar simulasi','CalendarDays','button',key)
}
actions.mark=i=>{state.seen.add(+i);render();notify('Materi ditandai sudah dibaca.')}
actions.event=i=>{
  const cancel=state.events.has(i)
  if(cancel)state.events.delete(i)
  else state.events.add(i)
  render();notify(cancel?'Pendaftaran simulasi dibatalkan.':'Terdaftar di seminar simulasi.')
}
function questionnaire(){
  const q=state.quiz
  if(!q)return `<div class="narrow stack">${heading('Kuesioner dini','Seperti apa suasana sekolahmu akhir-akhir ini?')}
    <section class="panel stack"><span class="tile">${icon('ClipboardCheck',26)}</span><h2>Kamu bebas memilih</h2>
    <p>Empat pertanyaan ini untuk refleksi pribadi. Kamu boleh melewati pertanyaan atau berhenti kapan pun. Hasilnya tidak menentukan diagnosis.</p>
    <p>Hanya jika kamu memilih berbagi, Guru BK di demo bisa melihat ringkasan kebutuhanmu tanpa jawaban per pertanyaan.</p>
    ${demoNote()}<div class="row">${btn('quizStart','Mulai kuesioner')}${link('siswa','Nanti saja','','button soft')}</div></section></div>`
  if(q.index===questions.length){
    const answered=q.answers.some(a=>a!=null)
    const result=!answered?'Semua pertanyaan dilewati.':q.answers.some(a=>a>0)?'Ingin membahas pengalaman dan dukungan di sekolah.':'Ingin menjaga suasana sekolah tetap nyaman.'
    return `<section class="narrow panel stack">${heading('Terima kasih sudah meluangkan waktu.')}
      <p>${answered?'Ringkasan yang bisa kamu bagikan':'Kamu boleh kembali kapan saja.'}</p>${notice(result,'Heart')}
      <p>${q.answers.some(a=>a>0)?'Kamu bisa mulai dengan menuliskan satu hal yang membuatmu tidak nyaman, lalu memilih guru yang bisa menemanimu.':'Jika suatu saat kamu atau temanmu merasa tidak aman, ceritakan kepada orang dewasa yang dipercaya.'}</p>
      ${answered&&!q.sent?btn('quizShare','Bagikan ringkasan ke Guru BK (demo)','Send','button',result):q.sent?notice('Ringkasan dibagikan dalam simulasi.','Check'):''}
      <div class="row">${link('sigi','Cerita ke Sigi','MessageCircle','button soft')}${btn('quizEnd','Selesai','','inline')}</div></section>`
  }
  const [title,options]=questions[q.index]
  return `<section class="narrow panel stack"><div class="spread"><b>Pertanyaan ${q.index+1} dari ${questions.length}</b>${btn('quizExit','Keluar','X','inline')}</div>
    <progress value="${q.index+1}" max="${questions.length}" aria-label="Progres kuesioner"></progress><h2>${title}</h2>
    ${options.map((label,i)=>btn('quizPick',label,q.answers[q.index]===i?'CircleCheck':'CircleDot',q.answers[q.index]===i?'choice selected':'choice',i)).join('')}
    <div class="spread">${btn('quizPrev','Kembali','ChevronLeft','inline')}${btn('quizSkip','Lewati','','inline')}<button class="button" data-action="quizNext" ${q.answers[q.index]==null?'disabled':''}>${q.index===questions.length-1?'Lihat ringkasan':'Lanjut'}</button></div></section>`
}
actions.quizStart=()=>{state.quiz={index:0,answers:[],sent:false};render()}
actions.quizPick=i=>{state.quiz.answers[state.quiz.index]=+i;render()}
actions.quizNext=()=>{state.quiz.index++;render()}
actions.quizSkip=()=>{state.quiz.answers[state.quiz.index]=null;actions.quizNext()}
actions.quizPrev=()=>{if(!state.quiz.index)state.quiz=null;else state.quiz.index--;render()}
actions.quizExit=()=>dialog('Keluar dari kuesioner?',`<p>Jawaban yang belum dibagikan akan dihapus.</p><div class="row">${btn('close','Tetap di sini','','button soft')}${btn('quizEnd','Keluar')}</div>`)
actions.quizEnd=()=>{state.quiz=null;go('siswa')}
actions.quizShare=summary=>{
  if(state.quiz.sent)return
  state.checks.unshift({name:roles.siswa[1],summary,date:dateText(today())})
  state.quiz.sent=true;render()
}
function followUp(){
  const sessions=ownReports().filter(r=>r.meeting||r.referral)
  return `<div class="stack">${heading('Pendampingan','Lihat jadwalmu dan siapkan hal yang ingin kamu ceritakan.')}
    <section class="panel stack"><h2>Jadwal dan rujukan</h2>${sessions.map(r=>notice(`<b>#${r.id}</b> · ${r.meeting?dateText(r.meeting)+' pukul '+esc(r.time)+' di ruang BK':'Belum dijadwalkan'}${r.referral?'<p>Guru BK menyarankan diskusi tentang rujukan ke psikolog.</p>':''}`,'CalendarDays')).join('')||empty('Belum ada jadwal.')}${link('riwayat','Lihat status laporan','FileText','inline')}</section>
    <div class="halves"><form class="panel stack" data-form="note"><h2>Catatan pribadiku</h2><p>Hanya di sesi siswa ini. Catatan hilang saat berganti peran atau memuat ulang.</p>
      <label>Yang ingin kusampaikan<textarea name="note" rows="3" placeholder="Aku ingin ditemani saat…" maxlength="500" required></textarea></label><button class="button">Simpan catatan</button>
      ${state.notes.map((n,i)=>`<div class="spread"><p class="user-text">${esc(n)}</p>${btn('removeNote','Hapus catatan','Trash2','icon-only',i)}</div>`).join('')}</form>
    <article class="panel stack"><h2>Kalau aku butuh bantuan lain?</h2><p>Kamu bisa menanyakan pilihan konseling atau rujukan psikolog kepada Guru BK. Ajak orang dewasa yang membuatmu nyaman. Jadwal di sini hanya contoh.</p>${btn('talk','Cara bicara dengan Guru BK','MessagesSquare','button soft')}${btn('help','Butuh bantuan segera','LifeBuoy','inline')}</article></div>
    ${demoNote()}</div>`
}
forms.note=d=>{const n=d.get('note').trim();if(n){state.notes.unshift(n);render();notify('Catatan disimpan di sesi ini.')}}
actions.removeNote=i=>{state.notes.splice(+i,1);render()}
