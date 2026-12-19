-- ============================================================
-- Bersihkan data dummy LAMA (konstruksi) dari seed.sql.
-- Menyisakan hanya data Teako (produk MN-*, bahan BP/PR/SY/BD/MN/KM/OP).
-- Jalankan SEKALI di Supabase SQL Editor. Aman diulang.
-- Urutan penting: hapus "anak" (movements/sales) dulu, baru "induk".
-- ============================================================

-- 1) Hapus mutasi stok milik bahan NON-Teako.
delete from public.stock_movements
where id_material not like 'BP-%'
  and id_material not like 'PR-%'
  and id_material not like 'SY-%'
  and id_material not like 'BD-%'
  and id_material not like 'MN-%'
  and id_material not like 'KM-%'
  and id_material not like 'OP-%';

-- 2) Hapus bahan NON-Teako.
delete from public.materials
where id_material not like 'BP-%'
  and id_material not like 'PR-%'
  and id_material not like 'SY-%'
  and id_material not like 'BD-%'
  and id_material not like 'MN-%'
  and id_material not like 'KM-%'
  and id_material not like 'OP-%';

-- 3) Hapus penjualan produk NON-Teako (produk Teako = MN-*).
delete from public.sales
where id_product is not null
  and id_product not like 'MN-%';

-- 4) Hapus produk NON-Teako.
delete from public.products
where id_product not like 'MN-%';

-- Verifikasi (jalankan terpisah bila mau):
-- select count(*) as produk from public.products;
-- select count(*) as bahan  from public.materials;
