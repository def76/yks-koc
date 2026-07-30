-- ============================================================
-- Hedeflerim'de TYT/AYT için basit, tek sayılık net hedefi.
-- ============================================================
alter table public.profiles
  add column if not exists tyt_hedef_net numeric,
  add column if not exists ayt_hedef_net numeric;
