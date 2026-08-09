# Fitur Admin — Veloura Store

Yang ditambahkan:
- Backend kecil (folder `server/`) yang menyimpan data produk secara permanen di server (file `server/data/products.json`), jadi produk baru **terlihat oleh semua pengunjung**, bukan cuma di HP/laptop admin.
- Halaman login admin: `/admin` (kalau belum login akan diarahkan ke `/admin/login`). Link kecil "Admin" juga ada di footer paling bawah web.
- Hanya kamu yang bisa login sebagai admin, karena passwordnya kamu tentukan sendiri di server (lihat langkah di bawah) — bukan disimpan di kode/frontend.
- Setelah login, ada halaman **Tambah produk** (nama, kategori, harga, harga coret, gambar, deskripsi, stok, varian, tandai NEW/Featured) + daftar produk dengan tombol hapus.

## 1. Jalankan server admin

```bash
cd server
npm install
cp .env.example .env
```

Buka file `.env` yang baru dibuat, ganti `ADMIN_PASSWORD` dengan password rahasia kamu sendiri. Ini password satu-satunya untuk masuk sebagai admin — jangan dibagikan.

Jalankan servernya:
```bash
npm run dev
```
Server akan jalan di `http://localhost:8787` (bisa diganti lewat `PORT` di `.env`).

## 2. Jalankan frontend (seperti biasa)

Di folder utama proyek (bukan folder `server`):
```bash
cp .env.example .env
```
Biarkan isinya default (`VITE_API_URL=http://localhost:8787`) selama server admin jalan di komputer yang sama saat development. Lalu jalankan seperti biasa lewat Replit/`npm run dev`.

## 3. Login sebagai admin

Buka `/admin` di web kamu → masukkan password yang kamu set di `.env` server → tambahkan produk.

## Kalau mau deploy ke internet (bukan cuma lokal)

Frontend dan server admin ini **dua layanan terpisah**:
- Frontend (folder utama) — tetap dijalankan seperti biasa di Replit/hosting kamu.
- Server admin (folder `server/`) — perlu dijalankan terus-menerus di suatu tempat (misalnya Repl terpisah yang selalu aktif, Railway, atau VPS), karena dia yang menyimpan data produk.

Setelah server admin online, set `VITE_API_URL` di frontend ke alamat server itu (misalnya `https://admin-veloura.up.railway.app`), lalu build ulang frontend.

## Catatan keamanan

- Ini sistem login sederhana (satu password admin, sesi tersimpan di browser selama 12 jam). Cukup untuk toko kecil/personal, tapi bukan setara sistem enterprise.
- Selalu akses lewat HTTPS saat sudah online supaya password tidak bisa disadap.
- Data produk tersimpan di file `server/data/products.json` — kalau butuh skala lebih besar (ribuan produk, banyak admin, dsb), ini bisa di-upgrade ke database sungguhan nanti.
