-- ============================================================
-- Contoh resep (BOM) untuk menu Teako — agar deduksi stok & hpp_snapshot
-- bisa langsung dites.
-- Jalankan SETELAH: seed_teako.sql + 0005..0009.
--   (produk sudah ber-ID MB/GC/MK, tabel product_recipes sudah ada)
-- qty_used = jumlah bahan per 1 porsi, dalam SATUAN bahan.
-- Dipetakan via nama agar tahan terhadap penomoran MB/GC/MK.
-- Aman diulang (on conflict do nothing).
-- ============================================================

-- helper: ambil id_product dari nama
-- (pakai subselect langsung di tiap insert)

insert into public.product_recipes (id_product, id_material, qty_used)
select p.id_product, m.id_material, v.qty
from (values
  -- Es Teh Manis  : Teh + Gula + Es + Cup + Sedotan
  ('Es Teh Manis / Teh Hangat', 'Teh Celup / Teh Bubuk',        0.02),
  ('Es Teh Manis / Teh Hangat', 'Gula Pasir',                   0.03),
  ('Es Teh Manis / Teh Hangat', 'Es Batu Kristal',              0.20),
  ('Es Teh Manis / Teh Hangat', 'Cup Plastik 16oz + Tutup',     1.00),
  ('Es Teh Manis / Teh Hangat', 'Sedotan Plastik',              1.00),

  -- Es Jeruk      : Jeruk peras + Gula + Es + Cup + Sedotan
  ('Es Jeruk / Jeruk Hangat',   'Jeruk Peras',                  0.15),
  ('Es Jeruk / Jeruk Hangat',   'Gula Pasir',                   0.03),
  ('Es Jeruk / Jeruk Hangat',   'Es Batu Kristal',              0.20),
  ('Es Jeruk / Jeruk Hangat',   'Cup Plastik 16oz + Tutup',     1.00),
  ('Es Jeruk / Jeruk Hangat',   'Sedotan Plastik',              1.00),

  -- Kopi Susu     : Kopi sachet + SKM + Es + Cup + Sedotan
  ('Kopi Hitam / Kopi Susu Sachet', 'Kopi Susu / Instan Sachet',1.00),
  ('Kopi Hitam / Kopi Susu Sachet', 'Susu Kental Manis (SKM)',  0.05),
  ('Kopi Hitam / Kopi Susu Sachet', 'Es Batu Kristal',          0.20),
  ('Kopi Hitam / Kopi Susu Sachet', 'Cup Plastik 16oz + Tutup', 1.00),
  ('Kopi Hitam / Kopi Susu Sachet', 'Sedotan Plastik',          1.00),

  -- Es Good Day / Milo / Pop Ice : Milo sachet + SKM + Es + Cup + Sedotan
  ('Es Good Day / Milo / Pop Ice', 'Cokelat / Milo Sachet',     1.00),
  ('Es Good Day / Milo / Pop Ice', 'Susu Kental Manis (SKM)',   0.05),
  ('Es Good Day / Milo / Pop Ice', 'Es Batu Kristal',           0.20),
  ('Es Good Day / Milo / Pop Ice', 'Cup Plastik 16oz + Tutup',  1.00),
  ('Es Good Day / Milo / Pop Ice', 'Sedotan Plastik',           1.00),

  -- Mie Instan    : Mie + Telur + Sawi
  ('Mie Goreng/Kuah + Telur + Sawi', 'Mie Instan (Goreng & Kuah)', 1.00),
  ('Mie Goreng/Kuah + Telur + Sawi', 'Telur Ayam Negeri',        0.06),
  ('Mie Goreng/Kuah + Telur + Sawi', 'Sawi Hijau (Caisim)',      0.20),

  -- Nasi Goreng   : Beras + Telur + Minyak + Kecap + Kertas nasi
  ('Nasi Goreng Kampung / Telur', 'Beras Ramos Super',          0.15),
  ('Nasi Goreng Kampung / Telur', 'Telur Ayam Negeri',          0.06),
  ('Nasi Goreng Kampung / Telur', 'Minyak Goreng Sawit',        0.03),
  ('Nasi Goreng Kampung / Telur', 'Kecap Manis',                0.02),
  ('Nasi Goreng Kampung / Telur', 'Kertas Nasi Cokelat',        1.00),

  -- Ayam Geprek   : Ayam + Tepung + Minyak + Cabai + Nasi (beras) + Kertas nasi
  ('Ayam Geprek + Nasi + Lalapan', 'Daging Ayam Potong',        0.20),
  ('Ayam Geprek + Nasi + Lalapan', 'Tepung Terigu Serbaguna',   0.08),
  ('Ayam Geprek + Nasi + Lalapan', 'Minyak Goreng Sawit',       0.05),
  ('Ayam Geprek + Nasi + Lalapan', 'Cabai Rawit Merah',         0.03),
  ('Ayam Geprek + Nasi + Lalapan', 'Beras Ramos Super',         0.15),
  ('Ayam Geprek + Nasi + Lalapan', 'Kertas Nasi Cokelat',       1.00),

  -- Tahu Isi      : Tahu + Tepung + Kol + Wortel + Minyak
  ('Tahu Isi / Bakwan Sayur',    'Tahu Putih / Kuning',         1.00),
  ('Tahu Isi / Bakwan Sayur',    'Tepung Terigu Serbaguna',     0.03),
  ('Tahu Isi / Bakwan Sayur',    'Kol / Kubis',                 0.05),
  ('Tahu Isi / Bakwan Sayur',    'Wortel',                      0.03),
  ('Tahu Isi / Bakwan Sayur',    'Minyak Goreng Sawit',         0.02),

  -- Tempe Mendoan : Tempe + Tepung + Minyak + Daun bawang
  ('Tempe Mendoan',              'Tempe Papan',                 0.25),
  ('Tempe Mendoan',              'Tepung Terigu Serbaguna',     0.03),
  ('Tempe Mendoan',              'Minyak Goreng Sawit',         0.02),
  ('Tempe Mendoan',              'Daun Bawang & Seledri',       0.10)
) as v(produk, bahan, qty)
join public.products  p on p.nama_produk  = v.produk
join public.materials m on m.nama_material = v.bahan
on conflict (id_product, id_material) do nothing;
