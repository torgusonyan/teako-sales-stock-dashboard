-- ============================================================
-- Add-on MASTER: definisikan add-on sekali (nama + harga jual + bahan + qty_used).
-- Kasir cukup memilih add-on -> harga jual terisi otomatis; bahan terkait
-- berkurang via FIFO. Menggantikan model add-on berbasis bahan langsung (0013).
--
-- Perubahan dari 0013 (forward-only, aman utk DB yang sudah menjalankan 0013):
--   * Tabel baru public.addons (master).
--   * sale_addons: tambah kolom addon_id (FK master) + addon_qty (jumlah ×N).
--     id_material kini NULLABLE (diisi dari master saat insert).
--   * Deduksi memakai addon.id_material & (addon.qty_used × addon_qty).
--   * unit_price di sale_addons tetap = harga jual yg di-SNAPSHOT saat penjualan.
-- Jalankan SETELAH 0013. Idempoten & transaksional.
-- ============================================================

begin;

-- ---------- 1) Master add-on ----------
create table if not exists public.addons (
  id          uuid primary key default gen_random_uuid(),
  nama        text not null,
  harga_jual  numeric(14,2) not null default 0,
  id_material text not null references public.materials(id_material) on delete restrict,
  qty_used    numeric(14,4) not null default 1,   -- jumlah bahan per 1 add-on (satuan bahan)
  satuan      text,
  aktif       boolean not null default true,
  created_at  timestamptz not null default now()
);

alter table public.addons enable row level security;
drop policy if exists "read_addons_master" on public.addons;
create policy "read_addons_master" on public.addons
  for select to authenticated using (true);
drop policy if exists "write_addons_master" on public.addons;
create policy "write_addons_master" on public.addons
  for all to authenticated
  using (public.current_role() in ('editor','admin'))
  with check (public.current_role() in ('editor','admin'));

-- isi satuan dari bahan bila kosong
create or replace function public.addon_set_satuan()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.satuan is null or new.satuan = '' then
    select satuan into new.satuan from public.materials where id_material = new.id_material;
  end if;
  return new;
end;
$$;
drop trigger if exists trg_addon_set_satuan on public.addons;
create trigger trg_addon_set_satuan
  before insert or update on public.addons
  for each row execute function public.addon_set_satuan();

-- ---------- 2) sale_addons: kolom master + jumlah ×N; id_material nullable ----------
alter table public.sale_addons
  add column if not exists addon_id  uuid references public.addons(id) on delete set null,
  add column if not exists addon_qty numeric(14,4) not null default 1;
alter table public.sale_addons
  alter column id_material drop not null;

-- ---------- 3) Trigger BEFORE insert: isi dari master ----------
-- Jika addon_id diberikan, ambil id_material, hitung qty = qty_used × addon_qty,
-- dan default unit_price dari master bila belum diisi.
create or replace function public.on_addon_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare m record;
begin
  if new.addon_id is not null then
    select * into m from public.addons where id = new.addon_id;
    if found then
      new.id_material := m.id_material;
      new.qty := m.qty_used * coalesce(new.addon_qty, 1);
      if new.unit_price is null or new.unit_price = 0 then
        new.unit_price := m.harga_jual;
      end if;
      if new.satuan is null or new.satuan = '' then
        new.satuan := m.satuan;
      end if;
    end if;
  end if;
  -- fallback (jalur lama berbasis bahan langsung): salin satuan dari bahan
  if new.satuan is null or new.satuan = '' then
    select satuan into new.satuan from public.materials where id_material = new.id_material;
  end if;
  return new;
end;
$$;
-- (trigger trg_before_addon_insert sudah ada dari 0013; fungsi di-replace saja)

-- ---------- 4) after_addon_insert: omzet = addon_qty × unit_price ----------
-- Catatan: untuk jalur master, omzet = jumlah add-on (×N) × harga jual add-on,
-- BUKAN qty bahan. new.qty (qty bahan) hanya untuk deduksi FIFO.
create or replace function public.after_addon_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare rev numeric;
begin
  perform public.apply_addon(new.id);   -- deduksi fisik + FIFO + hpp_snapshot (pakai new.qty bahan)
  rev := coalesce(new.addon_qty, 1) * coalesce(new.unit_price, 0);
  -- jalur lama (tanpa addon_id): omzet = qty bahan × unit_price
  if new.addon_id is null then
    rev := coalesce(new.qty, 0) * coalesce(new.unit_price, 0);
  end if;
  update public.sales
    set addons_total = coalesce(addons_total, 0) + rev
    where id = new.sale_id;
  return new;
end;
$$;

-- ---------- 5) before_addon_delete: omzet dibalik sesuai jalur ----------
create or replace function public.before_addon_delete()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  l record;
  back_cost numeric := 0;
  rev numeric;
  sale_exists boolean;
begin
  select exists(select 1 from public.sales where id = old.sale_id) into sale_exists;
  if not sale_exists then
    return old;   -- penjualan induk dihapus; pembalikan ditangani di level sales
  end if;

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

  insert into public.stock_movements
    (id_material, quantity_masuk, keperluan, tipe_mutasi, ref_sale_id, tanggal_mutasi)
  values
    (old.id_material, old.qty, 'Pembatalan add-on', 'rollback', old.sale_id, current_date);

  rev := case when old.addon_id is null
              then coalesce(old.qty,0) * coalesce(old.unit_price,0)
              else coalesce(old.addon_qty,1) * coalesce(old.unit_price,0) end;

  update public.sales
    set hpp_snapshot = greatest(coalesce(hpp_snapshot,0) - back_cost, 0),
        addons_total = greatest(coalesce(addons_total,0) - rev, 0)
    where id = old.sale_id;
  return old;
end;
$$;

commit;

-- ============================================================
-- VERIFIKASI (read-only):
--   begin;
--   select * from public.addons order by nama;
--   select s.nomor_penjualan, s.addons_total, s.hpp_snapshot,
--          sa.addon_id, sa.addon_qty, sa.id_material, sa.qty, sa.unit_price
--     from public.sales s join public.sale_addons sa on sa.sale_id = s.id
--     order by s.tanggal_beli desc;
--   rollback;
-- ============================================================
