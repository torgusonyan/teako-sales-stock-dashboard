-- Data contoh untuk mencoba dashboard. Jalankan SETELAH 0001_init.sql.

insert into public.products (id_product, nama_produk, tipe_produk, harga_modal) values
  ('PRD-01', 'Semen Portland 50kg', 'Material Struktur', 55000),
  ('PRD-02', 'Besi Beton 10mm',     'Besi & Pembesian', 72000),
  ('PRD-03', 'Cat Tembok 5kg',      'Cat & Finishing',  85000),
  ('PRD-04', 'Pipa PVC 4in',        'Plumbing & MEP',   40000)
on conflict (id_product) do nothing;

-- nomor_penjualan sengaja dikosongkan: diisi otomatis oleh trigger
-- (format INV-YYYYMMDD-0001). Lihat 0002_auto_sales_number.sql.
insert into public.sales
  (id_product, quantity, discount, harga_satuan, tanggal_beli, tipe_pembayaran, bank_tujuan)
values
  ('PRD-01', 20, 0,     65000, current_date - 1,  'tunai',    null),
  ('PRD-02', 15, 10000, 90000, current_date - 2,  'transfer', 'BCA'),
  ('PRD-03', 10, 0,    110000, current_date - 8,  'kredit',   null),
  ('PRD-01', 30, 0,     65000, current_date - 35, 'transfer', 'Mandiri'),
  ('PRD-04', 25, 5000,  55000, current_date - 70, 'tunai',    null);

insert into public.materials
  (id_material, nama_material, tipe_material, satuan, harga_satuan, stok_minimum, lokasi_penyimpanan)
values
  ('SM-03', 'Semen Cohn',       'Material Struktur & Perekat', 'zak', 55000, 10, 'Gudang - Rak A1'),
  ('BS-01', 'Besi 10 SNI',      'Besi & Pembesian',            'btg', 72000, 20, 'Gudang - Rak B2'),
  ('PL-02', 'Pipa PVC 4in',     'Plumbing & MEP',              'btg', 40000,  5, 'Gudang - Rak C1'),
  ('CF-02', 'Cat Eksterior',    'Cat & Finishing',             'kg',  85000,  8, 'Gudang - Rak D3')
on conflict (id_material) do nothing;

insert into public.stock_movements
  (id_material, quantity_masuk, quantity_keluar, keperluan, tanggal_pembelian, tanggal_pengiriman, tanggal_tiba)
values
  ('SM-03', 50, 0,  'Stok masuk', current_date - 30, current_date - 29, current_date - 28),
  ('SM-03', 0, 45,  'Proyek A',   null, null, null),
  ('BS-01', 30, 0,  'Stok masuk', current_date - 20, current_date - 19, current_date - 18),
  ('BS-01', 0, 25,  'Proyek B',   null, null, null),
  ('PL-02', 10, 0,  'Stok masuk', current_date - 10, current_date - 9,  current_date - 8),
  ('PL-02', 0, 10,  'Proyek A',   null, null, null),
  ('CF-02', 20, 0,  'Stok masuk', current_date - 5,  current_date - 4,  current_date - 3),
  ('CF-02', 0, 5,   'Proyek C',   null, null, null);
