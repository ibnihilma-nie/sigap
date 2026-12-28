# SIGAP · Ruang Aman, Suara Berarti

SIGAP menghubungkan siswa, Guru BK, keluarga, dan pengelola sekolah. Siswa bisa menggunakan SIGI Chat, Berani Lapor, dan Mental Mapping. Laporan hanya dikirim setelah siswa meninjau dan mengonfirmasinya.

Di [beranda](https://sigap-black.vercel.app/), Sigi melambaikan tangan dan mengedipkan mata. Gunakan tombol jeda di samping ilustrasi untuk menghentikan atau memutar kembali animasi. Sigi tetap diam jika perangkat mengaktifkan pengaturan kurangi gerakan. Foto profil selalu statis.

Di [SIGI Chat](https://sigap-black.vercel.app/#sigi), Sigi mengangguk saat pengguna mulai mengetik. Gerak ini hanya memerlukan peristiwa input. Setelah pesan dikirim, browser memilih ekspresi berdasarkan kata, emoji, dan alur percakapan. Aturan ini bisa salah menangkap maksud pesan. Ekspresi tidak disimpan dan tidak memengaruhi jawaban, penilaian, atau laporan. Saat chat dibuka kembali, ekspresi ditampilkan tanpa memutar ulang gerakan. Pada alur bantuan mendesak, ikon perisai menggantikan maskot. Pilihan **Tampilan Sigi → Jeda animasi Sigi** berlaku untuk chat dan beranda selama halaman tetap terbuka.

## Mode coba tanpa akun

Buka [Coba Premium](https://sigap-black.vercel.app/?coba=siswa#sigi) untuk memilih tampilan Sigi dan melanjutkan percakapan uji. Tombol **Ganti peran** membuka dasbor Siswa, Guru BK, Orang Tua, atau Administrator. Gunakan data rekaan. Coba buat laporan sebagai Siswa, lalu lihat laporan yang sama sebagai Guru BK.

Mode ini menggunakan data sementara di memori halaman. Perubahan hilang saat keluar atau memuat ulang halaman. Mode coba tidak memanggil API akun, mengaktifkan langganan, mengunggah berkas, atau mengirim laporan ke sekolah.

[Tes mandiri](https://sigap-black.vercel.app/#kuesioner) dapat dimulai tanpa akun atau token. Jawaban dan ringkasan hanya ada di tab pengguna. [Coba tes sekolah](https://sigap-black.vercel.app/?coba=siswa#kuesioner) memuat 50 pertanyaan yang sama dari `js/questions.js`. Pilih **Mulai Mental Mapping** dan gunakan rentang nomor untuk berpindah bagian.

Di mode coba, buka [seminar siswa gratis](https://sigap-black.vercel.app/?coba=siswa#seminar) atau [seminar orang tua Premium](https://sigap-black.vercel.app/?coba=keluarga#seminar). Pilih **Detail seminar** untuk mendaftar atau membatalkan pendaftaran. Jadwal dan pendaftaran di mode coba hanya berlaku di tab tersebut.

Bagian [Edukasi](https://sigap-black.vercel.app/#edukasi) memuat tiga video YouTube serta e-modul. Bagian [Founder](https://sigap-black.vercel.app/#founder) menampilkan Khaira, Hilma, Ghaitsa, dan Olivia.

## Produksi di Vercel dan Supabase

Konfigurasi produksi memakai tiga migrasi di `supabase/migrations`, fungsi Supabase `sigap-auth` dan tiga variabel Vercel khusus Production. Pertahankan ketiganya saat melakukan deployment ulang. Kunci administrator Supabase tetap berada di fungsi Supabase.

| Variabel | Kegunaan |
| --- | --- |
| `SUPABASE_URL` | URL proyek Supabase yang menjalankan fungsi autentikasi |
| `SIGAP_DATABASE_URL` | URL Transaction pooler, port 6543, dengan akun database `sigap_app` khusus aplikasi |
| `SIGAP_AUTH_TOKEN` | Rahasia acak 32 byte dalam format heksadesimal huruf kecil untuk komunikasi antarpeladen |

Untuk memasang konfigurasi yang sama pada proyek baru, jalankan seluruh migrasi sesuai urutan. Tetapkan kata sandi acak untuk peran `sigap_app` melalui saluran administratif privat. Masukkan URL pooler berisi kredensial tersebut dan token layanan sebagai **Secret** di Vercel. Saat menerapkan `supabase/functions/sigap-auth/index.ts`, ganti placeholder `SIGAP_AUTH_SHA256` di salinan untuk deployment dengan SHA-256 heksadesimal dari teks token. Fungsi memeriksa token layanan sendiri sehingga pengaturan JWT bawaan untuk fungsi ini saja dinonaktifkan. Jangan memasukkan token ke dalam kode atau Git. Jika memperbarui fungsi, gunakan kembali sidik jari dari fungsi aktif atau rotasi token bersama Vercel.

Untuk membuat akun pengelola awal, tambahkan `SIGAP_ADMIN_PASSWORD` sebagai Secret di Production, minimal 10 karakter. Deploy ulang, buka `/api/state`, lalu masuk sebagai `admin`. Setelah berhasil, hapus variabel sementara itu dan deploy ulang. Tanpa variabel ini siswa tetap bisa mendaftar.

## Alternatif untuk pemasangan baru dengan Vercel Marketplace

Langkah di bagian ini hanya berlaku untuk pemasangan baru yang menggunakan koneksi langsung dan tidak memakai `SIGAP_AUTH_TOKEN`.

Pilih proyek Vercel yang mengelola domain SIGAP, lalu hubungkan [Supabase di Vercel Marketplace](https://vercel.com/marketplace/supabase) untuk lingkungan **Production**. Gunakan satu proyek Supabase khusus SIGAP. Jika sudah ada, gunakan proyek tersebut. Pakai nama variabel bawaan tanpa awalan khusus. Jangan bagikan kunci lewat chat, repositori, atau kode browser.

1. Pastikan direktori utama Vercel adalah akar repositori. `vercel.json` sudah mengatur build, folder situs `dist`, dan rute `/api/*` menuju `api/sigap.js`. Gunakan Node.js 24.
2. Di **Settings → Environment Variables**, periksa keberadaan nama variabel di bawah. Tidak perlu menyalin isinya jika sinkronisasi Marketplace sudah aktif. Gunakan proyek terpisah untuk Preview jika melakukan uji coba.
3. Tambahkan `SIGAP_ADMIN_PASSWORD` sebagai rahasia Production yang unik dan panjang, minimal 10 karakter. Variabel ini membuat akun `admin` saat API pertama kali diakses. Tanpanya siswa tetap bisa mendaftar, tetapi belum ada pengelola awal.
4. Buka **Deployments** dan pilih **Redeploy** pada versi terbaru dari `main`. Setelah status Ready, buka `/api/state` di domain SIGAP. Respons JSON berisi `user`, `partners`, dan `today` berarti database merespons. Coba daftar satu akun uji siswa, keluar, lalu masuk kembali. Pastikan fitur chat dan dasbor berfungsi sebelum mengundang sekolah.
5. Setelah akun admin berhasil diuji, hapus `SIGAP_ADMIN_PASSWORD` dari Vercel dan deploy ulang. Akun yang sudah tersimpan tidak dihapus. Jangan menggunakan kata sandi database sebagai kata sandi admin.

| Variabel server | Penggunaan |
| --- | --- |
| `POSTGRES_URL` | Koneksi PostgreSQL Supabase. Untuk koneksi manual gunakan **Connect → Transaction pooler**, port 6543, dengan kata sandi yang di-URL-encode. `SIGAP_DATABASE_URL` dapat digunakan sebagai pengganti khusus proyek. |
| `SUPABASE_URL` | URL proyek yang sama dengan database |
| `SUPABASE_SECRET_KEY` | Kunci rahasia server. Integrasi lama dapat memakai `SUPABASE_SERVICE_ROLE_KEY`. Kunci publik saja tidak cukup. |
| `SIGAP_ADMIN_PASSWORD` | Membuat akun pengelola pertama satu kali |
| `SIGAP_POSTGRES_CA` | Opsional untuk koneksi yang memerlukan sertifikat CA PostgreSQL khusus. Verifikasi TLS tetap aktif. |

### Data dan autentikasi

Saat API pertama kali dibuka dengan kredensial yang benar, server membuat tabel dalam skema privat `sigap`. Jika koneksi dibatasi, pengelola database dapat menjalankan migrasi skema dasar dan migrasi `seminar_audience` di direktori `supabase/migrations` dengan pemilik tabel yang sama. Tabel memiliki RLS aktif dan tidak dibuka ke Data API. Tidak ada kredensial database atau kunci Supabase dalam file statis.

- Supabase Auth memverifikasi kata sandi. Agar pengguna tetap masuk dengan nama pengguna, setiap akun memperoleh pengenal internal acak di domain cadangan `accounts.example.com`. Alamat ini hanya dipakai untuk autentikasi. Pemulihan lewat email pribadi tidak tersedia. Peran berasal dari tabel privat. Sesi aplikasi menggunakan cookie HttpOnly yang berlaku delapan jam.
- PostgreSQL menyimpan keanggotaan, sesi, riwayat chat, laporan, materi, lampiran, jadwal, dan ringkasan yang dibagikan. PDF serta bukti disimpan sebagai data biner privat dalam database dengan batas 5 MiB. Berkas besar diunggah dalam dua permintaan menggunakan tiket satu kali yang berlaku sepuluh menit. Aplikasi membersihkan bagian kedaluwarsa pada permintaan tulis berikutnya.
- Basis data SQLite untuk pengembangan lokal tetap terpisah. Penerapan ini tidak memindahkan akun atau laporan dari berkas lokal. Jika server produksi gagal terhubung, aplikasi tidak beralih ke penyimpanan sementara.
- Gunakan data uji sampai sekolah meninjau persetujuan, retensi, prosedur pelaporan, dan hak akses. Jangan memasukkan data siswa asli ke lingkungan Preview.

### Jika ada masalah

| Gejala | Pemeriksaan |
| --- | --- |
| `/api/state` mengembalikan 404 | Pastikan versi terbaru di `main` dipakai dan Root Directory mengarah ke folder berisi `vercel.json`. Periksa apakah Vercel mendeteksi fungsi `api/sigap.js`. |
| Koneksi Supabase belum disiapkan | Pastikan nama variabel server benar dan berlaku untuk Production, lalu deploy ulang. |
| Server belum siap | Periksa log fungsi Vercel, status proyek Supabase, URL pooler, TLS, dan izin skema. Jangan menyalin kredensial ke laporan masalah. |
| Registrasi atau masuk gagal | Periksa Supabase Auth dan konfigurasi email/password. Coba nama pengguna unik dan kata sandi kuat. |

## Menjalankan SIGAP secara lokal

Gunakan **Node.js 24.x** dari folder proyek dan jalankan `npm ci`. Untuk pengembangan lokal, server memakai SQLite bawaan. Untuk menguji koneksi Supabase lokal, gunakan kredensial proyek pengujian dan `SIGAP_USE_SUPABASE=1`. Membuka `index.html` saja tidak menjalankan API.


1. Buat berkas `.env` di sebelah `package.json`. Isi `SIGAP_ADMIN_PASSWORD` dengan kata sandi unik yang panjang, minimal 10 karakter. Jangan masukkan berkas itu ke Git.
2. Jalankan `npm start`.
3. Buka [SIGAP lokal](http://127.0.0.1:3000/). Pilih **Masuk** dengan nama pengguna `admin` dan kata sandi tadi.
4. Setelah akun admin terbentuk, nilai `SIGAP_ADMIN_PASSWORD` dapat dihapus dari lingkungan. Mengubahnya tidak mengganti kata sandi akun yang sudah dibuat. Tanpa nilai awal itu, pendaftaran publik tetap tersedia dan tidak ada admin bawaan.

| Variabel | Fungsi |
| --- | --- |
| `SIGAP_ADMIN_PASSWORD` | Membuat admin pertama pada basis data baru |
| `SIGAP_DB` | Lokasi SQLite, bawaan `data/sigap.sqlite` |
| `HOST` dan `PORT` | Alamat dengar, bawaan `127.0.0.1` dan `3000` |
| `SIGAP_ORIGIN` | Origin publik persis dengan skema dan tanpa garis miring akhir. Untuk HTTPS di balik reverse proxy, isi agar pemeriksaan origin sesuai dan cookie memakai Secure |

## Mengaktifkan sekolah

1. Perwakilan sekolah membuka **Mitra → Bergabung sebagai mitra** dan memilih Gratis atau Premium. Pengelola menerima pengajuan di **Sekolah Mitra**.
2. Pengelola memeriksa identitas sekolah dan kontak secara terpisah. Untuk Premium, verifikasi pembayaran dilakukan secara manual. Pilih **Aktifkan Gratis** atau **Aktifkan Premium**. Nama dan kota tampil di beranda hanya untuk pelanggan Premium aktif yang mengizinkan publikasi.
3. Sampaikan **undangan Guru BK** melalui kanal pribadi kepada guru terverifikasi. Kode ini hanya dapat dipakai sekali. Pengelola bisa membuat undangan baru untuk guru lain.
4. Guru mendaftar sebagai **Guru BK** dengan undangan tersebut. Bagikan **kode sekolah** dari dasbor BK kepada siswa dan keluarga yang berhak. Mereka bisa memasukkannya saat mendaftar atau di **Profil**.
5. Untuk mencoba beberapa akun sekaligus, gunakan profil browser terpisah. Semua tab dari profil yang sama memakai satu sesi. Sesi berlaku delapan jam. Keluar setelah selesai.

## Akses sekolah

| Fitur | Gratis | Premium |
| --- | --- | --- |
| SIGI Chat | Satu percakapan aktif | Buka kembali hingga 20 percakapan terakhir |
| Batas per obrolan | 100 pesan terbaru | 100 pesan terbaru |
| Tampilan Sigi | Otomatis dan Klasik | Tambahan pilihan Daun, Senja, dan Laut |
| Berani Lapor, bantuan segera, tindak lanjut, materi, konsultasi, dan Mental Mapping | Tersedia sesuai peran | Tersedia sesuai peran |
| Seminar siswa | Gratis bagi siswa di sekolah terhubung | Termasuk |
| Seminar orang tua | Tidak tersedia | Tersedia untuk akun keluarga di sekolah terhubung |
| Biaya | Tanpa biaya | Berdasarkan penawaran sekolah |

Guru BK pada paket Gratis dapat mengajukan peningkatan dari menu **Paket**. Tidak ada pembayaran otomatis, pengiriman email, atau notifikasi eksternal. Pengelola mengatur status paket di dasbor admin.

## Alur utama

- **SIGI Chat** terbuka untuk tamu dari halaman depan. Tamu hanya menyimpan pesan di tab. Akun siswa dan keluarga menyimpan obrolan di server. Pengenalan maksud memakai aturan keselamatan, pencocokan kata, dan klasifikasi lokal dari kedekatan kalimat. Respons terpandu dapat keliru. Sigi tidak memakai model generatif atau meneruskan percakapan ke layanan AI luar.
- **Berani Lapor** memerlukan akun siswa yang terhubung ke sekolah dengan Guru BK aktif. Jika siswa memilih jalur saksi, peran terisi otomatis dan bisa diubah. Pesan chat tidak disalin. Guru BK dapat mengubah status, mengirim catatan, dan menjadwalkan konseling. Siswa melihat pembaruan lewat **Status Laporan** dan **Pendampingan**.
- **Ruang Belajar** memuat tiga e-modul dari [folder Google Drive](https://drive.google.com/drive/folders/1LLAVTalEa-9WA2ckpzxyLNfMbw4Thh3f?usp=sharing). Akses bergantung pada izin Drive. Guru BK dapat mengunggah PDF hingga 5 MB, menambahkan tautan video YouTube, dan menerbitkan seminar melalui **Ruang Belajar → Tambah seminar**. Pilih peserta, isi tanggal dan informasi kegiatan, lalu simpan. Setiap peserta hanya bisa mengikuti seminar untuk perannya di sekolahnya.
- **Keluarga** bisa membuka panduan dan mengajukan konsultasi. Guru BK mengonfirmasi lewat **Pendampingan**. Portal ini tidak memuat laporan atau chat anak.

## Mental Mapping

Guru BK memilih satu atau beberapa kelompok, tanggal mulai dan tanggal akhir berdasarkan WIB. Satu sekolah memiliki satu jadwal berjalan. Mengganti jadwal menutup akses ke sesi sekolah sebelumnya. Pengingat H-3 muncul di dasbor dan notifikasi saat siswa membuka SIGAP tiga hari sebelum tes.

Versi ringkas untuk refleksi berisi 50 butir dari 86 pertanyaan awal. Redaksi dan opsi jawaban tetap mengikuti sumber di `js/questions.js`. Pertanyaan yang berulang serta rincian tentang siapa, jumlah siswa, dan waktu kejadian tidak ditanyakan lagi. Guru BK bisa memilih sebagian dari lima bagian untuk jadwal baru. Jadwal yang dibuat sebelum revisi tetap menggunakan bagian yang dipilih saat itu.

| Nomor | Bagian | Butir dari daftar awal |
| --- | --- | --- |
| 1–10 | Pengalamanmu di sekolah | Pengalaman di sekolah 2–11 |
| 11–20 | Saat menjadi saksi | Pengalaman di sekolah 12 dan 16–21, Perundungan dan respons teman 15, Keterampilan sosial dan dukungan 5–6 |
| 21–30 | Sikapmu terhadap teman | Pengalaman di sekolah 23–32 |
| 31–40 | Keterampilan dan dukungan | Keterampilan sosial dan dukungan 1, 3 dan 7–14 |
| 41–50 | Perasaan dan kebiasaan | Perasaan dan kebiasaan sehari-hari 1–4, 6, 12–13, 16–17 dan 23 |

Setiap pertanyaan menampilkan opsi aslinya. Butir pengalaman memakai lima tingkat frekuensi atau jawaban Ya, Tidak, dan Tidak yakin. Nomor 10 dan 30 menyediakan isian tambahan opsional. Butir respons, keterampilan, dan kebiasaan memakai empat pilihan dari Tidak Pernah hingga Selalu. Penggunaan skala ini untuk keterampilan dan kebiasaan masih perlu ditinjau bersama Guru BK.

Selama jadwal aktif, siswa yang terhubung ke sekolahnya langsung memulai tes sekolah tanpa token. Sistem mencatat pembukaan dan penyelesaian tes sekolah. Di luar jadwal atau setelah tes sekolah selesai, siswa dapat memulai tes mandiri dengan 50 pertanyaan. Tes mandiri tidak tercatat di sekolah. Jawaban terperinci berada dalam memori tab dan dihapus setelah penyelesaian. Pertanyaan boleh dilewati. Satu jawaban yang mengindikasikan pengalaman, kesaksian, atau perilaku terhadap teman dapat memunculkan saran dukungan. Jawaban tentang membantu teman, ketidakpastian, atau isian bebas tidak dipakai untuk menyimpulkan peran. Tidak ada ambang skor klinis atau diagnosis. Pada tes sekolah, siswa bisa meninjau dan memilih mengirim ringkasan dengan nama akun kepada BK.

## Pengujian

Jalankan `npm test`. Tes memakai server HTTP lokal, SQLite dan PostgreSQL melalui PGlite, klien Supabase dengan respons Auth tiruan, dan DOM tiruan. Tes tidak mengakses proyek Supabase produksi. Cakupannya meliputi izin peran dan sekolah, penyimpanan setelah server dimulai ulang, tes sekolah tanpa token, chat, laporan, berkas, akses seminar berdasarkan paket, dan konsultasi. Untuk pengujian antarmuka, periksa navigasi, formulir, serta keterbacaan di layar ponsel dan desktop dengan data uji.

## Sebelum penggunaan dengan data siswa

Gunakan HTTPS. Isi laporan, lampiran, percakapan, dan data kontak tidak dienkripsi di tingkat aplikasi. Jika memakai server SQLite mandiri, pastikan volumenya persisten. Batasi akses ke server dan berkas cadangan. Penyembunyian nama berlaku untuk tampilan BK. Akun tetap terhubung ke laporan pada server dan lampiran bisa mengungkap identitas.

Siapkan verifikasi anggota sekolah, persetujuan dan prosedur perlindungan anak, kebijakan retensi dan penghapusan data, pemindaian berkas, pencadangan, pemulihan akun, dan alur respons petugas. Tinjau instrumen serta skala dengan Guru BK sebelum pemakaian. SIGAP tidak memanggil petugas darurat. Jika ada ancaman langsung, cari orang dewasa tepercaya dan gunakan kanal darurat resmi.

## Aset dan referensi

Ilustrasi Sigi dan sekolah berasal dari proyek SIGAP. Inter dan Poppins menggunakan SIL Open Font License. Ikon dari Lucide. Lisensi pihak ketiga tersedia di `assets/`.

- [SAPA 129 KemenPPPA](https://laporsapa129.kemenpppa.go.id/)
- [Call Center Polri](https://www.polri.go.id/kontak/call-center-110)
- [Panduan perundungan digital UNICEF Indonesia](https://www.unicef.org/indonesia/id/child-protection/apa-itu-cyberbullying)
- [Film pendek Langit Tak Selamanya Abu-Abu](https://www.youtube.com/watch?v=NhFZfIh5mZ4)
