-- ============================================================
-- RESET DATA TRIAL: kosongkan SELURUH stok + transaksi penjualan trial.
-- MEMPERTAHANKAN master: materials, products, product_recipes, addons,
-- categories, cost_categories, profiles, app_settings.
--
-- Yang DIHAPUS:
--   * sales + sale_addons + sale_cost_layers  (penjualan trial & biaya FIFO-nya)
--   * stock_movements                          (log mutasi: in/out/sale/adjustment)
--   * stock_batches                            (batch FIFO)
--   * stock_audit, sales_audit                 (jejak audit trial)
--
-- AMAN & ATOMIK: dibungkus BEGIN ... COMMIT. Bila ragu, ganti COMMIT -> ROLLBACK
-- untuk membatalkan (lihat dulu tanpa menyimpan).
--
-- CATATAN: harga_satuan di materials (acuan) TIDAK diubah. Produk/resep/add-on
-- tetap. Setelah reset, mulai input stok (Input Stok) & penjualan dari nol.
-- ============================================================

begin;

-- 1) Penjualan & turunannya (cost layers + add-on) — cascade sudah ada, tapi
--    kita hapus eksplisit agar jelas & urut aman terhadap FK.
delete from public.sale_cost_layers;
delete from public.sale_addons;
delete from public.sales;

-- 2) Ledger stok fisik & batch FIFO
delete from public.stock_movements;
delete from public.stock_batches;

-- 3) Audit trial
delete from public.stock_audit;
delete from public.sales_audit;

-- ---- Verifikasi cepat (semua harus 0) ----
--   select
--     (select count(*) from public.sales)             as sales,
--     (select count(*) from public.sale_addons)        as sale_addons,
--     (select count(*) from public.sale_cost_layers)   as cost_layers,
--     (select count(*) from public.stock_movements)    as movements,
--     (select count(*) from public.stock_batches)      as batches,
--     (select count(*) from public.stock_audit)        as stock_audit,
--     (select count(*) from public.sales_audit)        as sales_audit;

commit;
-- Jika ingin BATAL (tidak menyimpan perubahan), ganti baris 'commit;' di atas
-- menjadi 'rollback;' lalu jalankan ulang.

-- ============================================================
-- Opsional: cek posisi stok harus 0 di semua bahan setelah reset
--   select id_material, nama_material, quantity_left, status_stok
--     from public.material_stock order by id_material;
-- (status_stok akan 'habis' karena belum ada stok masuk — normal)
-- ============================================================
