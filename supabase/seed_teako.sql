-- ============================================================
-- Data dummy Teako Cups / Kantin Kampus
-- Jalankan SEKALI, SEBELUM migration 0005.
--   Urutan disarankan: 0001..0004 -> seed_teako.sql -> 0005.
-- 0005 akan mengganti ID produk MN-* menjadi MB/GC/MK otomatis dan
--   mengisi kolom kategori. JANGAN jalankan seed ini lagi setelah 0005
--   (akan membuat ulang produk MN-* yang skemanya sudah usang).
-- Harga di sini PERKIRAAN dummy — sesuaikan lewat aplikasi.
-- ============================================================

-- -------- (opsional) bersihkan data contoh lama dari seed.sql --------
-- delete from public.sales;
-- delete from public.stock_movements;
-- delete from public.products where id_product like 'PRD-%';
-- delete from public.materials where id_material like any (array['SM-%','BS-%','PL-%','CF-%']);

-- ============================================================
-- MENU (produk penjualan)  — harga_modal = perkiraan HPP
-- ============================================================
-- harga_jual = harga jual standar (dummy); mengisi otomatis saat input penjualan
insert into public.products (id_product, nama_produk, tipe_produk, harga_modal, harga_jual) values
  ('MN-01', 'Nasi Goreng Kampung / Telur',          'Makanan Berat',       9000, 15000),
  ('MN-02', 'Ayam Geprek + Nasi + Lalapan',         'Makanan Berat',      11000, 18000),
  ('MN-03', 'Nasi Ayam Bakar/Goreng + Tahu Tempe',  'Makanan Berat',      12000, 20000),
  ('MN-04', 'Soto Ayam + Nasi',                     'Makanan Berat',      10000, 16000),
  ('MN-05', 'Mie Goreng/Kuah + Telur + Sawi',       'Makanan Berat',       7000, 12000),
  ('MN-06', 'Nasi Telur Dadar Crispy / Balado',     'Makanan Berat',       7000, 12000),
  ('MN-07', 'Tahu Isi / Bakwan Sayur',              'Gorengan & Cemilan',  1200,  2000),
  ('MN-08', 'Tempe Mendoan',                        'Gorengan & Cemilan',  1000,  2000),
  ('MN-09', 'Cireng / Pisang Goreng Crispy',        'Gorengan & Cemilan',  1200,  2500),
  ('MN-10', 'Es Teh Manis / Teh Hangat',            'Minuman',             2000,  5000),
  ('MN-11', 'Es Jeruk / Jeruk Hangat',              'Minuman',             3000,  6000),
  ('MN-12', 'Kopi Hitam / Kopi Susu Sachet',        'Minuman',             2500,  6000),
  ('MN-13', 'Es Good Day / Milo / Pop Ice',         'Minuman',             3000,  6000)
on conflict (id_product) do nothing;

-- ============================================================
-- MASTER BAHAN (materials) — harga_satuan & stok_minimum dummy
-- kolom: id, nama, tipe, satuan, harga_satuan, stok_minimum, lokasi
-- ============================================================
insert into public.materials
  (id_material, nama_material, tipe_material, satuan, harga_satuan, stok_minimum, lokasi_penyimpanan) values
  -- Beras & Bahan Pokok
  ('BP-01','Beras Ramos Super','Beras & Bahan Pokok','kg',14000,10,'Gudang Kering - Rak A1'),
  ('BP-02','Minyak Goreng Sawit','Beras & Bahan Pokok','liter',17000,8,'Gudang Kering - Rak A1'),
  ('BP-03','Telur Ayam Negeri','Beras & Bahan Pokok','kg',29000,5,'Rak Terbuka / Suhu Ruang'),
  ('BP-04','Mie Instan (Goreng & Kuah)','Beras & Bahan Pokok','pcs',3000,24,'Gudang Kering - Rak A2'),
  ('BP-05','Tepung Terigu Serbaguna','Beras & Bahan Pokok','kg',12000,5,'Gudang Kering - Rak A2'),
  ('BP-06','Tepung Tapioka / Aci','Beras & Bahan Pokok','kg',11000,5,'Gudang Kering - Rak A2'),
  ('BP-07','Kerupuk Udang / Kampung','Beras & Bahan Pokok','kg',35000,3,'Kontainer Kedap Udara'),
  -- Protein & Lauk Segar
  ('PR-01','Daging Ayam Potong','Protein & Lauk Segar','kg',34000,8,'Freezer - Rak 1'),
  ('PR-02','Tahu Putih / Kuning','Protein & Lauk Segar','pcs',700,40,'Chiller - Wadah Air'),
  ('PR-03','Tempe Papan','Protein & Lauk Segar','papan',5000,10,'Chiller - Rak 1'),
  ('PR-04','Sosis / Bakso Sapi','Protein & Lauk Segar','bungkus',18000,6,'Freezer - Rak 2'),
  -- Sayuran & Rempah Segar
  ('SY-01','Bawang Merah','Sayuran & Rempah Segar','kg',35000,3,'Keranjang Suhu Ruang'),
  ('SY-02','Bawang Putih','Sayuran & Rempah Segar','kg',38000,3,'Keranjang Suhu Ruang'),
  ('SY-03','Cabai Rawit Merah','Sayuran & Rempah Segar','kg',50000,2,'Chiller - Laci Sayur'),
  ('SY-04','Cabai Merah Keriting','Sayuran & Rempah Segar','kg',40000,2,'Chiller - Laci Sayur'),
  ('SY-05','Tomat Merah','Sayuran & Rempah Segar','kg',12000,3,'Chiller - Laci Sayur'),
  ('SY-06','Sawi Hijau (Caisim)','Sayuran & Rempah Segar','ikat',3000,10,'Chiller - Laci Sayur'),
  ('SY-07','Kol / Kubis','Sayuran & Rempah Segar','kg',8000,4,'Chiller - Laci Sayur'),
  ('SY-08','Wortel','Sayuran & Rempah Segar','kg',10000,3,'Chiller - Laci Sayur'),
  ('SY-09','Tauge','Sayuran & Rempah Segar','kg',8000,3,'Chiller - Laci Sayur'),
  ('SY-10','Timun','Sayuran & Rempah Segar','kg',7000,3,'Chiller - Laci Sayur'),
  ('SY-11','Daun Bawang & Seledri','Sayuran & Rempah Segar','ikat',3000,8,'Chiller - Laci Sayur'),
  ('SY-12','Jeruk Nipis / Limau','Sayuran & Rempah Segar','kg',15000,2,'Chiller - Laci Sayur'),
  ('SY-13','Jeruk Peras','Sayuran & Rempah Segar','kg',18000,3,'Chiller - Laci Sayur'),
  ('SY-14','Pisang Kepok / Raja','Sayuran & Rempah Segar','sisir',20000,2,'Keranjang Suhu Ruang'),
  ('SY-15','Serai, Lengkuas, Jahe, Kunyit','Sayuran & Rempah Segar','paket',15000,2,'Chiller - Laci Bumbu'),
  -- Bumbu Dapur & Saus
  ('BD-01','Garam Dapur','Bumbu Dapur & Saus','bungkus',3000,5,'Rak Bumbu - B1'),
  ('BD-02','Gula Pasir','Bumbu Dapur & Saus','kg',15000,5,'Rak Bumbu - B1'),
  ('BD-03','Kaldu Bubuk (Ayam/Sapi)','Bumbu Dapur & Saus','pcs',1000,20,'Rak Bumbu - B1'),
  ('BD-04','Micin / Penyedap Rasa','Bumbu Dapur & Saus','bungkus',5000,5,'Rak Bumbu - B1'),
  ('BD-05','Lada / Merica Bubuk','Bumbu Dapur & Saus','pcs',1000,10,'Rak Bumbu - B1'),
  ('BD-06','Kecap Manis','Bumbu Dapur & Saus','botol',22000,4,'Rak Bumbu - B2'),
  ('BD-07','Saus Sambal','Bumbu Dapur & Saus','botol',20000,4,'Rak Bumbu - B2'),
  ('BD-08','Saus Tomat','Bumbu Dapur & Saus','botol',18000,4,'Rak Bumbu - B2'),
  ('BD-09','Saus Tiram','Bumbu Dapur & Saus','botol',25000,3,'Rak Bumbu - B2'),
  ('BD-10','Terasi Udang','Bumbu Dapur & Saus','bungkus',8000,3,'Rak Bumbu - B2'),
  ('BD-11','Bawang Goreng Siap Pakai','Bumbu Dapur & Saus','bungkus',12000,3,'Rak Bumbu - B2'),
  -- Bahan Minuman & Es  (prefix MN pada tabel materials — terpisah dari produk)
  ('MN-01','Teh Celup / Teh Bubuk','Bahan Minuman & Es','box',10000,5,'Rak Minuman - C1'),
  ('MN-02','Kopi Hitam Sachet','Bahan Minuman & Es','renceng',12000,5,'Rak Minuman - C1'),
  ('MN-03','Kopi Susu / Instan Sachet','Bahan Minuman & Es','renceng',13000,5,'Rak Minuman - C1'),
  ('MN-04','Cokelat / Milo Sachet','Bahan Minuman & Es','renceng',15000,5,'Rak Minuman - C1'),
  ('MN-05','Susu Kental Manis (SKM)','Bahan Minuman & Es','kaleng',11000,4,'Rak Minuman - C1'),
  ('MN-06','Es Batu Kristal','Bahan Minuman & Es','kg',3000,10,'Cooler Box'),
  ('MN-07','Air Mineral Galon (19L)','Bahan Minuman & Es','galon',20000,2,'Area Dispenser'),
  -- Kemasan & Perlengkapan
  ('KM-01','Kertas Nasi Cokelat','Kemasan & Perlengkapan','pack',25000,4,'Rak Kemasan - D1'),
  ('KM-02','Kotak Makan / Styrofoam','Kemasan & Perlengkapan','pack',30000,4,'Rak Kemasan - D1'),
  ('KM-03','Cup Plastik 16oz + Tutup','Kemasan & Perlengkapan','roll',18000,6,'Rak Kemasan - D1'),
  ('KM-04','Sedotan Plastik','Kemasan & Perlengkapan','pack',8000,6,'Rak Kemasan - D1'),
  ('KM-05','Kantong Kresek','Kemasan & Perlengkapan','pack',12000,6,'Rak Kemasan - D1'),
  ('KM-06','Sendok Plastik','Kemasan & Perlengkapan','pack',10000,6,'Rak Kemasan - D1'),
  ('KM-07','Tisu Makan','Kemasan & Perlengkapan','pack',9000,6,'Rak Kemasan - D1'),
  -- Energi & Operasional
  ('OP-01','Gas LPG 3 kg','Energi & Operasional','tabung',22000,2,'Area Dapur Belakang'),
  ('OP-02','Sabun Cuci Piring','Energi & Operasional','pouch',14000,2,'Area Wastafel')
on conflict (id_material) do nothing;

-- ============================================================
-- STOK AWAL (barang masuk) agar dashboard stok langsung terisi.
-- Qty masuk dummy; sesuaikan via halaman Input Stok.
-- ============================================================
insert into public.stock_movements (id_material, quantity_masuk, keperluan, tanggal_pembelian, tanggal_mutasi)
select id_material, stok_minimum * 4, 'Stok awal (seed)', current_date - 2, current_date - 2
from public.materials
where id_material in (
  select id_material from public.materials
);

-- Beberapa pemakaian keluar contoh (biar ada data "terpakai")
insert into public.stock_movements (id_material, quantity_keluar, keperluan, tanggal_mutasi) values
  ('BP-01', 8,  'Produksi nasi',        current_date - 1),
  ('PR-01', 6,  'Ayam geprek & soto',   current_date - 1),
  ('MN-06', 30, 'Es batu minuman',      current_date),
  ('BP-03', 4,  'Telur dadar & nasgor', current_date),
  ('SY-03', 1.5,'Sambal geprek',        current_date);

-- ============================================================
-- PENJUALAN contoh (nomor_penjualan otomatis INV-YYYYMMDD-xxxx)
-- ============================================================
insert into public.sales (id_product, quantity, discount, harga_satuan, tanggal_beli, tipe_pembayaran, bank_tujuan) values
  ('MN-01', 12, 0,     15000, current_date,      'tunai',    null),
  ('MN-02', 10, 0,     18000, current_date,      'transfer', 'BCA'),
  ('MN-10', 25, 0,      5000, current_date,      'tunai',    null),
  ('MN-04',  8, 0,     16000, current_date - 1,  'tunai',    null),
  ('MN-12', 15, 0,      6000, current_date - 1,  'transfer', 'Dana'),
  ('MN-02',  9, 5000,  18000, current_date - 8,  'kredit',   null),
  ('MN-05', 14, 0,     12000, current_date - 9,  'tunai',    null),
  ('MN-01', 20, 0,     15000, current_date - 35, 'transfer', 'Mandiri'),
  ('MN-13', 30, 0,      6000, current_date - 40, 'tunai',    null),
  ('MN-03', 11, 0,     20000, current_date - 70, 'tunai',    null);
