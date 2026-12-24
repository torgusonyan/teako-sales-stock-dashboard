-- ============================================================
-- VERIFIKASI SKEMA — cek apakah semua migrasi (0001..0011) sudah terpasang.
-- Jalankan di SQL Editor kapan saja. Baris berstatus 'MISSING' = ada migrasi
-- yang belum/gagal dijalankan; jalankan ulang migrasi terkait (idempoten).
-- Tidak mengubah data apa pun (read-only).
-- ============================================================

with
-- 1) Tabel yang wajib ada
expected_tables(name) as (values
  ('profiles'),('products'),('sales'),('materials'),('stock_movements'),
  ('categories'),('cost_categories'),('operational_costs'),
  ('product_recipes'),('app_settings'),('sales_audit'),
  ('stock_batches'),('sale_cost_layers'),('sale_addons'),('addons'),('stock_audit')
),
-- 2) Kolom penting (tabel.kolom) yang sering jadi sumer masalah
expected_columns(tbl, col) as (values
  ('sales','hpp_snapshot'),      -- 0009: tanpa ini, HPP selalu 0
  ('sales','tanggal_beli'),      -- 0007: timestamptz
  ('sales','remarks'),           -- 0007
  ('sales','tipe_pembayaran'),
  ('products','harga_jual'),     -- 0004
  ('products','kategori'),       -- 0005
  ('products','harga_modal'),
  ('materials','kategori'),      -- 0005
  ('materials','harga_satuan'),
  ('categories','domain'),       -- 0005/0010 (PK prefix,domain)
  ('product_recipes','qty_used'),-- 0008
  ('stock_movements','unit_cost'),      -- 0012
  ('stock_batches','qty_remaining'),    -- 0012
  ('sale_cost_layers','subtotal_cost'), -- 0012
  ('sale_cost_layers','is_estimated_cost'), -- 0012
  ('sales','addons_total'),      -- 0013
  ('sale_addons','qty'),         -- 0013
  ('sale_addons','unit_price'),  -- 0013
  ('sale_addons','addon_id'),    -- 0014
  ('addons','harga_jual'),       -- 0014
  ('addons','qty_used')          -- 0014
),
-- 3) Fungsi wajib
expected_functions(name) as (values
  ('apply_sale_bom'),('bom_deduct'),('bom_reverse'),('create_resale_item'),
  ('current_role'),('handle_new_user'),('material_qty_left'),
  ('prevent_category_delete'),('product_hpp'),('rollback_sale_bom'),
  ('set_hpp_snapshot'),('set_material_id'),('set_nomor_penjualan'),
  ('set_product_id'),('update_sale_bom'),('validate_kategori'),
  ('create_batch_on_stockin'),('fifo_allocate'),  -- 0012
  ('apply_sale_fifo'),('reverse_sale_fifo'),       -- 0012
  ('apply_addon'),('on_addon_insert'),             -- 0013
  ('after_addon_insert'),('before_addon_delete'),  -- 0013
  ('addon_set_satuan'),                            -- 0014
  ('guard_sale_update'),('audit_sale_update'),('audit_sale_delete'), -- 0015
  ('delete_stockin'),('correct_stock')             -- 0016
),
-- 4) Trigger wajib
expected_triggers(name) as (values
  ('on_auth_user_created'),('trg_apply_sale_bom'),('trg_prevent_category_delete'),
  ('trg_rollback_sale_bom'),('trg_set_material_id'),  -- trg_set_hpp_snapshot di-drop di 0012 (HPP via FIFO)
  ('trg_set_nomor_penjualan'),('trg_set_product_id'),('trg_update_sale_bom'),
  ('trg_validate_kategori_material'),('trg_validate_kategori_product'),
  ('trg_create_batch_on_stockin'),  -- 0012
  ('trg_before_addon_insert'),('trg_after_addon_insert'), -- 0013
  ('trg_before_addon_delete'),      -- 0013
  ('trg_addon_set_satuan')          -- 0014
),
-- 5) View wajib
expected_views(name) as (values ('material_stock'))

-- ---- gabungkan semua hasil ----
select * from (
  select 'TABEL'    as jenis, t.name as objek,
         case when c.relname is not null then 'OK' else 'MISSING' end as status
  from expected_tables t
  left join pg_class c on c.relname = t.name and c.relkind = 'r'
    and c.relnamespace = 'public'::regnamespace

  union all
  select 'KOLOM', ec.tbl || '.' || ec.col,
         case when a.attname is not null then 'OK' else 'MISSING' end
  from expected_columns ec
  left join pg_attribute a
    on a.attrelid = ('public.' || ec.tbl)::regclass
   and a.attname = ec.col and a.attnum > 0 and not a.attisdropped

  union all
  select 'FUNGSI', ef.name,
         case when p.proname is not null then 'OK' else 'MISSING' end
  from expected_functions ef
  left join pg_proc p on p.proname = ef.name
    and p.pronamespace = 'public'::regnamespace

  union all
  select 'TRIGGER', et.name,
         case when tg.tgname is not null then 'OK' else 'MISSING' end
  from expected_triggers et
  left join pg_trigger tg on tg.tgname = et.name and not tg.tgisinternal

  union all
  select 'VIEW', ev.name,
         case when c.relname is not null then 'OK' else 'MISSING' end
  from expected_views ev
  left join pg_class c on c.relname = ev.name and c.relkind in ('v','m')
    and c.relnamespace = 'public'::regnamespace
) r
order by (status = 'OK'), jenis, objek;   -- MISSING tampil di atas
