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
function mentalMappingGroups() {
  const bank = new Map(originalMappingGroups().flatMap(g => g.questions.map(q => [q.id, q])))
  const pick = (group, ...numbers) => numbers.map(n => bank.get(group + '-' + n))
  return [
    {
      id: 'v2-self',
      title: 'Pengalamanmu di sekolah',
      questions: pick('long', 2, 3, 4, 5, 6, 7, 8, 9, 10, 11)
    },
    {
      id: 'v2-witness',
      title: 'Saat menjadi saksi',
      questions: [
        ...pick('long', 12, 16, 17, 18, 19, 20, 21),
        ...pick('short', 15),
        ...pick('skills', 5, 6)
      ]
    },
    {
      id: 'v2-actions',
      title: 'Sikapmu terhadap teman',
      questions: pick('long', 23, 24, 25, 26, 27, 28, 29, 30, 31, 32)
    },
    {
      id: 'v2-support',
      title: 'Keterampilan dan dukungan',
      questions: pick('skills', 1, 3, 7, 8, 9, 10, 11, 12, 13, 14)
    },
    {
      id: 'v2-wellbeing',
      title: 'Perasaan dan kebiasaan',
      questions: pick('wellbeing', 1, 2, 3, 4, 6, 12, 13, 16, 17, 23)
    }
  ]
}

if (typeof module !== 'undefined') {
  module.exports = mentalMappingGroups
  module.exports.original = originalMappingGroups
}
