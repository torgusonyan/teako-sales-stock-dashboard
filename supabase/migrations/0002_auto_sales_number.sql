-- ============================================================
-- Nomor penjualan otomatis: INV-YYYYMMDD-0001 (reset harian)
-- Jalankan SETELAH 0001_init.sql.
-- ============================================================

-- Hilangkan default/kewajiban manual: kolom akan diisi trigger.
alter table public.sales
  alter column nomor_penjualan drop not null;

-- Fungsi: isi nomor_penjualan jika kosong, berdasarkan tanggal_beli.
-- Counter mereset setiap hari (0001, 0002, ... per tanggal).
create or replace function public.set_nomor_penjualan()
returns trigger language plpgsql as $$
declare
  tgl   date := coalesce(new.tanggal_beli, current_date);
  seq   int;
  tglfmt text := to_char(tgl, 'YYYYMMDD');
begin
  -- hanya generate kalau belum diisi (biar impor manual tetap bisa pakai nomor sendiri)
  if new.nomor_penjualan is null or new.nomor_penjualan = '' then
    -- hitung urutan berikutnya untuk tanggal tsb.
    select coalesce(max(
             nullif(regexp_replace(nomor_penjualan, '^INV-\d{8}-', ''), '')::int
           ), 0) + 1
      into seq
      from public.sales
     where nomor_penjualan like 'INV-' || tglfmt || '-%';

    new.nomor_penjualan := 'INV-' || tglfmt || '-' || lpad(seq::text, 4, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_set_nomor_penjualan on public.sales;
create trigger trg_set_nomor_penjualan
  before insert on public.sales
  for each row execute function public.set_nomor_penjualan();

-- Jaga keunikan nomor penjualan.
create unique index if not exists sales_nomor_penjualan_key
  on public.sales (nomor_penjualan);
