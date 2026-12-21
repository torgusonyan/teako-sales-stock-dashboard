-- ============================================================
-- RESET + SEED: menu Teako Cups yang SEBENARNYA (dari lembar penjualan).
-- Menghapus data produk/stok/penjualan + kategori produk & resale,
-- lalu mengisi ulang DAFTAR PRODUK saja.
--   * Minuman racikan & Makanan  -> produk biasa (resep diisi sendiri nanti).
--   * Cemilan, Minuman Kulkas, Ice Cream -> create_resale_item()
--       (otomatis bikin produk + bahan kembar RS-xx + resep 1:1).
-- Bahan/stok & resep untuk item racikan DIBIARKAN KOSONG -> diisi lewat app.
--
-- Jalankan SETELAH semua migrasi 0001..0010 sudah diterapkan.
-- Harga = harga JUAL. harga_beli/modal = 0 (atur sendiri nanti di app).
-- ============================================================

begin;

-- ---------- 1) Kosongkan data transaksi & master produk/stok ----------
-- Urutan aman terhadap FK (sales -> products, recipes -> products/materials).
truncate table public.sales            restart identity cascade;
truncate table public.stock_movements  restart identity cascade;
truncate table public.product_recipes  restart identity cascade;
truncate table public.products         restart identity cascade;
truncate table public.materials        restart identity cascade;

-- Hapus kategori PRODUK & kategori bahan resale lama ('RS') serta kategori
-- bahan mirror (MK/MB/GC/MR/IC) agar bersih; kategori bahan lain (BP/PR/SY/...)
-- dibiarkan.
delete from public.categories where domain = 'produk';
delete from public.categories
  where domain = 'bahan' and prefix in ('RS','MK','MB','GC','MR','IC');

-- ---------- 2) Kategori produk sesuai menu nyata ----------
insert into public.categories (prefix, nama, domain) values
  ('MK','Minuman','produk'),
  ('MB','Makanan','produk'),
  ('GC','Cemilan','produk'),
  ('MR','Minuman Kulkas','produk'),
  ('IC','Ice Cream','produk')
on conflict (prefix, domain) do nothing;

-- Catatan: kategori BAHAN untuk item resale (GC/MR/IC, domain 'bahan')
-- dibuat otomatis oleh create_resale_item() -> ID bahan jadi 'B-GC-01', dst.

-- ---------- 3) MINUMAN (racikan) -> produk biasa ----------
insert into public.products (nama_produk, kategori, harga_modal, harga_jual) values
  ('Es Teh Manis',       'MK', 0, 4000),
  ('Nutrisari',          'MK', 0, 4000),
  ('Es Jeruk',           'MK', 0, 5000),
  ('Pop Ice',            'MK', 0, 5000),
  ('Chocolatos',         'MK', 0, 5000),
  ('Coco Drink',         'MK', 0, 5000),
  ('Es Kopi',            'MK', 0, 5000),
  ('Good Day (Panas)',   'MK', 0, 4000);

-- ---------- 4) MAKANAN (racikan) -> produk biasa ----------
insert into public.products (nama_produk, kategori, harga_modal, harga_jual) values
  ('Indomie Goreng',       'MB', 0, 6000),
  ('Indomie Rebus',        'MB', 0, 6000),
  ('Sarmi (isi 2)',        'MB', 0, 6000),
  ('Telur',                'MB', 0, 3000),
  ('Pop Mie Besar',        'MB', 0, 7000),
  ('Pop Mie Mini',         'MB', 0, 5000),
  ('Bakso',                'MB', 0, 10000),
  ('Nasi Putih (Paket)',   'MB', 0, 10000);

-- ---------- 5) CEMILAN -> resale (produk + bahan RS-xx + resep 1:1) ----------
-- argumen: nama, kat_produk, harga_beli, harga_jual, satuan, stok_minimum, lokasi
select public.create_resale_item('Dilan',            'GC', 0, 2000, 'pcs', 0, null);
select public.create_resale_item('Tango',            'GC', 0, 2000, 'pcs', 0, null);
select public.create_resale_item('Bolu Keju',        'GC', 0, 2000, 'pcs', 0, null);
select public.create_resale_item('Pocky',            'GC', 0, 2000, 'pcs', 0, null);
select public.create_resale_item('Nabati',           'GC', 0, 2000, 'pcs', 0, null);
select public.create_resale_item('Chocolatos Stick', 'GC', 0, 1500, 'pcs', 0, null);
select public.create_resale_item('Pilus',            'GC', 0, 2000, 'pcs', 0, null);
select public.create_resale_item('Gery Salut',       'GC', 0, 1000, 'pcs', 0, null);
select public.create_resale_item('Sosis',            'GC', 0, 1000, 'pcs', 0, null);
select public.create_resale_item('Chiki',            'GC', 0, 2000, 'pcs', 0, null);
select public.create_resale_item('Brownies',         'GC', 0, 2500, 'pcs', 0, null);
select public.create_resale_item('Tango Waffle',     'GC', 0, 2500, 'pcs', 0, null);
select public.create_resale_item('Taro',             'GC', 0, 3000, 'pcs', 0, null);

-- ---------- 6) MINUMAN BOTOL -> resale ----------
select public.create_resale_item('Golda',            'MR', 0, 5000, 'botol', 0, null);
select public.create_resale_item('Teh Pucuk',        'MR', 0, 5000, 'botol', 0, null);
select public.create_resale_item('Sprite',           'MR', 0, 4000, 'botol', 0, null);
select public.create_resale_item('Coca Cola',        'MR', 0, 4000, 'botol', 0, null);
select public.create_resale_item('Fanta',            'MR', 0, 4000, 'botol', 0, null);
select public.create_resale_item('Mineral',          'MR', 0, 4000, 'botol', 0, null);
select public.create_resale_item('Good Day (Botol)', 'MR', 0, 7000, 'botol', 0, null);
select public.create_resale_item('Yakult',           'MR', 0, 3000, 'botol', 0, null);

-- ---------- 7) ICE CREAM -> resale ----------
select public.create_resale_item('Choco O-Malt',            'IC', 0, 3500, 'pcs', 0, null);
select public.create_resale_item('Choco Lava',              'IC', 0, 7000, 'pcs', 0, null);
select public.create_resale_item('Chocolate Balls',         'IC', 0, 5500, 'pcs', 0, null);
select public.create_resale_item('Crunchy Double Choco',    'IC', 0, 5500, 'pcs', 0, null);
select public.create_resale_item('Es Teler',                'IC', 0, 4500, 'pcs', 0, null);
select public.create_resale_item('Lalava',                  'IC', 0, 3500, 'pcs', 0, null);
select public.create_resale_item('Nonom',                   'IC', 0, 2500, 'pcs', 0, null);
select public.create_resale_item('Mini Cone Vanilla',       'IC', 0, 4000, 'pcs', 0, null);
select public.create_resale_item('Vanilla Milk Shake',      'IC', 0, 5500, 'pcs', 0, null);
select public.create_resale_item('Cool Watermelon',         'IC', 0, 2500, 'pcs', 0, null);
select public.create_resale_item('Crunchy Cookies Cream',   'IC', 0, 7000, 'pcs', 0, null);
select public.create_resale_item('Crunchy Chocolate Malt',  'IC', 0, 5500, 'pcs', 0, null);
select public.create_resale_item('Milky Milk',              'IC', 0, 3000, 'pcs', 0, null);
select public.create_resale_item('Choco Crunch',            'IC', 0, 5000, 'pcs', 0, null);
select public.create_resale_item('Kacang Ijo',              'IC', 0, 3000, 'pcs', 0, null);
select public.create_resale_item('Vanilla Berry Sandwich',  'IC', 0, 5000, 'pcs', 0, null);

commit;

-- ============================================================
-- CATATAN:
--  * ATK (Pulpen, Buku Tulis, dll) adalah BAHAN/perlengkapan, bukan produk jual.
--    Tambahkan sendiri di Kelola Bahan bila ingin melacak stoknya.
--  * harga_modal/harga_beli = 0 -> atur harga beli sebenarnya di Kelola Bahan
--    (untuk resale) atau Kelola Produk (untuk racikan) agar HPP/laba akurat.
--  * Item resale sudah punya bahan kembar RS-xx + resep 1:1; tinggal isi STOK
--    lewat Input Stok. Item racikan (Minuman/Makanan) -> tambah resep sendiri.
-- ============================================================
