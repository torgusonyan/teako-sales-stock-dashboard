-- ============================================================
-- FIFO inventory costing — ledger-only (kasir tidak memilih batch).
-- Konsumsi batch selalu urut FIFO: received_at ASC, created_at ASC, id ASC.
-- Terintegrasi dgn BOM (0008) & hpp_snapshot (0009):
--   * HPP penjualan = Σ sale_cost_layers.subtotal_cost (dikunci per penjualan).
--   * hpp_snapshot lama (BEFORE trigger) DIGANTI oleh alur FIFO ini.
--   * product_hpp() (0009) TETAP ada hanya untuk PRATINJAU di kartu produk.
-- Kebijakan stok kurang: warn-and-allow (tidak memblokir) + tandai estimasi.
-- Jalankan SETELAH 0011. Idempoten & transaksional.
-- ============================================================

begin;

-- ---------- 1) unit_cost pada stock_movements (harga beli per satuan utk batch) ----------
alter table public.stock_movements
  add column if not exists unit_cost numeric(14,2);

-- ---------- 2) Tabel batch stok (ledger biaya FIFO) ----------
create table if not exists public.stock_batches (
  id            uuid primary key default gen_random_uuid(),
  material_id   text not null references public.materials(id_material) on delete cascade,
  mutation_id   uuid references public.stock_movements(id) on delete set null,
  qty_received  numeric(14,4) not null default 0,
  qty_remaining numeric(14,4) not null default 0,
  unit_cost     numeric(14,2) not null default 0,
  received_at   timestamptz not null default now(),
  created_at    timestamptz not null default now()
);
create index if not exists idx_stock_batches_fifo
  on public.stock_batches (material_id, received_at, created_at, id);

alter table public.stock_batches enable row level security;
drop policy if exists "read_batches" on public.stock_batches;
create policy "read_batches" on public.stock_batches
  for select to authenticated using (true);
drop policy if exists "write_batches" on public.stock_batches;
create policy "write_batches" on public.stock_batches
  for all to authenticated
  using (public.current_role() in ('editor','admin'))
  with check (public.current_role() in ('editor','admin'));

-- ---------- 3) Lapisan biaya per penjualan (audit FIFO) ----------
create table if not exists public.sale_cost_layers (
  id                 uuid primary key default gen_random_uuid(),
  sale_id            uuid not null references public.sales(id) on delete cascade,
  material_id        text not null references public.materials(id_material) on delete restrict,
  batch_id           uuid references public.stock_batches(id) on delete set null,
  qty_deducted       numeric(14,4) not null default 0,
  unit_cost_snapshot numeric(14,2) not null default 0,
  subtotal_cost      numeric(14,2) not null default 0,
  is_estimated_cost  boolean not null default false,
  unallocated_qty    numeric(14,4) not null default 0,
  created_at         timestamptz not null default now()
);
create index if not exists idx_sale_cost_layers_sale on public.sale_cost_layers (sale_id);

alter table public.sale_cost_layers enable row level security;
drop policy if exists "read_layers" on public.sale_cost_layers;
create policy "read_layers" on public.sale_cost_layers
  for select to authenticated using (true);
drop policy if exists "write_layers" on public.sale_cost_layers;
create policy "write_layers" on public.sale_cost_layers
  for all to authenticated
  using (public.current_role() in ('editor','admin'))
  with check (public.current_role() in ('editor','admin'));

-- ---------- 4) Trigger: setiap stok masuk ('in') membuat batch ----------
create or replace function public.create_batch_on_stockin()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_cost numeric;
begin
  if new.tipe_mutasi = 'in' and coalesce(new.quantity_masuk, 0) > 0 then
    -- harga batch: unit_cost mutasi -> fallback harga_satuan bahan saat ini.
    select coalesce(new.unit_cost, m.harga_satuan, 0)
      into v_cost from public.materials m where m.id_material = new.id_material;
    insert into public.stock_batches
      (material_id, mutation_id, qty_received, qty_remaining, unit_cost, received_at)
    values
      (new.id_material, new.id, new.quantity_masuk, new.quantity_masuk,
       coalesce(v_cost, 0),
       coalesce(new.tanggal_tiba::timestamptz, new.tanggal_pembelian::timestamptz, now()));
  end if;
  return new;
end;
$$;

drop trigger if exists trg_create_batch_on_stockin on public.stock_movements;
create trigger trg_create_batch_on_stockin
  after insert on public.stock_movements
  for each row execute function public.create_batch_on_stockin();

-- ---------- 5) Inti FIFO: alokasikan kebutuhan satu bahan ke batch, buat layer ----------
-- Mengurangi qty_remaining batch urut FIFO; sisa yg tak teralokasi -> estimasi.
create or replace function public.fifo_allocate(
  p_sale_id uuid, p_material text, p_need numeric
) returns numeric language plpgsql security definer set search_path = public as $$
declare
  b record;
  take numeric;
  remaining numeric := p_need;
  v_cost numeric;
  v_total_cost numeric := 0;
begin
  if p_need <= 0 then return 0; end if;

  -- 1) konsumsi batch tersedia secara FIFO (kunci baris agar aman konkuren)
  for b in
    select id, qty_remaining, unit_cost
    from public.stock_batches
    where material_id = p_material and qty_remaining > 0
    order by received_at asc, created_at asc, id asc
    for update
  loop
    exit when remaining <= 0;
    take := least(remaining, b.qty_remaining);
    update public.stock_batches
      set qty_remaining = qty_remaining - take
      where id = b.id;
    insert into public.sale_cost_layers
      (sale_id, material_id, batch_id, qty_deducted, unit_cost_snapshot, subtotal_cost)
    values
      (p_sale_id, p_material, b.id, take, b.unit_cost, take * b.unit_cost);
    v_total_cost := v_total_cost + take * b.unit_cost;
    remaining := remaining - take;
  end loop;

  -- 2) sisa tak teralokasi -> estimasi (warn-and-allow). batch_id NULL.
  if remaining > 0 then
    -- biaya estimasi: unit_cost batch terakhir -> fallback harga_satuan bahan.
    select unit_cost into v_cost
      from public.stock_batches
      where material_id = p_material
      order by received_at desc, created_at desc, id desc
      limit 1;
    if v_cost is null then
      select harga_satuan into v_cost
        from public.materials where id_material = p_material;
    end if;
    v_cost := coalesce(v_cost, 0);
    insert into public.sale_cost_layers
      (sale_id, material_id, batch_id, qty_deducted, unit_cost_snapshot,
       subtotal_cost, is_estimated_cost, unallocated_qty)
    values
      (p_sale_id, p_material, null, remaining, v_cost,
       remaining * v_cost, true, remaining);
    v_total_cost := v_total_cost + remaining * v_cost;
  end if;

  return v_total_cost;
end;
$$;

-- ---------- 6) Terapkan FIFO utk seluruh BOM satu penjualan, set hpp_snapshot ----------
create or replace function public.apply_sale_fifo(p_sale_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  s record;
  r record;
  need numeric;
  total_hpp numeric := 0;
begin
  select id, id_product, quantity, nomor_penjualan, tanggal_beli
    into s from public.sales where id = p_sale_id;
  if not found or s.id_product is null then return; end if;

  for r in
    select pr.id_material, pr.qty_used
    from public.product_recipes pr
    where pr.id_product = s.id_product
  loop
    need := r.qty_used * coalesce(s.quantity, 0);
    if need <= 0 then continue; end if;
    total_hpp := total_hpp + public.fifo_allocate(p_sale_id, r.id_material, need);
  end loop;

  update public.sales set hpp_snapshot = coalesce(total_hpp, 0) where id = p_sale_id;
end;
$$;

-- ---------- 7) Pembalikan FIFO: kembalikan qty_remaining & hapus layer ----------
create or replace function public.reverse_sale_fifo(p_sale_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare l record;
begin
  for l in
    select batch_id, qty_deducted
    from public.sale_cost_layers
    where sale_id = p_sale_id and batch_id is not null
  loop
    update public.stock_batches
      set qty_remaining = qty_remaining + l.qty_deducted
      where id = l.batch_id;
  end loop;
  delete from public.sale_cost_layers where sale_id = p_sale_id;
end;
$$;

-- ---------- 8) Ganti trigger BOM lama: deduksi fisik + FIFO biaya ----------
-- Catatan: bom_deduct (0008) tetap mencatat stock_movements 'sale' (ledger fisik,
-- dipakai view material_stock). FIFO mengurus ledger BIAYA (batch + layer + hpp).
-- INSERT: jalankan FIFO sesudah BOM fisik.
create or replace function public.apply_sale_bom()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.bom_deduct(new.id, new.id_product, new.quantity,
                            new.nomor_penjualan, new.tanggal_beli::date);
  perform public.apply_sale_fifo(new.id);
  return new;
end;
$$;

-- UPDATE: balik fisik & biaya lalu terapkan ulang keduanya bila qty/produk berubah.
create or replace function public.update_sale_bom()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.quantity is distinct from old.quantity
     or new.id_product is distinct from old.id_product then
    perform public.bom_reverse(old.id);
    perform public.reverse_sale_fifo(old.id);
    perform public.bom_deduct(new.id, new.id_product, new.quantity,
                              new.nomor_penjualan, new.tanggal_beli::date);
    perform public.apply_sale_fifo(new.id);
  end if;
  return new;
end;
$$;

-- DELETE: balik fisik & biaya. (layer dihapus; sale_cost_layers juga ON DELETE CASCADE)
create or replace function public.rollback_sale_bom()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.bom_reverse(old.id);
  perform public.reverse_sale_fifo(old.id);
  return old;
end;
$$;

-- ---------- 9) Nonaktifkan snapshot HPP lama (BEFORE) agar tak bentrok ----------
-- HPP kini di-set oleh apply_sale_fifo (AFTER). Trigger lama di-drop.
drop trigger if exists trg_set_hpp_snapshot on public.sales;

-- ---------- 10) Backfill (opsi 2b): satu batch per stok-masuk 'in' yg ada ----------
-- Harga memakai harga_satuan bahan SAAT INI (biaya per-mutasi historis tak tersimpan).
-- Hanya jika belum ada batch untuk mutasi tsb (idempoten via mutation_id).
insert into public.stock_batches
  (material_id, mutation_id, qty_received, qty_remaining, unit_cost, received_at)
select sm.id_material, sm.id, sm.quantity_masuk, sm.quantity_masuk,
       coalesce(sm.unit_cost, m.harga_satuan, 0),
       coalesce(sm.tanggal_tiba::timestamptz, sm.tanggal_pembelian::timestamptz, sm.created_at)
from public.stock_movements sm
join public.materials m on m.id_material = sm.id_material
where sm.tipe_mutasi = 'in'
  and coalesce(sm.quantity_masuk, 0) > 0
  and not exists (select 1 from public.stock_batches b where b.mutation_id = sm.id);

commit;

-- ============================================================
-- VERIFIKASI CEPAT (jalankan terpisah; tidak mengubah data):
--   begin;
--   select material_id, qty_received, qty_remaining, unit_cost, received_at
--     from public.stock_batches order by material_id, received_at;
--   select s.nomor_penjualan, s.hpp_snapshot,
--          scl.material_id, scl.qty_deducted, scl.unit_cost_snapshot,
--          scl.subtotal_cost, scl.is_estimated_cost, scl.unallocated_qty
--     from public.sales s
--     left join public.sale_cost_layers scl on scl.sale_id = s.id
--     order by s.tanggal_beli;
--   rollback;   -- read-only, tak ada perubahan
-- ============================================================
