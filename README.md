# Kantin Syrasia — Sales & Stock Dashboard

Dashboard penjualan & stok untuk Kantin Syrasia. Dibangun dengan **Next.js 14 (App Router)**,
**Supabase** (Postgres + Auth + RLS), **Recharts**, dan ekspor **PDF**. Antarmuka Bahasa
Indonesia, mata uang **IDR**. Siap deploy ke **Vercel**.

## Halaman

1. **Ringkasan KPI** (`/`) — revenue, laba kotor, laba bersih; pertumbuhan harian/mingguan/
   bulanan/tahunan (%); total penjualan, produk terlaris, sisa stok, material terbanyak
   terpakai, jumlah jenis stok.
2. **Dashboard Penjualan** (`/penjualan`) — grafik tren dengan pilihan **harian / mingguan /
   bulanan / tahunan**, komposisi pembayaran, produk terlaris.
3. **Dashboard Stok** (`/stok`) — status stok, material terbanyak terpakai, daftar perlu restok.
4. **Log Penjualan** (`/log-penjualan`) — tabel log penjualan.
5. **Log Mutasi Stok** (`/log-stok`) — tabel log mutasi dengan sisa & status otomatis.
6. **Input Penjualan** (`/input-penjualan`) — nomor penjualan dibuat otomatis.
7. **Input Stok** (`/input-stok`).
8. **Kelola Produk** (`/produk`) — tambah/hapus produk, saran kode otomatis (PRD-05).
9. **Kelola Material** (`/material`) — tambah/hapus material.
10. **Admin** (`/admin`) — manajemen pengguna & peran.

### Nomor penjualan otomatis
`nomor_penjualan` diisi otomatis oleh trigger database dengan format
**`INV-YYYYMMDD-0001`** — tanggal transaksi + counter yang **reset setiap hari**.
Anda tidak perlu mengetiknya. (Jika sebuah baris sudah punya nomor manual, nomor itu
tetap dipakai.)

Setiap dashboard punya tombol **Unduh PDF**. Tema **terang/gelap** di panel kontrol.

## Setup

### 1. Supabase
1. Buat project di [supabase.com](https://supabase.com).
2. Buka **SQL Editor** dan jalankan migrasi **berurutan**:
   1. `supabase/migrations/0001_init.sql`
   2. `supabase/migrations/0002_auto_sales_number.sql`
   3. `supabase/migrations/0003_fix_write_permissions.sql` (perbaikan izin tulis)
   4. `supabase/migrations/0004_harga_jual.sql` (kolom harga jual produk)
   5. `supabase/migrations/0005_categories_autonumber.sql` (kategori + ID otomatis)
   6. `supabase/migrations/0006_biaya_operasional.sql` (biaya operasional + 4 kategori default)
   7. `supabase/migrations/0007_sales_v2.sql` (tanggal_beli timestamp otomatis, QRIS/Tunai, bank_tujuan→remarks, audit)
   8. `supabase/migrations/0008_bom_recipe.sql` (resep/BOM + auto-deduksi stok, rollback, kebijakan stok negatif)
   9. `supabase/migrations/0009_hpp_snapshot.sql` (HPP dikunci per penjualan dari resep × harga bahan)
   10. `supabase/migrations/0010_category_key_and_resale.sql` (kategori PK (prefix,domain) + barang resale)

   **Urutan lengkap dengan data dummy (disarankan):**
   `0001 → 0002 → 0003 → 0004 → seed_teako.sql → 0005 → 0006 → 0007 → 0008 → 0009 → seed_recipes.sql`
   - `seed_teako.sql` dijalankan **sebelum 0005** (saat itu produk masih `MN-*`; 0005 mengganti ke `MB/GC/MK`).
   - `seed_recipes.sql` dijalankan **paling akhir** (produk sudah `MB/GC/MK`, tabel resep & kolom HPP sudah ada).
3. (Opsional) data dummy:
   - `supabase/seed_teako.sql` — menu & bahan Kantin Kampus (13 menu, 53 bahan) + stok awal + penjualan contoh. **Direkomendasikan.**
   - `supabase/seed_recipes.sql` — contoh resep (BOM) untuk sebagian menu, agar deduksi stok & `hpp_snapshot` bisa langsung dites. Jalankan paling akhir.
   - `supabase/seed.sql` — data contoh konstruksi lama (boleh dilewati).
4. Ambil kunci di **Project Settings → API**:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 2. Variabel lingkungan
```bash
cp .env.local.example .env.local
# isi kedua nilai di atas
```

> ⚠️ **Rahasia & keamanan — WAJIB dibaca**
>
> - **Jangan pernah commit `.env.local`.** File itu sudah masuk `.gitignore`.
>   Yang boleh di-commit hanya **`.env.local.example`** (berisi placeholder, tanpa nilai asli).
> - Kunci yang dipakai aplikasi ini adalah **publishable/anon key** (`sb_publishable_...`).
>   Aman di browser **selama RLS aktif di semua tabel** (sudah, lihat migrasi 0001 dst).
> - **JANGAN PERNAH** memasukkan **secret / service_role key** (`sb_secret_...`) ke repo
>   atau ke variabel `NEXT_PUBLIC_*`. Kunci itu melewati RLS dan membocorkannya = darurat.
>   Hanya pakai di server-side env (jika suatu saat diperlukan), tidak pernah di kode klien.
> - **Kalau sebuah kunci terlanjur ter-commit:** (1) rotate/regenerate kunci di
>   Supabase → Settings → API Keys, (2) perbarui `.env.local` lokal + env var di Vercel,
>   lalu redeploy, (3) hapus file dari *history* git (`git filter-repo`/`filter-branch`)
>   dan force-push. Menambah ke `.gitignore` saja **tidak** menghapus dari history.
> - Di Vercel, variabel disimpan di **Settings → Environment Variables** (bukan di repo).

### 3. Jalankan lokal
```bash
npm install
npm run dev
# buka http://localhost:3000 — akan diarahkan ke /login
```

Daftar akun pertama lewat halaman **/login** (tab "Daftar"). Setiap akun baru otomatis
berperan `viewer`. Untuk menjadikan admin pertama, jalankan di SQL Editor:
```sql
update public.profiles set role = 'admin' where id = '<USER_ID_ANDA>';
```
Setelah itu admin bisa mengatur peran user lain dari halaman **/admin**.

### 4. Deploy ke Vercel
1. Push repo ini ke GitHub (sudah terhubung).
2. Import project di [vercel.com](https://vercel.com).
3. Tambahkan environment variables `NEXT_PUBLIC_SUPABASE_URL` dan
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` di **Settings → Environment Variables**.
4. Deploy.

## Peran pengguna
- **admin** — kelola pengguna & semua data.
- **editor** — input penjualan & stok.
- **viewer** — hanya melihat dashboard.

Hak akses dipaksakan di database lewat **Row Level Security**, bukan hanya di UI.

## Catatan perhitungan laba
- **HPP (cost) dikunci per penjualan** (`sales.hpp_snapshot`) saat transaksi:
  `Σ(resep.qty_used × harga_satuan bahan saat itu) × quantity`. **Aturan ketat:
  tanpa resep → HPP = 0** (tidak ada fallback ke `harga_modal`). Karena di-snapshot,
  menaikkan harga bahan hari ini **tidak mengubah** laba penjualan kemarin.
- **Laba kotor** = total revenue − Σ `hpp_snapshot`.
- **Laba bersih** = laba kotor − total **biaya operasional** (dari modul Biaya Operasional).
- Produk tanpa resep ditandai di **Kelola Produk** ("belum ada resep — HPP 0").
- `harga_modal` kini hanya catatan; tidak memengaruhi perhitungan laba.

## Struktur data (ringkas)
- `products` — master produk penjualan (termasuk `harga_modal`).
- `sales` — log penjualan; `total` dihitung otomatis.
- `materials` — master material (termasuk `stok_minimum`, `lokasi_penyimpanan`).
- `stock_movements` — log masuk/keluar.
- `material_stock` (view) — sisa stok & status (`aman`/`menipis`/`habis`) dihitung otomatis.
- `profiles` — pengguna & peran.
