'use strict'
const programs=[
  ['Before Bullying','Kenali, pahami, dan cegah perundungan sejak dini.','belajar','Mulai belajar','Sprout','Belajar mengenali ejekan dan pengucilan lewat contoh di kelas atau grup chat. Kalau mau, kamu juga bisa mengisi kuesioner singkat tentang pengalamanmu di sekolah.'],
  ['During Bullying','Bercerita, melapor, dan dapatkan pendampingan yang aman.','sigi','Cerita dengan Sigi','Shield','Mulai dari pertanyaan sederhana bersama Sigi, atau langsung coba buat laporan untuk Guru BK. Kamu bisa berhenti kapan saja. Saat terancam, cari bantuan orang dewasa sekarang.'],
  ['After Bullying','Temukan dukungan untuk pulih dan kembali merasa aman.','pendampingan','Lihat pendampingan','Heart','Lihat contoh jadwal konseling, catat hal yang ingin kamu sampaikan, dan pelajari kapan sekolah bisa membantu mengatur rujukan ke psikolog.']
]
const faq=[
  ['Aku belum siap melapor. Boleh cerita dulu?','Boleh. Coba pilih “Aku ingin bercerita” di Chatbot Sigi. Percakapan tidak otomatis dijadikan laporan. Untuk bantuan nyata, temui orang dewasa tepercaya.'],
  ['Apakah aku bisa membantu teman yang dirundung?','Ya. Dengarkan tanpa memaksa, jangan menyebarkan ceritanya, dan tawarkan untuk menemani temanmu bicara dengan guru. Jika ada bahaya, cari bantuan segera.'],
  ['Siapa yang dapat melihat laporan?','Di demo ini, laporan latihan terlihat di dasbor siswa dan Guru BK pada tab yang sama. Siapa pun yang memakai tab itu dapat berganti peran. Gunakan data rekaan saja.'],
  ['Apakah kuesionernya wajib?','Tidak. Kamu bisa melewati pertanyaan atau keluar kapan saja. Jawaban hanya untuk refleksi awal dan tidak menentukan diagnosis atau memberi label.'],
  ['Apakah ada biaya untuk melapor?','Tidak. Seluruh fitur simulasi SIGAP dapat dicoba tanpa biaya.']
]
const modules=[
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
  {title:'Langit Tak Selamanya Abu-Abu',type:'Video',symbol:'CirclePlay',meta:'Film pendek',body:['Simak kisah tentang dampak perilaku di lingkungan sekolah. Saat menonton, pikirkan satu hal yang bisa dilakukan teman sekelas agar keadaan lebih aman.','Video dari Cerdas Berkarakter ditayangkan di YouTube. Tautan membuka tab baru.'],url:'https://www.youtube.com/watch?v=NhFZfIh5mZ4',source:'Tonton di YouTube'},
  {title:'Teman yang berani peduli',type:'Seminar',symbol:'CalendarDays',meta:'18 Januari 2027 • 09.00 WIB',body:['Lokakarya untuk kelas VII–IX di aula sekolah. Coba latihan mendengarkan dan bantu teman memilih orang dewasa yang tepercaya.','Acara dan pendaftaran ini hanya contoh.']}
]
const familyGuide=[
  ['Mulai tanpa menginterogasi','Pilih waktu tenang dan tempat yang nyaman. “Aku perhatikan kamu kelihatan cemas setelah sekolah. Mau ditemani atau mau cerita dulu?” Beri anak kesempatan memilih.'],
  ['Ketika anak bercerita','Ucapkan terima kasih, dengarkan tanpa menyalahkan, dan tanyakan apa yang dibutuhkan agar ia merasa lebih aman. Jelaskan kepada siapa Anda akan meminta bantuan dan alasannya.'],
  ['Ketika anak menyakiti teman','Ajak anak menjelaskan tindakannya. Bahas dampaknya, sepakati perilaku yang harus berhenti, dan koordinasikan dukungan dengan Guru BK. Hindari memaksa pihak lain bertemu atau memaafkan.']
]
const questions=[
  ['Selama dua minggu terakhir, seberapa sering kamu merasa tidak nyaman karena ejekan teman?', ['Tidak pernah','Sekali','Beberapa kali','Hampir setiap hari']],
  ['Pernahkah kamu melihat teman sengaja dikucilkan atau dipermalukan akhir-akhir ini?', ['Belum pernah','Pernah','Aku kurang yakin']],
  ['Pernahkah kamu ikut menertawakan seseorang meski ia terlihat tidak nyaman?', ['Tidak pernah','Pernah','Aku kurang yakin']],
  ['Apakah ada orang dewasa yang bisa kamu ajak bicara jika butuh bantuan?', ['Ada','Belum ada','Aku belum yakin']]
]
const schools=[{name:'SMP Tunas Pagi',city:'Depok',active:true},{name:'SMP Bintang Timur',city:'Bogor',active:true}]
const accounts=[{name:'Bu Rini',role:'bk',active:true},{name:'Adit',role:'siswa',active:true},{name:'Pak Dani',role:'keluarga',active:true}]
const external=(url,label)=>`<a class="inline" href="${url}" target="_blank" rel="noopener noreferrer">${esc(label)} ${icon('ExternalLink',16)}</a>`
function accordion(rows){return rows.map(([q,a])=>`<details><summary>${esc(q)} ${icon('ChevronDown')}</summary><p>${esc(a)}</p></details>`).join('')}

