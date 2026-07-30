-- ============================================================
-- Koç Programı'ndaki netlerin Hedeflerim/Dashboard'a otomatik aktarılıp
-- aktarılmayacağını kontrol eden anahtar + aktarılmadığında kullanılacak
-- bağımsız "şu anki net" sayıları.
-- ============================================================
alter table public.profiles
  add column if not exists net_aktarimi_aktif boolean not null default true,
  add column if not exists tyt_simdi_net numeric,
  add column if not exists ayt_simdi_net numeric;
