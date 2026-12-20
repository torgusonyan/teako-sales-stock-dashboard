-- ============================================================
-- HPP snapshot (strict B): kunci cost per penjualan saat transaksi.
--   hpp_snapshot = Σ(resep.qty_used × bahan.harga_satuan_saat_itu) × quantity
--   TANPA fallback: produk tanpa resep -> HPP 0.
-- Laba kotor dihitung dari snapshot ini (tidak berubah walau harga bahan naik).
-- Jalankan SETELAH 0008.
-- ============================================================

alter table public.sales
  add column if not exists hpp_snapshot numeric(14,2);

-- Fungsi hitung HPP satuan (per 1 porsi) dari resep & harga bahan saat ini.
create or replace function public.product_hpp(p_product text)
returns numeric language sql stable security definer set search_path = public as $$
  select coalesce(sum(pr.qty_used * m.harga_satuan), 0)
  from public.product_recipes pr
  join public.materials m on m.id_material = pr.id_material
  where pr.id_product = p_product;
$$;

-- Trigger: isi/refresh hpp_snapshot sebelum simpan (insert & update).
-- BEFORE agar nilai tersimpan di baris sales itu sendiri.
create or replace function public.set_hpp_snapshot()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- recompute saat insert, atau saat qty/produk berubah pada update
  if tg_op = 'INSERT'
     or new.quantity is distinct from old.quantity
     or new.id_product is distinct from old.id_product then
    new.hpp_snapshot := public.product_hpp(new.id_product) * coalesce(new.quantity, 0);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_set_hpp_snapshot on public.sales;
create trigger trg_set_hpp_snapshot
  before insert or update on public.sales
  for each row execute function public.set_hpp_snapshot();

-- Catatan: baris sales lama (sebelum migrasi) hpp_snapshot = NULL.
-- Tidak di-backfill (data akan direset). Di app, NULL diperlakukan sebagai 0.
