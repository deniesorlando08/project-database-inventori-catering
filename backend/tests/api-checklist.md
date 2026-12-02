# Checklist pengujian API

Jalankan aplikasi melalui Apache/XAMPP dan buka frontend dengan URL localhost, bukan file://.

## Prasyarat
- Database `db_inventori_catering` sudah dibuat.
- Migration V001 sampai V005 sudah diimpor berurutan.
- Seed `database/seeds/seed_data.sql` sudah diimpor satu kali.
- Koneksi di `backend/config/database.local.php` sudah sesuai.
- Apache, MySQL, dan PDO MySQL aktif.

## Pengujian melalui antarmuka
1. Dashboard menampilkan angka yang berasal dari database.
2. Data Bahan Baku menampilkan enam data seed.
3. Cari bahan berdasarkan kode/nama dan filter kategori.
4. Tambah bahan baru, lalu muat ulang halaman dan pastikan data tetap ada.
5. Ubah nama, satuan, harga, kategori, atau stok minimum bahan.
6. Hapus bahan baru yang belum memiliki detail transaksi.
7. Catat stok MASUK dan pastikan nilai stok bertambah.
8. Catat stok KELUAR dan pastikan nilai stok berkurang.
9. Coba stok KELUAR melebihi stok; API harus menolak dan stok tidak berubah.
10. Cek riwayat transaksi dan detailnya.
11. Cek laporan kategori dan unduh CSV.
12. Pastikan bahan yang memiliki riwayat transaksi tidak dapat dihapus karena foreign key.

## Pemeriksaan endpoint
- `GET backend/api/index.php?action=dashboard`
- `GET backend/api/index.php?action=categories`
- `GET backend/api/index.php?action=ingredients`
- `GET backend/api/index.php?action=transactions`
- `GET backend/api/index.php?action=reports`

Respons sukses berbentuk JSON dengan properti `success: true` dan `data`.
