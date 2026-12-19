-- ============================================================
-- BOM / Resep: penjualan sebagai sumber kebenaran -> auto-deduksi stok.
-- - product_recipes: komposisi bahan per produk (qty_used per 1 porsi)
-- - trigger pada sales INSERT: kurangi stok bahan (qty_used * quantity)
-- - trigger pada sales DELETE: kembalikan stok (rollback)
-- - mutasi stok dicatat di stock_movements dengan referensi invoice
-- - kebijakan stok negatif: warn-and-allow (default) / block (opsional)
-- Jalankan SETELAH 0007.
-- ============================================================

-- ---------- 1) Tabel resep (BOM) ----------
create table if not exists public.product_recipes (
  id           uuid primary key default gen_random_uuid(),
  id_product   text not null references public.products(id_product) on delete cascade,
  id_material  text not null references public.materials(id_material) on delete restrict,
  qty_used     numeric(14,4) not null default 0,   -- per 1 porsi produk, dalam satuan bahan
  created_at   timestamptz not null default now(),
  unique (id_product, id_material)
);

alter table public.product_recipes enable row level security;

drop policy if exists "read_recipes" on public.product_recipes;
create policy "read_recipes" on public.product_recipes
  for select to authenticated using (true);

drop policy if exists "write_recipes" on public.product_recipes;
create policy "write_recipes" on public.product_recipes
  for all to authenticated
  using (public.current_role() in ('editor','admin'))
  with check (public.current_role() in ('editor','admin'));

-- ---------- 2) Pengaturan aplikasi (kebijakan stok negatif) ----------
create table if not exists public.app_settings (
  key   text primary key,
  value text not null
);
insert into public.app_settings (key, value)
  values ('stock_policy', 'warn')      -- 'warn' = izinkan tapi tandai; 'block' = tolak
  on conflict (key) do nothing;

alter table public.app_settings enable row level security;
drop policy if exists "read_settings" on public.app_settings;
create policy "read_settings" on public.app_settings
  for select to authenticated using (true);
drop policy if exists "admin_write_settings" on public.app_settings;
create policy "admin_write_settings" on public.app_settings
  for all to authenticated
  using (public.current_role() = 'admin')
  with check (public.current_role() = 'admin');

-- ---------- 3) Tipe & referensi pada stock_movements ----------
-- tipe mutasi: 'in' (masuk), 'out' (keluar manual), 'sale' (auto BOM),
--              'rollback' (pembatalan), 'adjustment' (opname/koreksi), 'spoilage'
alter table public.stock_movements
  add column if not exists tipe_mutasi text not null default 'in',
  add column if not exists ref_sale_id uuid references public.sales(id) on delete set null;

-- ---------- 4) Fungsi: sisa stok saat ini untuk satu bahan ----------
create or replace function public.material_qty_left(mid text)
returns numeric language sql stable as $$
  select coalesce(sum(quantity_masuk), 0) - coalesce(sum(quantity_keluar), 0)
  from public.stock_movements where id_material = mid;
$$;

-- ---------- 5) Helper: terapkan deduksi BOM untuk satu penjualan ----------
create or replace function public.bom_deduct(
  p_sale_id uuid, p_product text, p_qty numeric, p_nomor text, p_tgl date
) returns void language plpgsql security definer set search_path = public as $$
declare
  r record;
  policy text;
  need numeric;
  left_now numeric;
begin
  select value into policy from public.app_settings where key = 'stock_policy';
  policy := coalesce(policy, 'warn');

  for r in
    select pr.id_material, pr.qty_used
    from public.product_recipes pr
    where pr.id_product = p_product
  loop
    need := r.qty_used * p_qty;
    if need <= 0 then
      continue;
    end if;

    if policy = 'block' then
      -- kunci baris mutasi bahan ini agar cek stok tidak balapan antar transaksi
      perform 1 from public.stock_movements
        where id_material = r.id_material for update;
      left_now := public.material_qty_left(r.id_material);
      if left_now - need < 0 then
        raise exception 'Stok % tidak cukup (sisa %, butuh %)', r.id_material, left_now, need;
      end if;
    end if;

    insert into public.stock_movements
      (id_material, quantity_keluar, keperluan, tipe_mutasi, ref_sale_id, tanggal_mutasi)
    values
      (r.id_material, need, 'Penjualan ' || coalesce(p_nomor, ''),
       'sale', p_sale_id, coalesce(p_tgl, current_date));
  end loop;
end;
$$;

-- ---------- 6) Helper: kembalikan (rollback) deduksi satu penjualan ----------
create or replace function public.bom_reverse(p_sale_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in
    select id_material, quantity_keluar
    from public.stock_movements
    where ref_sale_id = p_sale_id and tipe_mutasi = 'sale'
  loop
    insert into public.stock_movements
      (id_material, quantity_masuk, keperluan, tipe_mutasi, ref_sale_id, tanggal_mutasi)
    values
      (r.id_material, r.quantity_keluar, 'Pembatalan/penyesuaian penjualan',
       'rollback', p_sale_id, current_date);
  end loop;
  -- tandai mutasi 'sale' lama agar tidak diproses dua kali saat edit berulang
  update public.stock_movements
    set tipe_mutasi = 'sale_reversed'
    where ref_sale_id = p_sale_id and tipe_mutasi = 'sale';
end;
$$;

-- ---------- 7) Trigger INSERT: deduksi ----------
create or replace function public.apply_sale_bom()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.bom_deduct(new.id, new.id_product, new.quantity,
                            new.nomor_penjualan, new.tanggal_beli::date);
  return new;
end;
$$;

drop trigger if exists trg_apply_sale_bom on public.sales;
create trigger trg_apply_sale_bom
  after insert on public.sales
  for each row execute function public.apply_sale_bom();

-- ---------- 8) Trigger UPDATE: reverse lalu deduksi ulang bila qty/produk berubah ----------
create or replace function public.update_sale_bom()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.quantity is distinct from old.quantity
     or new.id_product is distinct from old.id_product then
    perform public.bom_reverse(old.id);
    perform public.bom_deduct(new.id, new.id_product, new.quantity,
                              new.nomor_penjualan, new.tanggal_beli::date);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_update_sale_bom on public.sales;
create trigger trg_update_sale_bom
  after update on public.sales
  for each row execute function public.update_sale_bom();

-- ---------- 9) Trigger DELETE: rollback ----------
create or replace function public.rollback_sale_bom()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.bom_reverse(old.id);
  return old;
end;
$$;

drop trigger if exists trg_rollback_sale_bom on public.sales;
create trigger trg_rollback_sale_bom
  before delete on public.sales
  for each row execute function public.rollback_sale_bom();

-- Catatan: material_stock (view) sudah menghitung sisa = masuk - keluar,
-- jadi mutasi 'sale'/'rollback' otomatis tercermin tanpa perubahan view.
