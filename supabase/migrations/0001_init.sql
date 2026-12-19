-- ============================================================
-- UMKM Sales & Stock Dashboard — skema awal
-- Jalankan di Supabase SQL Editor (atau via Supabase CLI).
-- Struktur mengikuti sheet Excel inventaris proyek.
-- ============================================================

-- ---------- Produk (master data penjualan) ----------
create table if not exists public.products (
  id_product    text primary key,
  nama_produk   text not null,
  tipe_produk   text,
  harga_modal   numeric(14,2) not null default 0,   -- untuk laba kotor
  created_at    timestamptz not null default now()
);

-- ---------- Penjualan (log penjualan) ----------
create table if not exists public.sales (
  id              uuid primary key default gen_random_uuid(),
  id_product      text references public.products(id_product),
  nomor_penjualan text,
  quantity        numeric(14,2) not null default 0,
  discount        numeric(14,2) not null default 0,   -- nominal diskon (IDR)
  harga_satuan    numeric(14,2) not null default 0,
  total           numeric(14,2) generated always as
                    (quantity * harga_satuan - discount) stored,
  tanggal_beli    date not null default current_date,
  tipe_pembayaran text not null default 'tunai'
                    check (tipe_pembayaran in ('tunai','kredit','transfer')),
  bank_tujuan     text,
  created_by      uuid references auth.users(id),
  created_at      timestamptz not null default now()
);

-- ---------- Material (master data stok) ----------
create table if not exists public.materials (
  id_material        text primary key,
  nama_material      text not null,
  tipe_material      text,
  satuan             text,
  harga_satuan       numeric(14,2) not null default 0,
  stok_minimum       numeric(14,2) not null default 0,
  lokasi_penyimpanan text,
  created_at         timestamptz not null default now()
);

-- ---------- Mutasi stok (log masuk/keluar) ----------
create table if not exists public.stock_movements (
  id                 uuid primary key default gen_random_uuid(),
  id_material        text not null references public.materials(id_material),
  quantity_masuk     numeric(14,2) not null default 0,
  quantity_keluar    numeric(14,2) not null default 0,
  keperluan          text,                 -- tujuan / purpose
  tanggal_pembelian  date,
  tanggal_pengiriman date,
  tanggal_tiba       date,
  tanggal_mutasi     date not null default current_date,
  catatan            text,
  created_by         uuid references auth.users(id),
  created_at         timestamptz not null default now()
);

-- ---------- Profil pengguna + peran ----------
create table if not exists public.profiles (
  id        uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role      text not null default 'viewer'
              check (role in ('admin','editor','viewer')),
  created_at timestamptz not null default now()
);

-- ============================================================
-- VIEW: sisa stok & status (dihitung, selalu akurat)
-- ============================================================
create or replace view public.material_stock as
select
  m.id_material,
  m.nama_material,
  m.tipe_material,
  m.satuan,
  m.harga_satuan,
  m.stok_minimum,
  m.lokasi_penyimpanan,
  coalesce(sum(sm.quantity_masuk), 0)  as total_masuk,
  coalesce(sum(sm.quantity_keluar), 0) as total_keluar,
  coalesce(sum(sm.quantity_masuk), 0)
    - coalesce(sum(sm.quantity_keluar), 0) as quantity_left,
  case
    when coalesce(sum(sm.quantity_masuk),0) - coalesce(sum(sm.quantity_keluar),0) <= 0
      then 'habis'
    when coalesce(sum(sm.quantity_masuk),0) - coalesce(sum(sm.quantity_keluar),0) <= m.stok_minimum
      then 'menipis'
    else 'aman'
  end as status_stok
from public.materials m
left join public.stock_movements sm on sm.id_material = m.id_material
group by m.id_material;

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.products        enable row level security;
alter table public.sales           enable row level security;
alter table public.materials       enable row level security;
alter table public.stock_movements enable row level security;
alter table public.profiles        enable row level security;

-- Helper: cek peran pengguna saat ini
create or replace function public.current_role()
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'viewer');
$$;

-- Semua user login boleh membaca (viewer)
create policy "read_all_products" on public.products
  for select to authenticated using (true);
create policy "read_all_sales" on public.sales
  for select to authenticated using (true);
create policy "read_all_materials" on public.materials
  for select to authenticated using (true);
create policy "read_all_movements" on public.stock_movements
  for select to authenticated using (true);

-- Editor & admin boleh menulis
create policy "write_products" on public.products
  for all to authenticated
  using (public.current_role() in ('editor','admin'))
  with check (public.current_role() in ('editor','admin'));
create policy "write_sales" on public.sales
  for all to authenticated
  using (public.current_role() in ('editor','admin'))
  with check (public.current_role() in ('editor','admin'));
create policy "write_materials" on public.materials
  for all to authenticated
  using (public.current_role() in ('editor','admin'))
  with check (public.current_role() in ('editor','admin'));
create policy "write_movements" on public.stock_movements
  for all to authenticated
  using (public.current_role() in ('editor','admin'))
  with check (public.current_role() in ('editor','admin'));

-- Profil: user lihat semua, hanya admin yang ubah peran
create policy "read_profiles" on public.profiles
  for select to authenticated using (true);
create policy "admin_write_profiles" on public.profiles
  for all to authenticated
  using (public.current_role() = 'admin')
  with check (public.current_role() = 'admin');

-- Buat profil otomatis saat user baru mendaftar
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email), 'viewer')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
