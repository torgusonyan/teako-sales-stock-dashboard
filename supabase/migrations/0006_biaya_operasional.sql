-- ============================================================
-- Biaya Operasional
-- - cost_categories : master kategori biaya (CRUD)
-- - operational_costs : catatan pengeluaran aktual (log)
-- Jalankan SETELAH 0005.
-- ============================================================

-- ---------- Master kategori biaya ----------
create table if not exists public.cost_categories (
  id          uuid primary key default gen_random_uuid(),
  nama        text not null,
  tipe        text not null default 'bulanan'
                check (tipe in ('harian','mingguan','bulanan','tahunan','sekali')),
  default_nominal numeric(14,2) not null default 0,
  catatan     text,
  aktif       boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------- Log pengeluaran biaya ----------
create table if not exists public.operational_costs (
  id              uuid primary key default gen_random_uuid(),
  category_id     uuid references public.cost_categories(id) on delete set null,
  nama_biaya      text not null,                 -- snapshot nama kategori saat input
  nominal         numeric(14,2) not null default 0,
  tipe_pembayaran text not null default 'tunai'
                    check (tipe_pembayaran in ('tunai','qris')),
  keterangan      text,
  catatan         text,
  tanggal         timestamptz not null default now(),
  created_by      uuid references auth.users(id),
  created_at      timestamptz not null default now()
);

create index if not exists operational_costs_tanggal_idx
  on public.operational_costs (tanggal);

-- ---------- RLS ----------
alter table public.cost_categories   enable row level security;
alter table public.operational_costs enable row level security;

drop policy if exists "read_cost_categories" on public.cost_categories;
create policy "read_cost_categories" on public.cost_categories
  for select to authenticated using (true);

drop policy if exists "write_cost_categories" on public.cost_categories;
create policy "write_cost_categories" on public.cost_categories
  for all to authenticated
  using (public.current_role() in ('editor','admin'))
  with check (public.current_role() in ('editor','admin'));

drop policy if exists "read_operational_costs" on public.operational_costs;
create policy "read_operational_costs" on public.operational_costs
  for select to authenticated using (true);

drop policy if exists "write_operational_costs" on public.operational_costs;
create policy "write_operational_costs" on public.operational_costs
  for all to authenticated
  using (public.current_role() in ('editor','admin'))
  with check (public.current_role() in ('editor','admin'));

-- ---------- Seed 4 kategori default ----------
insert into public.cost_categories (nama, tipe, default_nominal, catatan) values
  ('Gaji Kasir / Pekerja', 'bulanan', 0, 'Gaji karyawan'),
  ('Tagihan Listrik',      'bulanan', 0, 'PLN'),
  ('Tagihan Air',          'bulanan', 0, 'PDAM'),
  ('Biaya Sewa Tempat',    'bulanan', 0, 'Sewa kios/kantin')
on conflict do nothing;
