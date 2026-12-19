-- ============================================================
-- Tambah kolom harga_jual (harga jual standar) pada produk.
-- Dipakai sebagai default harga satuan saat input penjualan,
-- dan basis estimasi revenue bila diperlukan.
-- ============================================================
alter table public.products
  add column if not exists harga_jual numeric(14,2) not null default 0;
