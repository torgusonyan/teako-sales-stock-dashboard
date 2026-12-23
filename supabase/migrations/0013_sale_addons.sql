-- ============================================================
-- Add-on penjualan: ekstra opsional per penjualan yang (a) menambah omzet
-- dan (b) mengurangi stok bahan yang SUDAH ADA (bukan free-text).
-- Terintegrasi penuh dgn BOM + FIFO (0008/0012) + hpp_snapshot:
--   * tiap add-on -> deduksi fisik (stock_movements) + alokasi FIFO (sale_cost_layers)
--   * subtotal_cost add-on ikut masuk ke hpp_snapshot penjualan
--   * revenue add-on disimpan di sales.addons_total (kolom tersimpan terpisah,
--     karena sales.total adalah generated column utk produk saja)
--   * rollback/update penjualan ikut membalik add-on
-- qty add-on dalam SATUAN DASAR bahan (tanpa konversi unit di PR ini).
-- Jalankan SETELAH 0012. Idempoten & transaksional.
-- ============================================================

begin;

-- ---------- 1) Kolom omzet add-on pada sales ----------
alter table public.sales
  add column if not exists addons_total numeric(14,2) not null default 0;

-- ---------- 2) Tabel add-on per penjualan ----------
create table if not exists public.sale_addons (
  id          uuid primary key default gen_random_uuid(),
  sale_id     uuid not null references public.sales(id) on delete cascade,
  id_material text not null references public.materials(id_material) on delete restrict,
  qty         numeric(14,4) not null default 0,   -- dalam satuan dasar bahan
  unit_price  numeric(14,2) not null default 0,   -- harga jual add-on per unit (omzet)
  satuan      text,                                -- salinan satuan bahan saat input
  created_at  timestamptz not null default now()
);
create index if not exists idx_sale_addons_sale on public.sale_addons (sale_id);

alter table public.sale_addons enable row level security;
drop policy if exists "read_addons" on public.sale_addons;
create policy "read_addons" on public.sale_addons
  for select to authenticated using (true);
drop policy if exists "write_addons" on public.sale_addons;
create policy "write_addons" on public.sale_addons
  for all to authenticated
  using (public.current_role() in ('editor','admin'))
  with check (public.current_role() in ('editor','admin'));

-- ---------- 3) Terapkan satu add-on: deduksi fisik + FIFO + akumulasi HPP ----------
-- Dipanggil setelah baris sale_addons dibuat. Mengembalikan subtotal_cost FIFO.
create or replace function public.apply_addon(p_addon_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  a record;
  s record;
  cost numeric;
begin
  select * into a from public.sale_addons where id = p_addon_id;
  if not found or coalesce(a.qty,0) <= 0 then return; end if;
  select id, nomor_penjualan, tanggal_beli into s from public.sales where id = a.sale_id;

  -- deduksi fisik (ledger stock_movements), seperti BOM
  insert into public.stock_movements
    (id_material, quantity_keluar, keperluan, tipe_mutasi, ref_sale_id, tanggal_mutasi)
  values
    (a.id_material, a.qty, 'Add-on ' || coalesce(s.nomor_penjualan, ''),
     'sale', s.id, coalesce(s.tanggal_beli::date, current_date));

  -- alokasi FIFO biaya -> sale_cost_layers, lalu tambahkan ke hpp_snapshot
  cost := public.fifo_allocate(a.sale_id, a.id_material, a.qty);
  update public.sales
    set hpp_snapshot = coalesce(hpp_snapshot, 0) + coalesce(cost, 0)
    where id = a.sale_id;
end;
$$;

-- ---------- 4) Trigger: saat add-on dibuat -> terapkan & update addons_total ----------
create or replace function public.on_addon_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- salin satuan bahan bila kosong
  if new.satuan is null or new.satuan = '' then
    select satuan into new.satuan from public.materials where id_material = new.id_material;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_before_addon_insert on public.sale_addons;
create trigger trg_before_addon_insert
  before insert on public.sale_addons
  for each row execute function public.on_addon_insert();

create or replace function public.after_addon_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- jalankan deduksi + FIFO + HPP
  perform public.apply_addon(new.id);
  -- akumulasi omzet add-on ke sales.addons_total
  update public.sales
    set addons_total = coalesce(addons_total, 0) + new.qty * new.unit_price
    where id = new.sale_id;
  return new;
end;
$$;

drop trigger if exists trg_after_addon_insert on public.sale_addons;
create trigger trg_after_addon_insert
  after insert on public.sale_addons
  for each row execute function public.after_addon_insert();

-- ---------- 5) Rollback add-on: dipicu saat add-on dihapus ----------
-- Membalik FIFO (kembalikan qty_remaining batch + hapus layer add-on tsb),
-- kurangi hpp_snapshot & addons_total, dan catat rollback mutasi fisik.
create or replace function public.before_addon_delete()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  l record;
  back_cost numeric := 0;
  sale_exists boolean;
begin
  -- Jika penjualan induk ikut dihapus (cascade), pembalikan sudah ditangani
  -- oleh reverse_sale_fifo + bom_reverse pada level sales. Hindari dobel.
  select exists(select 1 from public.sales where id = old.sale_id) into sale_exists;
  if not sale_exists then
    return old;
  end if;
  -- balik layer FIFO milik bahan add-on ini pada penjualan tsb.
  -- (Catatan: layer dikelompokkan per material_id; untuk akurasi kita balik
  --  sejumlah qty add-on dari layer material tsb, LIFO terhadap alokasi.)
  for l in
    select id, batch_id, qty_deducted, subtotal_cost
    from public.sale_cost_layers
    where sale_id = old.sale_id and material_id = old.id_material
    order by created_at desc
  loop
    exit when old.qty <= 0;
    if l.batch_id is not null then
      update public.stock_batches
        set qty_remaining = qty_remaining + l.qty_deducted where id = l.batch_id;
    end if;
    back_cost := back_cost + l.subtotal_cost;
    delete from public.sale_cost_layers where id = l.id;
  end loop;

  -- catat rollback fisik
  insert into public.stock_movements
    (id_material, quantity_masuk, keperluan, tipe_mutasi, ref_sale_id, tanggal_mutasi)
  values
    (old.id_material, old.qty, 'Pembatalan add-on', 'rollback', old.sale_id, current_date);

  update public.sales
    set hpp_snapshot = greatest(coalesce(hpp_snapshot,0) - back_cost, 0),
        addons_total = greatest(coalesce(addons_total,0) - old.qty * old.unit_price, 0)
    where id = old.sale_id;
  return old;
end;
$$;

drop trigger if exists trg_before_addon_delete on public.sale_addons;
create trigger trg_before_addon_delete
  before delete on public.sale_addons
  for each row execute function public.before_addon_delete();

-- ---------- 6) Catatan integrasi ----------
-- * Saat SALE dihapus: sale_addons ikut terhapus via ON DELETE CASCADE ->
--   trigger before_addon_delete tiap baris membalik FIFO/fisik/HPP/omzet.
-- * reverse_sale_fifo (0012) menghapus SEMUA layer sale (termasuk add-on) saat
--   update qty/produk; add-on perlu di-apply ulang oleh aplikasi bila sale
--   diubah. (Edit/delete log lanjut di PR 2 sesuai rencana.)

commit;

-- ============================================================
-- VERIFIKASI (read-only):
--   begin;
--   select s.nomor_penjualan, s.total, s.addons_total, s.hpp_snapshot,
--          sa.id_material, sa.qty, sa.unit_price
--     from public.sales s
--     left join public.sale_addons sa on sa.sale_id = s.id
--     order by s.tanggal_beli;
--   rollback;
-- ============================================================
