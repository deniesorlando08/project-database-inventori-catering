# Frontend Inventori Catering

Frontend statis sederhana untuk demonstrasi studi kasus Database Inventori Catering.

## Menjalankan
1. Pastikan folder `frontend` sudah diunduh atau di-clone.
2. Buka `index.html` melalui browser, atau gunakan ekstensi Live Server di VS Code.
3. Tidak memerlukan Node.js, framework, maupun proses build.

## Fitur demonstrasi
- Ringkasan jumlah bahan dan stok menipis.
- Daftar bahan dengan pencarian dan filter kategori.
- Tambah bahan baku (data sementara di memori browser).
- Simulasi stok masuk dan keluar dengan validasi stok.
- Tampilan responsif untuk desktop dan perangkat mobile.

## Catatan integrasi
Frontend ini masih menggunakan data contoh JavaScript. Belum terhubung ke MySQL/phpMyAdmin. phpMyAdmin adalah alat administrasi database, bukan API yang dipanggil langsung oleh browser. Untuk integrasi nyata dibutuhkan backend/API (misalnya PHP) yang mengakses MySQL dengan query terparameterisasi.
