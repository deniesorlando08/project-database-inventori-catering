# Database Inventori Catering

Proyek Database Collaboration – Mata Kuliah Collaborative Computing.

## Anggota Kelompok
1. Denies Orlando
2. Zirlly Adratu Hidayat
3. Farhan Hablil Kautsar

## Studi Kasus
Pengelolaan inventori bahan baku catering:
- Bahan Kering: Tepung, Telur, Beras
- Bahan Basah: Daging, Ayam, Ikan

## Teknologi
- MySQL / phpMyAdmin
- PHP native dengan PDO
- HTML, CSS, JavaScript
- Git dan GitHub

## Struktur Database
- `kategori`
- `bahan_baku`
- `pengguna`
- `transaksi`
- `detail_transaksi`

## Menjalankan di Windows + XAMPP
1. Clone repository ke `C:\\xampp\\htdocs\\project-database-inventori-catering`.
2. Jalankan Apache dan MySQL melalui XAMPP.
3. Di phpMyAdmin, buat database `db_inventori_catering`.
4. Import file migration di `database/migrations/` berurutan dari V001 sampai V005.
5. Import `database/seeds/seed_data.sql` satu kali.
6. Salin `backend/config/database.local.php.example` menjadi `backend/config/database.local.php`.
7. Sesuaikan host, port, nama database, username, dan password MySQL lokal.
8. Buka `http://localhost/project-database-inventori-catering/frontend/`.

**Jangan buka `frontend/index.html` dengan `file:///C:/...`.** PHP hanya diproses oleh web server. Akses melalui localhost agar frontend dapat memanggil backend PHP.

## Fitur aplikasi
- Dashboard ringkasan jumlah bahan, kategori, stok menipis, transaksi, dan nilai persediaan.
- CRUD master bahan baku (stok awal ketika tambah; stok berikutnya melalui transaksi).
- Pencarian bahan dan filter kategori.
- Transaksi stok masuk dan keluar.
- Validasi agar stok tidak negatif.
- Riwayat transaksi dari MySQL.
- Laporan ringkasan kategori, bahan menipis, dan ekspor CSV.

## Backend API
Dokumentasi endpoint, konfigurasi, dan catatan keamanan tersedia di [backend/README.md](backend/README.md). Checklist pengujian tersedia di [backend/tests/api-checklist.md](backend/tests/api-checklist.md).

## Catatan keamanan
Aplikasi ini dibuat untuk praktikum lokal. Belum tersedia autentikasi pengguna. Jangan dipublikasikan ke server internet sebelum menambahkan login, otorisasi, perlindungan CSRF, HTTPS, dan pengelolaan rahasia server. File kredensial lokal `database.local.php` diabaikan oleh Git.
