# Backend PHP + MySQL

API PHP native menggunakan PDO untuk aplikasi Inventori Catering. Database dikelola melalui MySQL/phpMyAdmin.

## Persyaratan
- XAMPP (Apache, PHP, MySQL) atau lingkungan PHP 8+ dengan ekstensi PDO MySQL.
- Database `db_inventori_catering`.
- Lima migration dan seed yang ada di folder `database/`.

## Konfigurasi lokal
Buka `backend/config/database.php`. Nilai default untuk XAMPP:
- Host: `127.0.0.1`
- Port: `3306`
- Database: `db_inventori_catering`
- Username: `root`
- Password: kosong

Sesuaikan username/password dengan MySQL lokal. Jangan memakai kredensial produksi di repository publik.

## Endpoint
Semua endpoint berada di `backend/api/index.php` dan mengembalikan JSON.

| Method | Action | Keterangan |
|---|---|---|
| GET | `?action=dashboard` | Ringkasan dashboard dan bahan menipis |
| GET | `?action=categories` | Daftar kategori |
| GET | `?action=ingredients` | Daftar/search/filter bahan |
| POST | `?action=ingredients` | Tambah bahan |
| PUT | `?action=ingredients` | Ubah data bahan |
| DELETE | `?action=ingredients&id=1` | Hapus bahan yang belum memiliki riwayat transaksi |
| GET | `?action=transactions` | Riwayat transaksi |
| POST | `?action=transactions` | Catat stok masuk/keluar |
| GET | `?action=reports` | Ringkasan laporan stok dan pergerakan |

## Menjalankan di XAMPP
1. Letakkan/clone repository ke `C:\xampp\htdocs\project-database-inventori-catering`.
2. Jalankan Apache dan MySQL dari XAMPP Control Panel.
3. Buka phpMyAdmin di `http://localhost/phpmyadmin`.
4. Buat database `db_inventori_catering`.
5. Import berurutan: `V001` sampai `V005` dari `database/migrations/`.
6. Import `database/seeds/seed_data.sql` satu kali.
7. Periksa konfigurasi `backend/config/database.php`.
8. Buka `http://localhost/project-database-inventori-catering/frontend/`.

**Jangan membuka file dengan alamat `file:///C:/...`.** Browser harus mengakses frontend melalui localhost supaya PHP dapat dijalankan oleh Apache.

## Catatan keamanan dan batasan
- Query menggunakan PDO prepared statements.
- Stok keluar dikunci dengan `SELECT ... FOR UPDATE` dan diperiksa dalam transaksi MySQL agar stok tidak menjadi negatif.
- Pengguna transaksi sementara dipilih otomatis dari pengguna ADMIN pertama; aplikasi ini belum memiliki login/session.
- API ini ditujukan untuk praktikum lokal, bukan deployment publik sebelum autentikasi, otorisasi, CSRF protection, dan konfigurasi rahasia produksi ditambahkan.
- phpMyAdmin adalah alat administrasi database; koneksi aplikasi dilakukan oleh PHP ke MySQL, bukan browser ke phpMyAdmin.
