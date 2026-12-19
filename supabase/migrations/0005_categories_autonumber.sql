-- ============================================================
-- Kategori + penomoran ID otomatis (Option B) untuk produk & bahan.
-- - Tabel categories (prefix, nama, domain) -> admin bisa tambah.
-- - ID digenerate trigger: <PREFIX>-01, -02, ... (2 digit, per prefix).
-- - Produk lama MN-* diganti ke MB/GC/MK sesuai tipe, sales ikut diupdate.
-- Jalankan SETELAH 0001..0004.
-- ============================================================

-- ---------- 1) Tabel kategori ----------
create table if not exists public.categories (
  prefix     text primary key,
  nama       text not null,
  domain     text not null check (domain in ('produk','bahan')),
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;

drop policy if exists "read_categories" on public.categories;
create policy "read_categories" on public.categories
  for select to authenticated using (true);

drop policy if exists "admin_write_categories" on public.categories;
create policy "admin_write_categories" on public.categories
  for all to authenticated
  using (public.current_role() = 'admin')
  with check (public.current_role() = 'admin');

-- ---------- 2) Seed kategori yang sudah dipakai ----------
insert into public.categories (prefix, nama, domain) values
  ('MB','Makanan Berat','produk'),
  ('GC','Gorengan & Cemilan','produk'),
  ('MK','Minuman','produk'),
  ('BP','Beras & Bahan Pokok','bahan'),
  ('PR','Protein & Lauk Segar','bahan'),
  ('SY','Sayuran & Rempah Segar','bahan'),
  ('BD','Bumbu Dapur & Saus','bahan'),
  ('MN','Bahan Minuman & Es','bahan'),
  ('KM','Kemasan & Perlengkapan','bahan'),
  ('OP','Energi & Operasional','bahan')
on conflict (prefix) do nothing;

-- ---------- 3) Kolom kategori (prefix) di produk & bahan ----------
alter table public.products  add column if not exists kategori text references public.categories(prefix);
alter table public.materials add column if not exists kategori text references public.categories(prefix);

-- ---------- 4) Rename produk MN-* -> MB/GC/MK berdasarkan tipe ----------
-- Pemetaan tipe_produk -> prefix baru
-- buat tabel sementara pemetaan id lama -> id baru
do $$
declare
  r record;
  pfx text;
  seq int;
  newid text;
begin
  -- hanya jalan kalau masih ada produk berprefix MN-
  if exists (select 1 from public.products where id_product like 'MN-%') then
    for r in
      select p.id_product, p.tipe_produk
      from public.products p
      where p.id_product like 'MN-%'
      order by p.id_product
    loop
      pfx := case
        when r.tipe_produk ilike '%gorengan%' then 'GC'
        when r.tipe_produk ilike '%minuman%'  then 'MK'
        else 'MB'
      end;

      select coalesce(max(substring(id_product from '\d+$')::int), 0) + 1
        into seq
        from public.products
        where id_product like pfx || '-%';

      newid := pfx || '-' || lpad(seq::text, 2, '0');

      -- insert produk baru (copy), arahkan sales, hapus lama
      insert into public.products (id_product, nama_produk, tipe_produk, harga_modal, harga_jual, kategori)
      select newid, nama_produk, tipe_produk, harga_modal, harga_jual, pfx
      from public.products where id_product = r.id_product;

      update public.sales set id_product = newid where id_product = r.id_product;

      delete from public.products where id_product = r.id_product;
    end loop;
  end if;
end $$;

-- isi kategori untuk produk yang belum punya (berdasarkan 2 huruf depan id)
update public.products set kategori = left(id_product, 2)
where kategori is null and left(id_product,2) in (select prefix from public.categories);

-- isi kategori bahan berdasarkan 2 huruf depan id
update public.materials set kategori = left(id_material, 2)
where kategori is null and left(id_material,2) in (select prefix from public.categories);

-- ---------- 5) Trigger penomoran otomatis ----------
-- Produk: jika id_product kosong, pakai kategori -> <PREFIX>-NN
create or replace function public.set_product_id()
returns trigger language plpgsql as $$
declare
  pfx text := new.kategori;
  seq int;
begin
  if new.id_product is null or new.id_product = '' then
    if pfx is null then
      raise exception 'Kategori produk wajib dipilih';
    end if;
    -- kunci per-prefix agar dua insert bersamaan tidak bentrok nomor
    perform pg_advisory_xact_lock(hashtext('product:' || pfx));
    select coalesce(max(substring(id_product from '\d+$')::int), 0) + 1
      into seq from public.products where id_product like pfx || '-%';
    new.id_product := pfx || '-' || lpad(seq::text, 2, '0');
  end if;
  -- set tipe dari nama kategori bila kosong
  if new.tipe_produk is null or new.tipe_produk = '' then
    select nama into new.tipe_produk from public.categories where prefix = pfx;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_set_product_id on public.products;
create trigger trg_set_product_id
  before insert on public.products
  for each row execute function public.set_product_id();

-- Bahan: jika id_material kosong, pakai kategori -> <PREFIX>-NN
create or replace function public.set_material_id()
returns trigger language plpgsql as $$
declare
  pfx text := new.kategori;
  seq int;
begin
  if new.id_material is null or new.id_material = '' then
    if pfx is null then
      raise exception 'Kategori bahan wajib dipilih';
    end if;
    -- kunci per-prefix agar dua insert bersamaan tidak bentrok nomor
    perform pg_advisory_xact_lock(hashtext('material:' || pfx));
    select coalesce(max(substring(id_material from '\d+$')::int), 0) + 1
      into seq from public.materials where id_material like pfx || '-%';
    new.id_material := pfx || '-' || lpad(seq::text, 2, '0');
  end if;
  if new.tipe_material is null or new.tipe_material = '' then
    select nama into new.tipe_material from public.categories where prefix = pfx;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_set_material_id on public.materials;
create trigger trg_set_material_id
  before insert on public.materials
  for each row execute function public.set_material_id();

-- ---------- 6) Blokir hapus kategori yang masih dipakai ----------
create or replace function public.prevent_category_delete()
returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.products where kategori = old.prefix)
     or exists (select 1 from public.materials where kategori = old.prefix) then
    raise exception 'Kategori % masih dipakai, tidak bisa dihapus', old.prefix;
  end if;
  return old;
end;
$$;

drop trigger if exists trg_prevent_category_delete on public.categories;
create trigger trg_prevent_category_delete
  before delete on public.categories
  for each row execute function public.prevent_category_delete();
