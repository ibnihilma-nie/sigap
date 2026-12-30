'use strict'
// Preserve the original order and IDs for school sessions scheduled before the revision.
function originalMappingGroups() {
  const frequency = [
    'Tidak pernah',
    'Satu atau dua kali',
    'Dua atau tiga kali dalam sebulan',
    'Sekitar satu kali seminggu',
    'Beberapa kali dalam seminggu'
  ]
  const often = ['Tidak Pernah', 'Jarang', 'Sering', 'Selalu']
  const yesNo = ['Tidak', 'Ya', 'Tidak yakin']
  const groups = []
  function group(id, title, scale) {
    const questions = []
    groups.push({ id, title, questions })
    return (section, category, lines) => {
      for (const line of lines.trim().split('\n')) {
        const [kind, text] = line.includes('|') ? line.split('|') : ['scale', line]
        const options = { scale, yes: yesNo, other: yesNo, text: null, count: null }[kind]
        questions.push({ id: id + '-' + (questions.length + 1), section, category, kind, text, options })
      }
    }
  }

  const long = group('long', 'Pengalaman di sekolah', frequency)
  long(
    'Pengalaman yang kamu alami',
    'self',
    `
yes|Apakah ada teman yang pernah melakukan tindakan seperti mengejek, mengucilkan, atau mengganggumu di sekolah?
Seberapa sering teman-teman di sekolah menggunakan nama panggilan, julukan, atau sebutan tertentu yang membuatmu merasa tidak nyaman?
Seberapa sering ada teman yang sengaja mengabaikanmu atau tidak melibatkanmu dalam kelompok maupun kegiatan bersama?
Seberapa sering ada teman yang memukul, menendang, mendorong, atau melakukan tindakan fisik terhadapmu?
Seberapa sering ada teman yang menyebarkan cerita atau informasi tidak benar tentang dirimu?
Seberapa sering barang-barang milikmu diambil, disembunyikan, atau dirusak oleh teman?
Seberapa sering ada teman yang memaksamu melakukan sesuatu yang sebenarnya tidak ingin kamu lakukan?
Seberapa sering ada teman yang mengejek atau mengomentari dirimu dengan cara yang membuatmu merasa direndahkan?
Seberapa sering ada teman yang mengucapkan komentar, ejekan, atau candaan yang mengandung unsur seksual kepadamu?
Seberapa sering ada teman yang mengirimkan pesan, telepon, atau gambar melalui internet yang membuatmu merasa tidak nyaman?
other|Apakah ada perlakuan lain dari teman yang membuatmu merasa tidak nyaman atau tersakiti? Sebutkan.
`
  )
  long(
    'Pengalaman sebagai saksi',
    'witness',
    `
yes|Apakah kamu pernah mengetahui adanya siswa yang menerima perlakuan tidak menyenangkan secara berulang dari teman-temannya di kelas?
text|Siapa saja yang biasanya terlibat dalam kejadian tersebut?
count|Berapa banyak siswa yang biasanya terlibat dalam tindakan tersebut?
text|Sejak kapan kamu mengetahui adanya kejadian seperti itu di kelas?
Seberapa sering kamu melihat seorang siswa diejek, dipanggil dengan julukan yang tidak disukai, atau dijadikan bahan candaan oleh teman-temannya?
Seberapa sering kamu melihat seorang siswa sengaja tidak dilibatkan dalam kelompok atau kegiatan bersama?
Seberapa sering kamu melihat seorang siswa dipukul, ditendang, didorong, atau mendapat perlakuan fisik dari siswa lain?
Seberapa sering kamu melihat seorang siswa mendapatkan ancaman, dipaksa melakukan sesuatu, atau diperlakukan secara tidak menyenangkan oleh siswa lain?
Seberapa sering kamu melihat barang milik seorang siswa diambil, disembunyikan, atau dirusak oleh siswa lain?
Seberapa sering kamu melihat seorang siswa mendapatkan perlakuan tidak menyenangkan melalui pesan, telepon, atau media internet?
Secara keseluruhan, seberapa sering kamu melihat tindakan yang dapat menyakiti atau merugikan seorang siswa dilakukan oleh siswa lainnya di sekolah?
`
  )
  long(
    'Tindakanmu terhadap teman',
    'reflect',
    `
Seberapa sering kamu menggunakan nama panggilan, julukan, atau sebutan tertentu kepada teman yang dapat membuatnya merasa tidak nyaman?
Seberapa sering kamu mengabaikan teman atau tidak melibatkannya dalam kelompok maupun kegiatan bersama?
Seberapa sering kamu memukul, menendang, mendorong, atau melakukan tindakan fisik terhadap teman?
Seberapa sering kamu menyebarkan cerita atau informasi yang belum tentu benar tentang teman?
Seberapa sering kamu mengambil, menyembunyikan, atau merusak barang milik teman?
Seberapa sering kamu memaksa teman melakukan sesuatu yang sebenarnya tidak ingin dilakukannya?
Seberapa sering kamu mengejek atau mengomentari teman dengan cara yang dapat membuatnya merasa direndahkan?
Seberapa sering kamu mengucapkan komentar, ejekan, atau candaan yang mengandung unsur seksual kepada teman?
Seberapa sering kamu mengirimkan pesan, telepon, atau gambar melalui internet yang dapat membuat teman merasa tidak nyaman?
other|Apakah kamu pernah melakukan tindakan lain terhadap teman yang dapat membuatnya merasa tidak nyaman atau tersakiti? Sebutkan.
`
  )

  const short = group('short', 'Perundungan dan respons teman', often)
  short(
    'Pengalaman yang kamu alami',
    'self',
    `
Apakah kamu pernah diejek, dihina, atau diberi julukan yang membuatmu merasa tidak nyaman?
Apakah kamu pernah sengaja dikucilkan atau tidak diajak bergabung oleh teman-teman?
Apakah kamu pernah diancam, didorong, dipukul, atau mengalami tindakan fisik yang menyakitkan dari teman?
Apakah pernah ada teman yang menyebarkan cerita atau informasi buruk tentang dirimu?
Apakah kamu pernah menerima pesan, komentar, atau unggahan menyakitkan dari teman melalui media digital?
`
  )
  short(
    'Perilaku terhadap teman',
    'reflect',
    `
Apakah kamu pernah mengejek atau memberikan julukan yang membuat teman merasa tidak nyaman?
Apakah kamu pernah sengaja mengajak teman lain untuk mengucilkan seseorang?
Apakah kamu pernah mengancam, mendorong, atau menyakiti teman secara fisik?
Apakah kamu pernah menyebarkan cerita atau informasi buruk tentang teman?
Apakah kamu pernah mengirim atau menyebarkan pesan maupun unggahan yang merendahkan teman?
`
  )
  short(
    'Pengalaman sebagai saksi',
    'witness',
    `
Apakah kamu pernah melihat teman diejek atau dihina secara berulang?
Apakah kamu pernah melihat seseorang dikucilkan dengan sengaja oleh kelompok teman?
Apakah kamu pernah menyaksikan teman mengalami kekerasan fisik dari siswa lain?
Apakah kamu pernah mengetahui teman menjadi sasaran penyebaran rumor atau penghinaan di media digital?
`
  )
  short(
    'Pengalaman sebagai saksi',
    null,
    'Ketika menyaksikan kejadian tersebut, apakah kamu berusaha membantu, menegur, atau melaporkannya kepada orang dewasa?'
  )

  const skills = group('skills', 'Keterampilan sosial dan dukungan', often)
  skills(
    'Kesadaran diri',
    null,
    `
Saya dapat mengenali perasaan saya ketika sedang marah, sedih, atau kecewa.
Saya memahami hal-hal yang membuat saya merasa tidak nyaman.
`
  )
  skills(
    'Pengelolaan diri',
    null,
    `
Saya berusaha menenangkan diri sebelum merespons ketika sedang marah.
Saya dapat mengendalikan tindakan ketika berbeda pendapat dengan teman.
`
  )
  skills(
    'Kesadaran sosial',
    null,
    `
Saya berusaha memahami perasaan teman ketika mereka sedang sedih.
Saya merasa perlu membantu ketika melihat teman diperlakukan tidak adil.
`
  )
  skills(
    'Keterampilan berelasi',
    null,
    `
Saya dapat menyampaikan pendapat tanpa merendahkan orang lain.
Saya berusaha menyelesaikan perselisihan dengan teman melalui komunikasi yang baik.
`
  )
  skills(
    'Pengambilan keputusan',
    null,
    `
Saya mempertimbangkan perasaan orang lain sebelum melakukan sesuatu.
Saya berani menolak ajakan teman untuk melakukan sesuatu yang dapat menyakiti orang lain.
`
  )
  skills(
    'Dukungan di sekitarmu',
    null,
    `
Saya merasa nyaman bercerita kepada orang tua atau anggota keluarga ketika menghadapi masalah.
Saya memiliki guru atau orang dewasa di sekolah yang dapat saya percaya.
Saya merasa diterima dan dihargai oleh teman-teman.
Saya memiliki seseorang yang dapat membantu ketika menghadapi masalah di lingkungan tempat tinggal.
`
  )

  const wellbeing = group('wellbeing', 'Perasaan dan kebiasaan sehari-hari', often)
  wellbeing(
    'Perasaan',
    null,
    `
Saya sering mengalami sakit kepala, sakit perut, atau merasa tidak enak badan.
Saya sering merasa khawatir terhadap berbagai hal.
Saya sering merasa sedih, tidak bahagia, atau ingin menangis.
Saya merasa gugup ketika berada dalam situasi baru dan mudah kehilangan rasa percaya diri.
Saya memiliki banyak ketakutan dan mudah merasa takut.
`
  )
  wellbeing(
    'Perilaku sehari-hari',
    null,
    `
Saya mudah marah dan kehilangan kesabaran.
Saya biasanya mengikuti arahan orang dewasa.
Saya sering terlibat perkelahian atau memaksakan kehendak kepada orang lain.
Saya pernah berbohong atau melakukan kecurangan.
Saya pernah mengambil barang milik orang lain tanpa izin.
`
  )
  wellbeing(
    'Perhatian dan aktivitas',
    null,
    `
Saya sulit diam dan selalu ingin bergerak.
Saya sering gelisah atau menggerakkan tangan dan kaki tanpa disadari.
Saya mudah terdistraksi dan sulit berkonsentrasi.
Saya mampu mempertahankan perhatian dan menyelesaikan tugas yang sedang dikerjakan.
Saya berusaha memikirkan sesuatu terlebih dahulu sebelum bertindak.
`
  )
  wellbeing(
    'Pertemanan',
    null,
    `
Saya lebih suka menyendiri daripada bermain atau berkegiatan bersama teman.
Saya memiliki setidaknya satu teman dekat.
Teman-teman seusia saya pada umumnya menyukai saya.
`
  )
  wellbeing('Pertemanan', 'self', 'Saya pernah diganggu atau menjadi sasaran perundungan oleh teman sebaya.')
  wellbeing(
    'Pertemanan',
    null,
    'Saya merasa lebih mudah bergaul dengan orang dewasa daripada dengan teman sebaya.'
  )
  wellbeing(
    'Kepedulian',
    null,
    `
Saya berusaha bersikap baik dan memperhatikan perasaan orang lain.
Saya senang berbagi dengan orang lain, seperti makanan, alat tulis, atau barang lainnya.
Saya bersedia membantu ketika melihat seseorang terluka, sedih, atau sedang sakit.
Saya bersikap baik kepada anak-anak yang lebih muda.
Saya sering menawarkan bantuan kepada orang lain, seperti orang tua, guru, atau teman.
`
  )
  return groups
}

// Reuse the original wording, scales and support categories in all three entry points.
// New section IDs keep old school schedules independent of this selection.
// SIGAP 2026: 25 concise reflection prompts for SMP (grades VII-IX).
// Product indicators, NOT a clinically validated diagnostic or risk prediction scale.
function legacyV3MappingGroups() {
  const frequency = ['Tidak pernah', 'Sekali', 'Beberapa kali', 'Sering', 'Hampir setiap hari']
  const support = ['Tidak pernah', 'Jarang', 'Kadang-kadang', 'Sering', 'Selalu']
  const specs = [
    ['v3-experience','Pengalaman yang kualami','Pengalaman perundungan',false,[
      'Dalam 30 hari terakhir, aku diejek atau dipanggil dengan julukan yang menyakitkan meski aku tidak suka.',
      'Aku sengaja dijauhi, dikucilkan, atau tidak diajak bergabung oleh teman.',
      'Aku didorong, dipukul, ditendang, atau disakiti secara fisik oleh orang lain di sekolah.',
      'Aku menerima pesan, komentar, foto, atau unggahan yang merendahkan atau mempermalukanku.',
      'Ada yang mengancam atau memaksaku melakukan sesuatu yang tidak kuinginkan.',
      'Aku menerima komentar atau perlakuan bernuansa seksual yang membuatku tidak nyaman.',
      'Perlakuan menyakitkan dari orang yang sama terus terjadi meski aku ingin itu berhenti.'
    ]],
    ['v3-witness','Ketika melihat teman','Pengalaman sebagai saksi',false,[
      'Aku melihat teman diejek atau dipermalukan berulang kali.',
      'Aku melihat teman sengaja dikucilkan dari pertemanan atau kegiatan.',
      'Aku melihat teman diancam atau disakiti secara fisik.',
      'Aku melihat teman dihina atau dipermalukan melalui grup chat atau media sosial.'
    ]],
    ['v3-actions','Sikapku kepada teman','Refleksi perilaku',false,[
      'Aku memanggil teman dengan julukan yang membuatnya tidak nyaman.',
      'Aku ikut mengucilkan atau mengajak orang lain menjauhi teman.',
      'Aku pernah mengancam atau menyakiti teman secara fisik.',
      'Aku pernah ikut menyebarkan ejekan, rumor, atau unggahan yang mempermalukan teman.'
    ]],
    ['v3-support','Dukungan dan keberanian','Dukungan yang tersedia',true,[
      'Aku memiliki setidaknya satu orang dewasa yang aman untuk diajak bercerita.',
      'Aku percaya orang dewasa akan mendengarkanku tanpa langsung menyalahkan.',
      'Aku tahu kepada siapa aku bisa meminta bantuan jika terjadi perundungan.',
      'Aku punya teman yang mau mendukungku saat ada masalah.',
      'Aku bisa mengatakan bahwa suatu candaan atau perlakuan membuatku tidak nyaman.'
    ]],
    ['v3-impact','Perasaan dan keamanan','Dampak pada keseharian',false,[
      'Aku merasa takut atau khawatir ketika harus pergi ke sekolah.',
      'Aku sulit berkonsentrasi belajar karena perlakuan yang tidak menyenangkan.',
      'Aku sulit tidur atau terus memikirkan kejadian tidak nyaman di sekolah.',
      'Aku pernah ingin menghindari kelas atau sekolah karena takut diperlakukan buruk.',
      'Saat ini aku merasa tidak aman di sekolah atau dalam perjalanan sekolah.'
    ]]
  ]
  return specs.map(([id,title,indicator,reverse,lines])=>({
    id,title,indicator,
    questions:lines.map((text,i)=>({
      id:id+'-'+(i+1),text,section:title,
      category:id==='v3-experience'?'self':id==='v3-witness'?'witness':id==='v3-actions'?'reflect':null,
      indicator,reverse,kind:'scale',options:reverse?support:frequency
    }))
  }))
}
// Version 4: exact user-supplied, shortened SMP/MTs reflection instrument.
// Separate IDs prevent reinterpretation of old school schedules.
function mentalMappingGroups() {
  const specs = [
    ['v4-locus', 'A. Locus of Control', ['Ya', 'Tidak'], [
      'Apakah kamu merasa sulit memperbaiki kesalahan yang sudah kamu lakukan?',
      'Jika ada teman yang memukulmu, apakah kamu merasa sulit untuk menghentikannya?',
      'Apakah kamu pernah merasa ada orang yang bersikap tidak baik kepadamu tanpa alasan yang jelas?',
      'Apakah kamu merasa mudah meminta teman melakukan sesuatu yang kamu inginkan?',
      'Apakah kamu sering merasa sulit mengubah pendapat temanmu?',
      'Apakah kamu percaya bahwa orang lain akan menyukai atau tidak menyukaimu berdasarkan cara kamu bersikap?',
      'Apakah kamu merasa guru mau mendengarkan pendapat atau cerita yang disampaikan siswa?',
      'Apakah kamu sering merasa percuma melakukan sesuatu dengan caramu sendiri di sekolah?',
      'Apakah kamu merasa bahwa apa yang kamu lakukan hari ini dapat memengaruhi keadaanmu di masa depan?'
    ]],
    ['v4-wellbeing', 'B. Mental Well-being Scale', ['Tidak Pernah', 'Jarang', 'Kadang-kadang', 'Sering', 'Sepanjang Waktu'], [
      'Saya merasa yakin bahwa masa depan saya akan baik.',
      'Saya merasa bahwa diri saya berguna.',
      'Saya merasa mampu menghadapi masalah dengan baik.',
      'Saya dapat berpikir dengan jernih.',
      'Saya merasa nyaman dengan diri saya sendiri.',
      'Saya merasa percaya diri.',
      'Saya merasa disayangi oleh orang-orang di sekitar saya.',
      'Saya merasa ceria atau bahagia.'
    ]],
    ['v4-distress', 'C. Depression Anxiety Stress Scales', ['Tidak Ada/Tidak Pernah', 'Kadang-kadang', 'Sering', 'Hampir Setiap Saat'], [
      'Saya merasa sedih atau tertekan.',
      'Saya kehilangan minat untuk melakukan berbagai hal, seperti makan, bermain, belajar, atau berkumpul dengan teman.',
      'Saya merasa tidak punya harapan bahwa keadaan akan menjadi lebih baik.',
      'Saya merasa takut meskipun tidak tahu penyebabnya.',
      'Saya mudah merasa panik.',
      'Saya merasa khawatir akan panik dan melakukan sesuatu yang membuat saya malu di depan orang lain.',
      'Saya sering bereaksi secara berlebihan ketika menghadapi suatu keadaan.',
      'Saya merasa sulit untuk menenangkan diri atau bersantai.'
    ]]
  ]
  return specs.map(([id,title,options,lines])=>({
    id,title,questions:lines.map((text,i)=>({
      id:id+'-'+(i+1), text, section:title, kind:options.length===2?'yes':'scale', category:null, options:[...options]
    }))
  }))
}

// Display response distributions, not scores, thresholds, diagnoses or inferred bullying roles.
// These shortened/adapted items are not equivalent to validated full instruments.
function describeMapping(answers,groups) {
  const sections=groups.map(group=>{
    const options=group.questions[0].options
    const distribution=options.map(label=>({label,count:0}))
    let answered=0
    for(const item of group.questions) {
      const value=answers[item.id]?.value
      if(!Number.isInteger(value)||value<0||value>=item.options.length)continue
      distribution[value].count++;answered++
    }
    return {title:group.title,answered,total:group.questions.length,distribution}
  })
  return {
    count:sections.reduce((sum,g)=>sum+g.answered,0), sections, subjects:[], urgency:null,
    summary:'Aku ingin membicarakan pengalaman, perasaan, atau dukungan yang tersedia bersama Guru BK.'
  }
}

function assessMapping(answers,groups) {
  if(groups.some(g=>g.id.startsWith("v4-")))return describeMapping(answers,groups)
  const indicators = []
  const subjects = new Set()
  let count=0
  for(const group of groups){
    let score=0, answered=0
    for(const item of group.questions){
      const a=answers[item.id]
      if(!a || !Number.isInteger(a.value) || a.value<0 || a.value>4)continue
      count++;answered++
      score += item.reverse?4-a.value:a.value
      if(item.category && !item.reverse && a.value>0)subjects.add(item.category)
    }
    indicators.push({title:group.indicator||group.title,score:answered?Math.round(score/(answered*4)*100):null,answered,total:group.questions.length})
  }
  const value=id=>answers[id]?.value
  const immediate=(value('v3-impact-5')??0)>=2
  const severe=(value('v3-experience-3')??0)>=3 || (value('v3-experience-5')??0)>=3
  const sexual=(value('v3-experience-6')??0)>=1
  const repeated=groups.some(g=>g.questions.some(q=>q.category==='self' && (value(q.id)??0)>=2))
  const difficult=groups.some(g=>g.id==='v3-impact'&&g.questions.some(q=>(value(q.id)??0)>=2))
  const urgency=immediate||severe||sexual?'high':repeated||difficult?'medium':count<8?'unknown':'low'
  const labels={high:'Prioritas cek keamanan',medium:'Perlu pendampingan',low:'Pemantauan dan edukasi',unknown:'Belum cukup informasi'}
  return {
    count,subjects:[...subjects],indicators,urgency,
    summary:'Refleksi singkat: '+labels[urgency]+'. '+(subjects.size?'Topik yang ingin kubahas: '+[...subjects].map(k=>({self:'pengalaman yang kualami',witness:'kejadian yang kusaksikan',reflect:'sikapku terhadap teman'}[k])).join(', ')+'.':'Aku ingin membahas perasaan dan dukungan yang tersedia.')
  }
}

if (typeof module !== 'undefined') {
  module.exports = mentalMappingGroups
  module.exports.original = originalMappingGroups
  module.exports.legacyV3 = legacyV3MappingGroups
  module.exports.assess = assessMapping
}
