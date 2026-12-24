# SIGAP · Ruang Aman, Suara Berarti

Prototipe web berbahasa Indonesia untuk mengenali perundungan di SMP, mencoba percakapan dengan Sigi, dan mempelajari alur pendampingan bersama Guru BK dan keluarga.

> **Gunakan cerita dan data rekaan.** Semua peran bisa dibuka oleh orang yang memegang tab ini. SIGAP tidak mengirim laporan ke sekolah, tidak menghubungi layanan darurat, dan tidak menyediakan konseling langsung. Jika ada bahaya nyata, segera cari orang dewasa tepercaya di tempat yang aman.

## Menjalankan website

1. Unduh repositori lewat **Code → Download ZIP** dan ekstrak, atau klon dengan `git clone https://github.com/ibnihilma-nie/sigap.git`.
2. Buka `index.html` di Chrome, Edge, Safari, atau Firefox versi baru. Pertahankan folder aset, gaya, dan skrip di samping berkas HTML.
3. Pilih **Masuk** untuk membuka akun contoh atau **Cari Bantuan** untuk langsung bertemu Sigi. Pada layar kecil, gunakan menu di kiri atas dasbor untuk berpindah peran.

Tidak perlu instalasi paket, kunci API, atau server basis data. Alternatif untuk pengembangan lokal adalah menjalankan `python -m http.server 8000` dari direktori repositori, lalu membuka [localhost](http://localhost:8000/). Aset dan font tersedia secara lokal. Video dan situs rujukan memerlukan internet.

## Skenario presentasi

Gunakan satu tab tanpa memuat ulang halaman.

1. Pilih **Siswa → Mulai Cerita dengan Sigi → Aku mengalami perundungan → Ya, aku aman → Ejekan atau julukan**. Cabang **Tidak, aku terancam** menampilkan arahan untuk mencari bantuan segera.
2. Klik **Coba buat laporan**. Gunakan contoh cerita “Saat istirahat, teman-teman memanggilku dengan julukan yang tidak kusukai.” Pilih lokasi rekaan, lewati lampiran, tentukan keamanan, lalu pilih **Sembunyikan nama di dasbor BK**.
3. Tinjau dan konfirmasikan laporan simulasi. Catat kode baru. Kode pertama setelah reset adalah **SL-0428**.
4. Pilih **Ganti peran → Guru BK**. Buka laporan yang sama. Ubah status, isi pesan dan tanggal konseling, lalu simpan.
5. Kembali ke **Siswa → Status Laporan**. Periksa riwayat dan buka **Pendampingan**.
6. Coba **Orang Tua → Konsultasi**, kemudian konfirmasi permintaan di **Guru BK → Pendampingan**. Pilih **Akhiri sesi** di menu akun untuk mereset seluruh demo.

## Cakupan fitur

| Peran | Fitur |
| --- | --- |
| Siswa | Profil rekaan, materi, video, seminar, refleksi sukarela, chat Sigi, laporan tujuh langkah, riwayat, catatan pribadi, dan jadwal |
| Guru BK | Filter laporan, indikator keamanan, pesan tindak lanjut, jadwal, diskusi rujukan psikolog, ringkasan refleksi yang dibagikan, dan konsultasi keluarga |
| Orang tua | Panduan percakapan, seminar, Sigi, dan permintaan konsultasi |
| Administrator | Tambah atau nonaktifkan data contoh sekolah, akun dan materi. Akun tambahan hanya untuk simulasi pengelolaan. |

## Cara kerja dan batas privasi

- Sigi memakai pohon percakapan dan pencocokan kata kunci sederhana. Sigi dapat keliru memahami teks, tidak menilai kondisi klinis, dan tidak memanggil bantuan. Pesan chat tidak disalin otomatis ke laporan.
- Data interaksi disimpan di memori halaman. Berganti peran menghapus chat, catatan pribadi, jawaban refleksi, dan draf laporan. Laporan yang sudah dikonfirmasi dan ringkasan yang dibagikan tetap ada sampai halaman dimuat ulang atau sesi diakhiri.
- Opsi sembunyikan nama hanya mengubah tampilan. Cerita dan nama lampiran tetap terlihat. Konten berkas tidak dibaca, disimpan, atau diunggah. Pengguna dapat memilih nama rekaan dari daftar.
- Pemisahan layar merupakan simulasi. Tidak tersedia autentikasi, otorisasi sisi server, penyimpanan permanen, AI generatif, atau notifikasi keluar. Jangan gunakan prototipe ini untuk laporan siswa sungguhan.
- Sebelum penggunaan operasional, sekolah perlu menyusun prosedur perlindungan dan respons bersama petugas, meninjau persetujuan serta pengelolaan data anak, dan menyiapkan layanan autentikasi, pembatasan akses, serta pengamanan data.

## Struktur kode

| Lokasi | Isi |
| --- | --- |
| `index.html` | Kerangka dan urutan pemuatan skrip tanpa proses build |
| `styles/` | Tampilan halaman depan, portal, dan aturan responsif |
| `js/core.js`, `js/app.js` | Data sesi, navigasi, dialog, dan pergantian peran |
| `js/home.js`, `js/content.js` | Halaman depan, akun demo, materi dan pertanyaan |
| `js/sigi.js` | Alur percakapan dan interpretasi teks |
| `js/student.js`, `js/reports.js` | Dasbor, refleksi, pelaporan, pelacakan, dan konseling |
| `js/portals.js` | Tampilan Guru BK, keluarga, dan administrator |
| `assets/`, `js/icons.js` | Logo perisai, ilustrasi, font, ikon dan lisensi |
| `tests/flows.test.cjs` | Pengujian logika dan kelengkapan aset dengan Node.js |

## Pengujian

Jalankan `node --test tests/flows.test.cjs` menggunakan Node.js 20 atau lebih baru. Pengujian menggunakan lingkungan DOM tiruan. Untuk pemeriksaan visual, jalankan skenario presentasi di browser desktop dan ponsel.

## Aset dan rujukan

Ilustrasi Sigi dan sekolah berasal dari referensi visual proyek SIGAP. Inter dan Poppins memakai SIL Open Font License. Ikon berasal dari Lucide. Salinan lisensi pihak ketiga tersedia di folder `assets`.

- [SAPA 129 KemenPPPA](https://laporsapa129.kemenpppa.go.id/)
- [Call Center Polri](https://www.polri.go.id/kontak/call-center-110)
- [Panduan perundungan digital UNICEF Indonesia](https://www.unicef.org/indonesia/id/child-protection/apa-itu-cyberbullying)
- [Film pendek Langit Tak Selamanya Abu-Abu](https://www.youtube.com/watch?v=NhFZfIh5mZ4)

