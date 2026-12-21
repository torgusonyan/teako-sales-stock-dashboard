-- ============================================================
-- 1) Perbaiki tabrakan kategori: PK (prefix) -> (prefix, domain)
--    Supaya prefix yang sama (mis. 'AT') boleh ada untuk produk DAN bahan.
--    ID produk & bahan tetap di TABEL masing-masing (ruang ID terpisah) → SQL aman.
-- 2) Helper resale: buat produk + bahan kembar + resep 1:1 sekaligus.
--    Bahan kembar memakai prefix berbeda (domain 'bahan') agar ID produk & bahan
--    tidak pernah sama string → aman untuk join SQL.
-- Jalankan SETELAH 0009.
-- ============================================================

-- ---------- 1) Ubah primary key categories ----------
-- Lepas FK yang menunjuk categories(prefix) dulu.
alter table public.products   drop constraint if exists products_kategori_fkey;
alter table public.materials  drop constraint if exists materials_kategori_fkey;

-- Ganti PK (idempoten: hanya tambah bila belum ada PK).
alter table public.categories drop constraint if exists categories_pkey;
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.categories'::regclass and contype = 'p'
  ) then
    alter table public.categories add primary key (prefix, domain);
  end if;
end $$;

-- Pasang kembali FK komposit: kategori produk harus domain 'produk', dst.
-- Karena FK tak bisa mengunci domain konstan, kita pakai trigger validasi.
-- (FK ke (prefix,domain) butuh kolom domain di child; lebih simpel: trigger.)
create or replace function public.validate_kategori()
returns trigger language plpgsql stable security definer set search_path = public as $$
declare dom text;
begin
  if new.kategori is null then
    return new;
  end if;
  dom := tg_argv[0];                 -- 'produk' atau 'bahan'
  if not exists (
    select 1 from public.categories
    where prefix = new.kategori and domain = dom
  ) then
    raise exception 'Kategori % tidak ada untuk domain %', new.kategori, dom;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_validate_kategori_product on public.products;
create trigger trg_validate_kategori_product
  before insert or update on public.products
  for each row execute function public.validate_kategori('produk');

drop trigger if exists trg_validate_kategori_material on public.materials;
create trigger trg_validate_kategori_material
  before insert or update on public.materials
  for each row execute function public.validate_kategori('bahan');

-- ---------- 1b) Perbaiki lookup tipe agar domain-aware ----------
-- PK kini (prefix,domain). set_product_id/set_material_id lama mencari nama
-- kategori hanya dgn prefix -> bisa kembali >1 baris bila prefix dipakai di dua
-- domain. Definisikan ulang dgn filter domain yang tepat.
create or replace function public.set_product_id()
returns trigger language plpgsql as $$
declare pfx text := new.kategori; seq int;
begin
  if new.id_product is null or new.id_product = '' then
    if pfx is null then raise exception 'Kategori produk wajib dipilih'; end if;
    perform pg_advisory_xact_lock(hashtext('product:' || pfx));
    select coalesce(max(substring(id_product from '\d+$')::int), 0) + 1
      into seq from public.products where id_product like pfx || '-%';
    new.id_product := pfx || '-' || lpad(seq::text, 2, '0');
  end if;
  if new.tipe_produk is null or new.tipe_produk = '' then
    select nama into new.tipe_produk
      from public.categories where prefix = pfx and domain = 'produk';
  end if;
  return new;
end;
$$;

create or replace function public.set_material_id()
returns trigger language plpgsql as $$
declare pfx text := new.kategori; seq int;
begin
  if new.id_material is null or new.id_material = '' then
    if pfx is null then raise exception 'Kategori bahan wajib dipilih'; end if;
    perform pg_advisory_xact_lock(hashtext('material:' || pfx));
    select coalesce(max(substring(id_material from '\d+$')::int), 0) + 1
      into seq from public.materials where id_material like pfx || '-%';
    new.id_material := pfx || '-' || lpad(seq::text, 2, '0');
  end if;
  if new.tipe_material is null or new.tipe_material = '' then
    select nama into new.tipe_material
      from public.categories where prefix = pfx and domain = 'bahan';
  end if;
  return new;
end;
$$;

-- ---------- 2) Kategori khusus barang resale (domain bahan) ----------
-- Twin bahan untuk item resale selalu masuk prefix 'RS' agar ID bahan tak pernah
-- sama string dgn ID produk (aman untuk join SQL). User cukup pilih kategori PRODUK.
insert into public.categories (prefix, nama, domain) values
  ('RS', 'Barang Resale (stok)', 'bahan')
on conflict (prefix, domain) do nothing;

-- ---------- 3) Fungsi resale: produk + bahan kembar (RS) + resep 1:1 ----------
-- ID produk & bahan digenerate trigger set_product_id / set_material_id (0005).
create or replace function public.create_resale_item(
  p_nama          text,
  p_kat_produk    text,   -- prefix kategori PRODUK pilihan user (mis. MK)
  p_harga_beli    numeric,
  p_harga_jual    numeric,
  p_satuan        text default 'pcs',
  p_stok_minimum  numeric default 0,
  p_lokasi        text default null
) returns void language plpgsql security definer set search_path = public as $$
declare
  v_bahan   text;
  v_produk  text;
begin
  -- bahan kembar selalu di kategori 'RS' (domain bahan) -> ID 'RS-xx'
  insert into public.materials (nama_material, kategori, satuan, harga_satuan, stok_minimum, lokasi_penyimpanan)
  values (p_nama, 'RS', p_satuan, p_harga_beli, p_stok_minimum, p_lokasi)
  returning id_material into v_bahan;

  -- produk di kategori pilihan user -> ID '<prefix>-xx'
  insert into public.products (nama_produk, kategori, harga_modal, harga_jual)
  values (p_nama, p_kat_produk, p_harga_beli, p_harga_jual)
  returning id_product into v_produk;

  -- resep 1:1 -> jual 1 produk mengurangi 1 bahan kembar
  insert into public.product_recipes (id_product, id_material, qty_used)
  values (v_produk, v_bahan, 1)
  on conflict (id_product, id_material) do nothing;
end;
$$;
