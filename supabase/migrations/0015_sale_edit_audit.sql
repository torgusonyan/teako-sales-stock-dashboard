-- ============================================================
-- Edit/Hapus penjualan (editor+admin) + audit.
-- Aturan: penjualan yang MEMILIKI add-on TIDAK boleh diubah qty/produk
--   (kebijakan: hapus & input ulang). Ini menghindari re-apply add-on yang
--   rumit saat FIFO di-reverse. Delete tetap boleh (membalik semuanya).
-- Audit: setiap UPDATE field penting & DELETE dicatat ke public.sales_audit.
-- Jalankan SETELAH 0014. Idempoten & transaksional.
-- ============================================================

begin;

-- ---------- 1) Guard: blokir update qty/produk bila ada add-on ----------
-- Dijalankan sebelum update_sale_bom (urut nama trigger). Kita pakai trigger
-- BEFORE UPDATE terpisah yang mengangkat error bila melanggar.
create or replace function public.guard_sale_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (new.quantity is distinct from old.quantity
      or new.id_product is distinct from old.id_product)
     and exists (select 1 from public.sale_addons where sale_id = old.id) then
    raise exception 'Penjualan dengan add-on tidak bisa diubah qty/produk. Hapus & input ulang.';
  end if;
  return new;
end;
$$;

-- Nama 'a_guard...' agar jalan sebelum trigger lain (urutan alfabetis Postgres).
drop trigger if exists a_guard_sale_update on public.sales;
create trigger a_guard_sale_update
  before update on public.sales
  for each row execute function public.guard_sale_update();

-- ---------- 2) Audit UPDATE: catat field yang berubah ----------
create or replace function public.audit_sale_update()
returns trigger language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if new.quantity is distinct from old.quantity then
    insert into public.sales_audit (sale_id, field, old_value, new_value, changed_by)
    values (new.id, 'quantity', old.quantity::text, new.quantity::text, uid);
  end if;
  if new.harga_satuan is distinct from old.harga_satuan then
    insert into public.sales_audit (sale_id, field, old_value, new_value, changed_by)
    values (new.id, 'harga_satuan', old.harga_satuan::text, new.harga_satuan::text, uid);
  end if;
  if new.discount is distinct from old.discount then
    insert into public.sales_audit (sale_id, field, old_value, new_value, changed_by)
    values (new.id, 'discount', old.discount::text, new.discount::text, uid);
  end if;
  if new.tipe_pembayaran is distinct from old.tipe_pembayaran then
    insert into public.sales_audit (sale_id, field, old_value, new_value, changed_by)
    values (new.id, 'tipe_pembayaran', old.tipe_pembayaran, new.tipe_pembayaran, uid);
  end if;
  if new.remarks is distinct from old.remarks then
    insert into public.sales_audit (sale_id, field, old_value, new_value, changed_by)
    values (new.id, 'remarks', old.remarks, new.remarks, uid);
  end if;
  if new.id_product is distinct from old.id_product then
    insert into public.sales_audit (sale_id, field, old_value, new_value, changed_by)
    values (new.id, 'id_product', old.id_product, new.id_product, uid);
  end if;
  if new.tanggal_beli is distinct from old.tanggal_beli then
    insert into public.sales_audit (sale_id, field, old_value, new_value, changed_by)
    values (new.id, 'tanggal_beli', old.tanggal_beli::text, new.tanggal_beli::text, uid);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_audit_sale_update on public.sales;
create trigger trg_audit_sale_update
  after update on public.sales
  for each row execute function public.audit_sale_update();

-- ---------- 3) Audit DELETE: catat penghapusan ----------
-- sales_audit.sale_id FK ON DELETE CASCADE -> agar baris audit tak ikut terhapus
-- saat sale dihapus, lepas FK-nya (biarkan sale_id menggantung sbg catatan).
alter table public.sales_audit
  drop constraint if exists sales_audit_sale_id_fkey;

create or replace function public.audit_sale_delete()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.sales_audit (sale_id, field, old_value, new_value, changed_by)
  values (old.id, 'DELETED',
          coalesce(old.nomor_penjualan,'') || ' | produk ' || coalesce(old.id_product,'') ||
          ' | qty ' || coalesce(old.quantity::text,'') || ' | total ' || coalesce(old.total::text,''),
          null, auth.uid());
  return old;
end;
$$;

-- BEFORE delete agar baris sales masih ada saat insert audit (FK sudah dilepas,
-- tapi tetap aman). Urut setelah a_guard & sebelum cascade.
drop trigger if exists trg_audit_sale_delete on public.sales;
create trigger trg_audit_sale_delete
  before delete on public.sales
  for each row execute function public.audit_sale_delete();

-- ---------- 4) RLS sales_audit: baca editor+admin, tulis via trigger (definer) ----------
alter table public.sales_audit enable row level security;
drop policy if exists "read_sales_audit" on public.sales_audit;
create policy "read_sales_audit" on public.sales_audit
  for select to authenticated
  using (public.current_role() in ('editor','admin'));

commit;

-- ============================================================
-- VERIFIKASI (read-only):
--   begin;
--   select sale_id, field, old_value, new_value, changed_at
--     from public.sales_audit order by changed_at desc limit 20;
--   rollback;
-- ============================================================
