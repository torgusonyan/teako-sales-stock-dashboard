-- ============================================================
-- Perubahan model penjualan v2:
-- 7) tanggal_beli -> timestamptz, default now() (sampai detik), server-side
-- 8) tipe_pembayaran dibatasi: qris / tunai
-- 9) bank_tujuan -> remarks (nullable)
-- + audit log untuk koreksi tanggal oleh admin
-- Jalankan SETELAH 0006 (atau setelah 0005 bila PR A belum di-merge).
-- ============================================================

-- ---------- 9) rename bank_tujuan -> remarks ----------
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='sales' and column_name='bank_tujuan'
  ) then
    alter table public.sales rename column bank_tujuan to remarks;
  end if;
end $$;

-- ---------- 7) tanggal_beli jadi timestamptz + default now() ----------
alter table public.sales
  alter column tanggal_beli type timestamptz
    using (tanggal_beli::timestamptz),
  alter column tanggal_beli set default now();

-- ---------- 8) batasi tipe_pembayaran ke qris/tunai ----------
-- normalkan data lama (transfer/kredit -> tunai) agar constraint baru lolos
update public.sales
  set tipe_pembayaran = 'tunai'
  where tipe_pembayaran not in ('qris','tunai');

alter table public.sales
  alter column tipe_pembayaran set default 'tunai';

do $$
declare c text;
begin
  -- buang constraint check lama pada tipe_pembayaran (nama bisa beragam)
  for c in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace n on n.oid = rel.relnamespace
    where n.nspname='public' and rel.relname='sales' and con.contype='c'
      and pg_get_constraintdef(con.oid) ilike '%tipe_pembayaran%'
  loop
    execute format('alter table public.sales drop constraint %I', c);
  end loop;
end $$;

alter table public.sales
  add constraint sales_tipe_pembayaran_check
  check (tipe_pembayaran in ('qris','tunai'));

-- ---------- audit log koreksi tanggal (admin) ----------
create table if not exists public.sales_audit (
  id         uuid primary key default gen_random_uuid(),
  sale_id    uuid references public.sales(id) on delete cascade,
  field      text not null,
  old_value  text,
  new_value  text,
  changed_by uuid references auth.users(id),
  changed_at timestamptz not null default now()
);

alter table public.sales_audit enable row level security;

drop policy if exists "read_sales_audit" on public.sales_audit;
create policy "read_sales_audit" on public.sales_audit
  for select to authenticated using (true);

drop policy if exists "admin_write_sales_audit" on public.sales_audit;
create policy "admin_write_sales_audit" on public.sales_audit
  for all to authenticated
  using (public.current_role() = 'admin')
  with check (public.current_role() = 'admin');
