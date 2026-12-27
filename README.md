# SIGAP · Ruang Aman, Suara Berarti

SIGAP menghubungkan siswa, Guru BK, keluarga, dan pengelola sekolah. Siswa bisa menggunakan SIGI Chat, Berani Lapor, dan Mental Mapping. Laporan hanya dikirim setelah siswa meninjau dan mengonfirmasinya.

## Menjalankan SIGAP

Gunakan **Node.js 24** dengan SQLite bawaan. Jalankan dari folder proyek. Aplikasi membutuhkan server Node dan penyimpanan persisten. Membuka `index.html` atau memakai GitHub Pages saja tidak menjalankan API.

1. Buat berkas `.env` di sebelah `package.json`. Isi `SIGAP_ADMIN_PASSWORD` dengan kata sandi unik yang panjang, minimal 10 karakter. Jangan masukkan berkas itu ke Git.
2. Jalankan `npm start`. Tidak perlu memasang dependensi.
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
| Biaya | Tanpa biaya | Berdasarkan penawaran sekolah |

Guru BK pada paket Gratis dapat mengajukan peningkatan dari menu **Paket**. Tidak ada pembayaran otomatis, pengiriman email, atau notifikasi eksternal. Pengelola mengatur status paket di dasbor admin.

## Alur utama

- **SIGI Chat** terbuka untuk tamu dari halaman depan. Tamu hanya menyimpan pesan di tab. Akun siswa dan keluarga menyimpan obrolan di server. Pengenalan maksud memakai aturan keselamatan, pencocokan kata, dan klasifikasi lokal dari kedekatan kalimat. Respons terpandu dapat keliru. Sigi tidak memakai model generatif atau meneruskan percakapan ke layanan AI luar.
- **Berani Lapor** memerlukan akun siswa yang terhubung ke sekolah dengan Guru BK aktif. Jika siswa memilih jalur saksi, peran terisi otomatis dan bisa diubah. Pesan chat tidak disalin. Guru BK dapat mengubah status, mengirim catatan, dan menjadwalkan konseling. Siswa melihat pembaruan lewat **Status Laporan** dan **Pendampingan**.
- **Ruang Belajar** memuat tiga e-modul dari [folder Google Drive](https://drive.google.com/drive/folders/1LLAVTalEa-9WA2ckpzxyLNfMbw4Thh3f?usp=sharing). Akses bergantung pada izin Drive. Guru BK dapat mengunggah PDF hingga 5 MB, menambahkan tautan video YouTube, dan menerbitkan seminar untuk sekolahnya.
- **Keluarga** bisa membuka panduan dan mengajukan konsultasi. Guru BK mengonfirmasi lewat **Pendampingan**. Portal ini tidak memuat laporan atau chat anak.

## Mental Mapping

Guru BK memilih satu atau beberapa kelompok, tanggal mulai dan tanggal akhir berdasarkan WIB. Satu sekolah memiliki satu jadwal berjalan. Mengganti jadwal menghasilkan token baru dan menutup akses ke sesi lama. Pengingat H-3 muncul di dasbor dan notifikasi saat siswa membuka SIGAP tiga hari sebelum tes.

| Kelompok | Butir | Bentuk jawaban |
| --- | ---: | --- |
| Pengalaman di sekolah | 32 | Lima pilihan frekuensi, pertanyaan pembuka, jumlah, dan isian sesuai konteks |
| Perundungan dan respons teman | 15 | Tidak Pernah, Jarang, Sering, Selalu |
| Keterampilan sosial dan dukungan | 14 | Empat pilihan frekuensi yang sama, sementara |
| Perasaan dan kebiasaan sehari-hari | 25 | Empat pilihan frekuensi yang sama, sementara |

Siswa menggunakan **token tes** dari guru selama jadwal aktif. Sistem menyimpan pembukaan dan penyelesaian tes. Jawaban terperinci berada dalam memori tab dan dihapus setelah penyelesaian. Pertanyaan boleh dilewati. Satu jawaban yang mengindikasikan pengalaman, kesaksian, atau perilaku terhadap teman dapat memunculkan saran dukungan. Jawaban tentang membantu teman, ketidakpastian, atau isian bebas tidak dipakai untuk menyimpulkan peran. Tidak ada ambang skor klinis atau diagnosis. Siswa bisa meninjau dan memilih mengirim ringkasan dengan nama akun kepada BK.

## Pengujian

Jalankan `npm test`. Tes memakai server HTTP lokal, basis data terpisah, dan DOM tiruan. Cakupannya meliputi izin peran dan sekolah, penyimpanan setelah server dimulai ulang, token, chat, laporan, berkas, seminar, dan konsultasi. Untuk pengujian antarmuka, periksa navigasi, formulir, serta keterbacaan di layar ponsel dan desktop dengan data uji.

## Sebelum penggunaan dengan data siswa

Jalankan satu instans server dengan volume persisten dan HTTPS. Basis data SQLite menyimpan isi laporan, lampiran, percakapan, dan data kontak tanpa enkripsi di tingkat aplikasi. Batasi akses ke server dan berkas cadangan. Penyembunyian nama berlaku untuk tampilan BK. Akun tetap terhubung ke laporan pada server dan lampiran bisa mengungkap identitas.

Siapkan verifikasi anggota sekolah, persetujuan dan prosedur perlindungan anak, kebijakan retensi dan penghapusan data, pemindaian berkas, pencadangan, pemulihan akun, dan alur respons petugas. Tinjau instrumen serta skala dengan Guru BK sebelum pemakaian. SIGAP tidak memanggil petugas darurat. Jika ada ancaman langsung, cari orang dewasa tepercaya dan gunakan kanal darurat resmi.

## Aset dan referensi

Ilustrasi Sigi dan sekolah berasal dari proyek SIGAP. Inter dan Poppins menggunakan SIL Open Font License. Ikon dari Lucide. Lisensi pihak ketiga tersedia di `assets/`.

- [SAPA 129 KemenPPPA](https://laporsapa129.kemenpppa.go.id/)
- [Call Center Polri](https://www.polri.go.id/kontak/call-center-110)
- [Panduan perundungan digital UNICEF Indonesia](https://www.unicef.org/indonesia/id/child-protection/apa-itu-cyberbullying)
- [Film pendek Langit Tak Selamanya Abu-Abu](https://www.youtube.com/watch?v=NhFZfIh5mZ4)
