-- ============================================================
-- Koreksi Stok (FIFO-safe):
--   1) Hapus stok-masuk HANYA bila batch-nya BELUM terpakai sama sekali
--      (qty_remaining = qty_received). Bila sudah terpakai -> ditolak.
--   2) Koreksi/Opname: mutasi 'adjustment' (tambah/kurangi) dgn integrasi batch:
--        - tambah  -> buat batch baru (seperti stok-masuk) via trigger yg ada.
--        - kurangi -> konsumsi batch FIFO (kurangi qty_remaining), tanpa HPP sale.
--   3) Audit: public.stock_audit mencatat hapus & koreksi (siapa/kapan/alasan).
-- Jalankan SETELAH 0015. Idempoten & transaksional.
-- ============================================================

begin;

-- ---------- tipe_mutasi: izinkan 'adjustment' (sudah dipakai sbg default text) ----------
-- (kolom tipe_mutasi bebas text; tak ada check constraint yang menghalangi)

-- ---------- 1) Audit koreksi stok ----------
create table if not exists public.stock_audit (
  id          uuid primary key default gen_random_uuid(),
  id_material text,
  aksi        text not null,            -- 'delete_stockin' | 'adjust_in' | 'adjust_out'
  qty         numeric(14,4),
  alasan      text,
  changed_by  uuid references auth.users(id),
  changed_at  timestamptz not null default now()
);
alter table public.stock_audit enable row level security;
drop policy if exists "read_stock_audit" on public.stock_audit;
create policy "read_stock_audit" on public.stock_audit
  for select to authenticated using (public.current_role() in ('editor','admin'));
drop policy if exists "write_stock_audit" on public.stock_audit;
create policy "write_stock_audit" on public.stock_audit
  for all to authenticated
  using (public.current_role() in ('editor','admin'))
  with check (public.current_role() in ('editor','admin'));

-- ---------- 2) Hapus stok-masuk bila batch belum tersentuh ----------
create or replace function public.delete_stockin(p_movement_id uuid, p_alasan text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  mv record;
  b  record;
begin
  select * into mv from public.stock_movements where id = p_movement_id;
  if not found then raise exception 'Mutasi tidak ditemukan'; end if;
  if mv.tipe_mutasi <> 'in' then
    raise exception 'Hanya stok-masuk yang bisa dihapus lewat fungsi ini';
  end if;

  -- batch dari mutasi ini
  select * into b from public.stock_batches where mutation_id = p_movement_id;
  if found then
    if b.qty_remaining <> b.qty_received then
      raise exception 'Batch sudah terpakai sebagian (sisa % dari %). Gunakan Koreksi Stok.',
        b.qty_remaining, b.qty_received;
    end if;
    delete from public.stock_batches where id = b.id;
  end if;

  insert into public.stock_audit (id_material, aksi, qty, alasan, changed_by)
  values (mv.id_material, 'delete_stockin', mv.quantity_masuk, p_alasan, auth.uid());

  delete from public.stock_movements where id = p_movement_id;
end;
$$;

-- ---------- 3) Koreksi stok: tambah / kurangi ----------
-- arah: 'in' (tambah) atau 'out' (kurangi). 'in' membuat batch via trigger
-- create_batch_on_stockin? -> tidak, itu hanya utk tipe 'in'. Agar adjustment-in
-- juga membuat batch, kita insert movement tipe 'in' (stok-masuk koreksi) supaya
-- konsisten dgn ledger biaya. adjustment-out mengurangi batch FIFO.
create or replace function public.correct_stock(
  p_material text,
  p_arah     text,            -- 'in' | 'out'
  p_qty      numeric,
  p_unit_cost numeric default null,  -- hanya utk 'in'
  p_alasan   text default null
) returns void language plpgsql security definer set search_path = public as $$
declare
  remaining numeric := p_qty;
  b record;
  take numeric;
begin
  if coalesce(p_qty,0) <= 0 then raise exception 'Qty harus > 0'; end if;

  if p_arah = 'in' then
    -- stok-masuk koreksi: trigger create_batch_on_stockin akan membuat batch.
    insert into public.stock_movements
      (id_material, quantity_masuk, unit_cost, keperluan, tipe_mutasi, tanggal_mutasi)
    values
      (p_material, p_qty, p_unit_cost, coalesce('Koreksi (+): ' || p_alasan, 'Koreksi tambah'),
       'in', current_date);
    insert into public.stock_audit (id_material, aksi, qty, alasan, changed_by)
    values (p_material, 'adjust_in', p_qty, p_alasan, auth.uid());

  elsif p_arah = 'out' then
    -- catat mutasi keluar (ledger fisik)
    insert into public.stock_movements
      (id_material, quantity_keluar, keperluan, tipe_mutasi, tanggal_mutasi)
    values
      (p_material, p_qty, coalesce('Koreksi (-): ' || p_alasan, 'Koreksi kurang'),
       'adjustment', current_date);
    -- konsumsi batch FIFO agar ledger biaya ikut turun (tanpa HPP penjualan)
    for b in
      select id, qty_remaining from public.stock_batches
      where material_id = p_material and qty_remaining > 0
      order by received_at asc, created_at asc, id asc
      for update
    loop
      exit when remaining <= 0;
      take := least(remaining, b.qty_remaining);
      update public.stock_batches set qty_remaining = qty_remaining - take where id = b.id;
      remaining := remaining - take;
    end loop;
    -- sisa yg tak ada batch -> dibiarkan (stok fisik tetap turun; batch sudah habis)
    insert into public.stock_audit (id_material, aksi, qty, alasan, changed_by)
    values (p_material, 'adjust_out', p_qty, p_alasan, auth.uid());

  else
    raise exception 'Arah koreksi harus in atau out';
  end if;
end;
$$;

commit;

-- ============================================================
-- VERIFIKASI (read-only):
--   begin;
--   select * from public.stock_audit order by changed_at desc limit 20;
--   rollback;
-- ============================================================
