'use strict'
const programs=[
  ['SIGI Chat','Ceritakan yang kamu alami atau saksikan. Sigi membantumu memilih langkah berikutnya.','sigi','Mulai SIGI Chat','MessagesSquare','Pilih situasimu atau tulis pesan singkat. Kamu yang memutuskan apakah ingin melapor.'],
  ['Berani Lapor','Sampaikan kejadian ke Guru BK dan pantau tindak lanjutnya.','lapor','Buat laporan','Megaphone','Kamu bisa menyembunyikan nama akun dari tampilan Guru BK. Periksa isi laporan sebelum mengirim.'],
  ['Mental Mapping','Kenali perasaan, pertemanan, dan dukungan yang kamu butuhkan.','kuesioner','Buka Mental Mapping','ClipboardCheck','Mulai tes mandiri kapan saja atau ikuti jadwal sekolah. Kamu boleh melewati pertanyaan yang membuatmu tidak nyaman.']
]
const faq=[
  ['Aku belum siap melapor. Boleh cerita dulu?','Boleh. Pilih “Aku ingin bercerita” di SIGI Chat. Percakapan tidak otomatis dijadikan laporan.'],
  ['Bagaimana aku bisa membantu teman?','Dengarkan tanpa memaksa, jaga ceritanya, dan tawarkan untuk menemani temanmu bicara dengan guru. Jika ada bahaya, cari bantuan segera.'],
  ['Siapa yang dapat melihat laporan?','Kamu dan Guru BK di sekolahmu. Kamu bisa menyembunyikan nama akun di dasbor BK. Hindari detail yang mengungkap identitas di dalam cerita dan lampiran.'],
  ['Apa yang perlu disiapkan untuk Mental Mapping?','Langsung pilih Mulai Mental Mapping untuk tes mandiri. Jika Guru BK menjadwalkan tes, masuk dengan akun siswa yang terhubung ke sekolah. Kamu boleh melewati pertanyaan.'],
  ['Apakah ada biaya untuk melapor?','Tidak. Berani Lapor, bantuan segera, dan tindak lanjut Guru BK tetap tersedia tanpa biaya.']
]
const baseModules=[
  {title:'Berani Bilang “Nggak”',type:'Modul',symbol:'Hand',meta:'PDF · Google Drive',body:['Belajar menolak ajakan yang membuatmu tidak nyaman sambil menjaga pertemanan.','Ada panduan komunikasi asertif dan cara orang tua mendampingi remaja.'],url:'https://drive.google.com/file/d/1Qq1soOk4-rELiepzn5sm99UFcC4WhRVq/view?usp=drivesdk',source:'Buka e-modul PDF'},
  {title:'Bukan Baperan',type:'Modul',symbol:'Heart',meta:'PDF · Google Drive',body:['Kenali pesan di balik rasa marah, cemas, dan sedih. Pelajari cara menenangkan pikiran sebelum tidur.'],url:'https://drive.google.com/file/d/1VzcVEKnxTB6OJVapyj7HHeKi-wK7tt6S/view?usp=drivesdk',source:'Buka e-modul PDF'},
  {title:'Layar Aman, Hati Tenang',type:'Modul',symbol:'MonitorCheck',meta:'PDF · Google Drive',body:['Pahami batas bercanda di internet dan apa yang bisa kamu lakukan saat menerima pesan menyakitkan.'],url:'https://drive.google.com/file/d/1vT4csBj1K7VvXe1mavKyl0ACwD5jh14w/view?usp=drivesdk',source:'Buka e-modul PDF'},
  {title:'Bercanda atau merundung?',type:'Modul',symbol:'BookOpen',meta:'3 menit',body:[
    'Saat istirahat, seorang teman terus memakai julukan yang sudah kamu minta untuk dihentikan. Teman lain ikut tertawa. Bagaimana kalau kamu merasa terluka?',
    'Candaan yang menyenangkan memberi ruang untuk berkata cukup. Jika ada yang keberatan, berhenti dan dengarkan. Menyakiti orang secara berulang ketika ia sulit membela diri merupakan ciri perundungan.',
    'Kamu boleh mencari bantuan sejak kejadian pertama, termasuk saat masih ragu menyebutnya perundungan. Coba ceritakan apa yang terjadi dan dukungan apa yang kamu butuhkan kepada guru yang kamu percaya.']},
  {title:'Menemani teman tanpa ikut menyebarkan',type:'Modul',symbol:'HandHeart',meta:'2 menit',body:[
    'Sebuah video yang mempermalukan temanmu beredar di grup kelas. Kamu bisa mulai dengan tidak meneruskan video atau menambahkan komentar yang menyakitkan.',
    'Hubungi temanmu secara pribadi. Coba katakan, “Aku lihat yang terjadi tadi. Kamu mau ditemani bicara dengan guru?” Dengarkan jawabannya tanpa menyalahkan.',
    'Jika situasinya berbahaya, jangan menghadapi pelaku sendirian. Cari bantuan orang dewasa segera.']},
  {title:'Lebih aman di ruang digital',type:'Modul',symbol:'MonitorCheck',meta:'3 menit',body:[
    'Keluar sejenak dari percakapan yang membuatmu tertekan. Kamu tidak wajib langsung membalas pesan.',
    'Jika aman, catat waktu dan platform tempat kejadian. Gunakan fitur blokir atau laporkan di aplikasi tersebut. Jangan menyimpan atau menyebarkan foto intim orang lain.',
    'Minta orang dewasa yang kamu percaya untuk menemanimu mengambil langkah berikutnya. Kamu bisa memulai dengan menunjukkan pesan yang membuatmu tidak nyaman.'],url:'https://www.unicef.org/indonesia/id/child-protection/apa-itu-cyberbullying',source:'Baca panduan UNICEF Indonesia'},
  {title:'Langit Tak Selamanya Abu-Abu',channel:'Cerdas Berkarakter Kemendikdasmen RI',type:'Video',symbol:'CirclePlay',meta:'Film pendek',body:['Simak kisah tentang dampak perilaku di lingkungan sekolah. Saat menonton, pikirkan satu hal yang bisa dilakukan teman sekelas agar keadaan lebih aman.','Video dari Cerdas Berkarakter ditayangkan di YouTube. Tautan membuka tab baru.'],url:'https://www.youtube.com/watch?v=NhFZfIh5mZ4',source:'Tonton di YouTube'},
  {title:'Riri dan kisah perundungan',type:'Video',symbol:'CirclePlay',meta:'Perundungan',channel:'Cerdas Berkarakter Kemendikdasmen RI',body:['Ikuti kisah Okto dan teman-temannya. Kalau kamu berada di kelas mereka, bagaimana kamu akan membantu?'],url:'https://www.youtube.com/watch?v=rRFKxtMd--E',source:'Tonton di YouTube'},
  {title:'Mengelola emosi',type:'Video',symbol:'CirclePlay',meta:'Psikologi remaja',channel:'Ayo Sehat Kementerian Kesehatan RI',body:['Kenali apa yang kamu rasakan dan pilih orang yang bisa kamu ajak bicara saat emosi terasa berat.'],url:'https://www.youtube.com/watch?v=StHporHcrbo',source:'Tonton di YouTube'},
].map((m,i)=>({...m,id:'base-'+i}))
let modules=baseModules
const familyGuide=[
  ['Mulai tanpa menginterogasi','Pilih waktu tenang dan tempat yang nyaman. “Aku perhatikan kamu kelihatan cemas setelah sekolah. Mau ditemani atau mau cerita dulu?” Beri anak kesempatan memilih.'],
  ['Ketika anak bercerita','Ucapkan terima kasih, dengarkan tanpa menyalahkan, dan tanyakan apa yang dibutuhkan agar ia merasa lebih aman. Jelaskan kepada siapa Anda akan meminta bantuan dan alasannya.'],
  ['Ketika anak menyakiti teman','Ajak anak menjelaskan tindakannya. Bahas dampaknya, sepakati perilaku yang harus berhenti, dan koordinasikan dukungan dengan Guru BK. Hindari memaksa pihak lain bertemu atau memaafkan.']
]
const external=(url,label)=>`<a class="inline" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ${icon('ExternalLink',16)}</a>`
function accordion(rows){return rows.map(([q,a])=>`<details><summary>${esc(q)} ${icon('ChevronDown')}</summary><p>${esc(a)}</p></details>`).join('')}

