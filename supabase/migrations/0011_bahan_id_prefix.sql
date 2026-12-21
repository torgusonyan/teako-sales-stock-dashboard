-- ============================================================
-- Format ID bahan baru: B-<KATEGORI>-NN
--   B  = "Bahan"
--   XX = prefix kategori bahan (mencerminkan kategori produk untuk item resale)
--   NN = nomor urut per-kategori (restart tiap kategori)
-- Tujuan: daftar bahan bisa dikelompokkan per kategori yang sama dgn produk,
-- TAPI ID bahan ('B-IC-01') tak pernah sama string dgn ID produk ('IC-01')
-- -> join SQL tetap aman.
--
-- Produk tetap format '<KATEGORI>-NN' (tidak diubah).
-- Item resale: bahan kembar kini ikut kategori PRODUK (mis. IC), bukan 'RS'.
-- Jalankan SETELAH 0010. Lalu jalankan ulang reset_and_seed_teako_real.sql
-- (versi baru) agar semua bahan ber-ID format baru.
-- ============================================================

-- ---------- 1) Generator ID bahan -> B-<kategori>-NN ----------
create or replace function public.set_material_id()
returns trigger language plpgsql as $$
declare pfx text := new.kategori; seq int; idp text;
begin
  if new.id_material is null or new.id_material = '' then
    if pfx is null then raise exception 'Kategori bahan wajib dipilih'; end if;
    idp := 'B-' || pfx;                       -- awalan ID: B-<kategori>
    perform pg_advisory_xact_lock(hashtext('material:' || idp));
    -- nomor urut per-kategori: ambil angka terakhir dari id_material 'B-<pfx>-NN'
    select coalesce(max(substring(id_material from '\d+$')::int), 0) + 1
      into seq from public.materials where id_material like idp || '-%';
    new.id_material := idp || '-' || lpad(seq::text, 2, '0');
  end if;
  if new.tipe_material is null or new.tipe_material = '' then
    select nama into new.tipe_material
      from public.categories where prefix = pfx and domain = 'bahan';
  end if;
  return new;
end;
$$;

-- ---------- 2) Resale: bahan kembar ikut kategori produk ----------
-- user memilih kategori PRODUK (mis. IC); bahan kembar dibuat di kategori
-- bahan ber-prefix sama (IC, domain 'bahan') -> ID 'B-IC-NN'.
-- Pastikan kategori bahan tujuan ADA sebelum insert (auto-buat bila belum).
create or replace function public.create_resale_item(
  p_nama          text,
  p_kat_produk    text,   -- prefix kategori PRODUK pilihan user (mis. IC)
  p_harga_beli    numeric,
  p_harga_jual    numeric,
  p_satuan        text default 'pcs',
  p_stok_minimum  numeric default 0,
  p_lokasi        text default null
) returns void language plpgsql security definer set search_path = public as $$
declare
  v_bahan   text;
  v_produk  text;
  v_nama_kat text;
begin
  -- pastikan ada kategori bahan ber-prefix sama dgn kategori produk
  select nama into v_nama_kat from public.categories
    where prefix = p_kat_produk and domain = 'produk';
  insert into public.categories (prefix, nama, domain)
  values (p_kat_produk, coalesce(v_nama_kat, p_kat_produk), 'bahan')
  on conflict (prefix, domain) do nothing;

  -- bahan kembar di kategori yg sama -> ID 'B-<kat>-NN'
  insert into public.materials (nama_material, kategori, satuan, harga_satuan, stok_minimum, lokasi_penyimpanan)
  values (p_nama, p_kat_produk, p_satuan, p_harga_beli, p_stok_minimum, p_lokasi)
  returning id_material into v_bahan;

  -- produk di kategori pilihan user -> ID '<prefix>-NN'
  insert into public.products (nama_produk, kategori, harga_modal, harga_jual)
  values (p_nama, p_kat_produk, p_harga_beli, p_harga_jual)
  returning id_product into v_produk;

  -- resep 1:1 -> jual 1 produk mengurangi 1 bahan kembar
  insert into public.product_recipes (id_product, id_material, qty_used)
  values (v_produk, v_bahan, 1)
  on conflict (id_product, id_material) do nothing;
end;
$$;

-- Catatan: kategori 'RS' lama (bahan) dibiarkan ada; tidak dipakai lagi oleh
-- resale baru. Boleh dihapus manual bila tak ada bahan RS tersisa.
