-- ============================================================
-- Perbaikan izin tulis (RLS) & jaring pengaman profil.
-- Gejala: tidak bisa tambah/hapus stok & bahan walau sudah admin.
-- Penyebab umum: baris profiles untuk user tidak ada, sehingga
-- current_role() default ke 'viewer' dan RLS memblok tulis.
-- ============================================================

-- 1) Pastikan SEMUA user auth punya baris profiles.
--    (trigger lama hanya jalan untuk signup baru.)
insert into public.profiles (id, full_name, role)
select u.id,
       coalesce(u.raw_user_meta_data->>'full_name', u.email),
       'viewer'
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null;

-- 2) Diagnostik: lihat peran Anda saat ini.
--    Jalankan SELECT ini terpisah untuk memeriksa:
--    select id, full_name, role from public.profiles order by role;

-- 3) Jadikan admin pengguna pertama (ganti email bila perlu).
--    Aman dijalankan berulang.
update public.profiles p
set role = 'admin'
from auth.users u
where u.id = p.id
  and u.email = 'faridpratamanyan@gmail.com';

-- 4) current_role() harus SECURITY DEFINER + search_path aman.
--    (Dipastikan ulang di sini kalau versi lama berbeda.)
create or replace function public.current_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'viewer');
$$;

-- 5) Pastikan DELETE juga tercakup (policy 'for all' sudah,
--    tapi kita tegaskan agar jelas). Tidak perlu diubah bila sudah ada.
