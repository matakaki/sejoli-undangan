# Sejoli — Mini SaaS Undangan Digital

Aplikasi Next.js App Router untuk membuat, membayar, dan membagikan undangan pernikahan digital. Beranda dan 22 demo tema dapat dibuka tanpa konfigurasi layanan eksternal.

## Akses dashboard

Masuk melalui `/login`. Pendaftaran biasa membuka dashboard pembeli di `/dashboard`. Pembeli dapat mengelola undangan, melihat jumlah tamu dan respons RSVP, serta memeriksa 10 pembayaran terakhir.

Dashboard admin di `/dashboard/admin` menampilkan akun terdaftar, undangan dan transaksi terbaru, serta formulir harga tema. Server memeriksa `app_metadata.sejoli_role` dari Supabase Auth pada setiap permintaan admin dan perubahan harga. Hanya nilai `admin` yang memberikan akses ini. Kelola peran melalui Supabase Admin API di server. Jangan menyimpan peran di metadata yang dapat diubah pengguna.

Jika memakai akun uji lokal, jangan sertakan file kredensial dalam paket deployment. Gunakan alamat email yang bisa menerima pemulihan akun untuk operasional.

## Menjalankan secara lokal

Persyaratan: Node.js 22 atau lebih baru, npm, proyek Supabase, dan proyek Duitku Sandbox untuk checkout.

```sh
npm ci
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000). Salin [.env.example](.env.example) ke `.env.local`, isi konfigurasi di bawah ini, lalu restart server.

### Supabase

1. Jalankan [migrasi awal](supabase/migrations/001_init.sql) sekali di SQL Editor proyek Supabase baru. Migrasi membuat lima tabel, seed tiga tema, aturan RLS, fungsi pembayaran dan RSVP, serta bucket privat `invitation-photos`.
   Lanjutkan dengan [migrasi tema Prambanan](supabase/migrations/002_prambanan.sql). Pada proyek yang sudah menjalankan migrasi awal, cukup jalankan migrasi kedua. Pratinjau tersedia di `/demo/prambanan`. Foto pertama menjadi potret utama dan tiga foto pertama mengisi adegan pembuka.
   Jalankan [migrasi empat tema karakter 3D](supabase/migrations/003_nusantara.sql) untuk menambah Solo Putri, Sunda Siger, Minang Pesisir Padang, dan Bugis Lipa’ Sabbe ke editor. Model menggunakan WebGL 2 dengan tampilan tiga sudut yang sudah dirender untuk browser tanpa WebGL 2.
   Jalankan [migrasi koleksi sinematik](supabase/migrations/004_cinematic.sql) untuk Senja di Sumba dan Kabut Kintamani. Pratinjau tersedia di `/demo/sumba` dan `/demo/kintamani`. Tiga foto pertama galeri tampil sesudah tamu membuka undangan.
   Jalankan [migrasi delapan tema tambahan](supabase/migrations/005_our_wedding_themes.sql) untuk melengkapi katalog.
   Jalankan [migrasi Serambi Sakinah](supabase/migrations/006_serambi.sql) untuk mengaktifkan tema sinematik Islami di editor. Demo tersedia di `/demo/serambi`.
   Jalankan [migrasi Taman Melati](supabase/migrations/007_melati.sql) untuk mengaktifkan tema taman sinematik di editor. Demo tersedia di `/demo/melati`.
   Jalankan [migrasi Mawar Safa](supabase/migrations/008_safa.sql) untuk mengaktifkan tema taman mawar 3D di editor. Demo tersedia di `/demo/safa`.
   Jalankan [migrasi Bingkai Takdir](supabase/migrations/009_takdir.sql) untuk mengaktifkan tema album dan pelaminan 3D. Demo tersedia di `/demo/takdir`.
2. Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` dengan URL proyek dan publishable key. Isi `SUPABASE_SERVICE_ROLE_KEY` dengan secret key khusus server. Simpan kunci tersebut hanya di lingkungan server.
3. Aktifkan provider Email. Set **Site URL** Supabase Auth ke URL aplikasi dan tambahkan **Redirect URLs** untuk `http://localhost:3000/auth/callback` serta `https://domain-anda/auth/callback` sesuai lingkungan yang dipakai. URL callback aplikasi menggunakan parameter `next` untuk melanjutkan ke dashboard atau tema yang dipilih.
4. Untuk Google OAuth, ikuti [panduan Google untuk Supabase Auth](https://supabase.com/docs/guides/auth/social-login/auth-google). Daftarkan URL callback Supabase `https://<project-ref>.supabase.co/auth/v1/callback` pada OAuth client Google, lalu aktifkan provider Google dan isi client ID serta secret di Supabase. Jika konfirmasi email aktif, gunakan templat konfirmasi bawaan atau pastikan templat kustom tetap menuju alur callback PKCE.

   Setelah provider Google aktif, set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` sebelum menjalankan ulang Next.js atau membuat build baru. Jika hanya menggunakan email, biarkan bernilai `false`.

### Duitku Sandbox

1. Isi `DUITKU_MERCHANT_CODE`, `DUITKU_API_KEY`, dan biarkan `DUITKU_SANDBOX_MODE=true`. Aktifkan channel BCA (`BC`), Mandiri (`M2`), BNI (`I1`), BRI (`BR`), dan Nobu QRIS (`NQ`) yang tersedia untuk merchant Sandbox Anda.
2. Isi `NEXT_PUBLIC_APP_URL` dengan URL aplikasi yang dilihat pengguna. Duitku harus bisa mengakses `POST /api/payments/callback` melalui HTTPS publik. Untuk menguji dari komputer lokal, gunakan tunnel HTTPS yang meneruskan ke server lokal dan set `DUITKU_CALLBACK_BASE_URL` ke URL tunnel. Jika merchant mewajibkan URL kembali yang juga dapat diakses publik, gunakan URL tunnel sebagai `NEXT_PUBLIC_APP_URL` dan tambahkan callback tunnel ke Redirect URLs Supabase.
3. Buat undangan, simpan, pilih metode, lalu selesaikan pembayaran sesuai simulator/Sandbox channel yang dipilih. Cek status dari UI atau periksa webhook dari laporan Duitku. Implementasi memakai HMAC-SHA256 v2 untuk inquiry dan callback dan HMAC-SHA256 untuk status, sesuai [dokumentasi Duitku API](https://docs.duitku.com/api/id/). Parameter yang dikembalikan di browser hanya mengarahkan pengguna ke checkout.

Checkout mengambil harga dari database dan hanya membuat satu transaksi tertunda per undangan. Pembayaran terkonfirmasi mengaktifkan undangan secara atomik dan dapat diproses ulang dengan aman. Slug serta tema terkunci selama pembayaran dan setelah aktivasi agar tautan yang dibagikan tetap stabil.

## Verifikasi dan deploy

```sh
npm ci
npm run lint
npm run build
npm run start
```

Gunakan hosting yang mendukung server Next.js, atau jalankan `npm run start` pada VPS sebagai layanan di belakang reverse proxy HTTPS. Tetapkan `PORT` sesuai konfigurasi host. Isi variabel `NEXT_PUBLIC_*` sebelum build dan sediakan variabel server pada runtime. Gunakan URL produksi yang sama pada WhatsApp, Supabase Auth, dan return URL pembayaran.

Untuk verifikasi terintegrasi, lakukan satu siklus dari daftar/masuk sampai pembayaran Sandbox, kemudian buka undangan aktif di jendela privat dan kirim RSVP. Dashboard menampilkan respons terbaru per nama untuk rekap dan menjumlahkan jumlah orang dari respons Hadir. Tautan undangan dipersonalisasi dengan nama tamu, sehingga beberapa orang dengan nama yang sama perlu dibedakan pada daftar tamu. Templat WhatsApp tersimpan di browser, dan pengiriman dilakukan oleh pengguna di WhatsApp. Status terkirim bisa ditandai pada daftar tamu.


