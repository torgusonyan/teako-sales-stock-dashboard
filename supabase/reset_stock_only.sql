-- ============================================================
-- RESET STOK SAJA (penjualan sudah dihapus sebelumnya).
-- Mengosongkan ledger stok fisik + batch FIFO + audit koreksi stok.
-- TIDAK menyentuh sales/add-on (sudah kosong), materials, products, dll.
--
-- PENTING: stok punya DUA ledger yang saling terkait —
--   * stock_movements  (fisik: in/out/sale/adjustment -> dipakai view material_stock)
--   * stock_batches     (biaya FIFO: qty_remaining per batch)
-- Menghapus salah satu saja membuat FIFO tidak konsisten (batch lama 'menggantung'
-- dan akan dikonsumsi penjualan berikutnya -> HPP salah). Maka kita hapus KEDUANYA.
--
-- AMAN & ATOMIK: BEGIN ... COMMIT. Ganti COMMIT -> ROLLBACK bila mau membatalkan.
-- ============================================================

begin;

-- Pengaman: pastikan tak ada cost layer tersisa yang menunjuk batch (harus 0
-- karena penjualan sudah dihapus). Bila masih ada, hentikan agar tak merusak data.
do $$
declare n int;
begin
  select count(*) into n from public.sale_cost_layers;
  if n > 0 then
    raise exception 'Masih ada % baris sale_cost_layers (penjualan belum bersih). Batalkan & cek dulu.', n;
  end if;
end $$;

-- 1) batch FIFO
delete from public.stock_batches;

-- 2) ledger fisik (semua tipe: in/out/sale/adjustment/rollback)
delete from public.stock_movements;

-- 3) audit koreksi stok (trial)
delete from public.stock_audit;

-- ---- Verifikasi (semua harus 0) ----
--   select
--     (select count(*) from public.stock_movements) as movements,
--     (select count(*) from public.stock_batches)   as batches,
--     (select count(*) from public.stock_audit)     as stock_audit;
--   -- posisi stok semua bahan harus 0 / 'habis':
--   select id_material, nama_material, quantity_left, status_stok
--     from public.material_stock order by id_material;

commit;
-- Ganti 'commit;' -> 'rollback;' untuk membatalkan tanpa menyimpan.
