-- YKS Koçu — FAZ 4.1: Program Hafızası altyapısı.
-- Bu dosyayı Supabase projenin SQL Editor'ünde çalıştır (0012'den sonra).
--
-- study_programs (1) ── study_days (N) ── study_tasks (N)
--
-- Üretim mantığı (weeklyProgram.ts) bu migration'dan ETKİLENMİYOR — burada
-- sadece onun çıktısının (bkz. utils/programPersistence.ts) kalıcı olarak
-- saklanacağı altyapı kuruluyor. Milestone 3 mimari raporundaki tabloların
-- birebir karşılığı.

-- Supabase projelerinde genelde zaten etkin, idempotent olduğu için güvenli.
create extension if not exists pgcrypto;

-- ============================================================
-- 1) study_programs — kullanıcının ürettiği koç programı
-- ============================================================
create table if not exists public.study_programs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track text not null check (track in ('sayisal','ea','sozel','dil')),
  daily_hours smallint not null check (daily_hours > 0),
  exam_date date not null,
  durum text not null default 'aktif' check (durum in ('aktif','arsivlendi')),
  -- Programı üretirken kullanılan oturum-içi girdilerin (oncelikYolu,
  -- detayliDurumlar, yanlisKonular, hedefBolum, okulaGidiyor,
  -- denemeSayisiOverride vb.) anlık görüntüsü — replay/yeniden üretim için.
  kaynak_girdi jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Bir kullanıcının aynı anda birden fazla "aktif" programı olamaz — bu,
-- servis katmanının disipliniyle değil DOĞRUDAN VERİTABANI SEVİYESİNDE
-- garanti edilir (kısmi/partial unique index, sadece durum='aktif' olan
-- satırlar arasında).
create unique index if not exists study_programs_one_active_per_user
  on public.study_programs (user_id)
  where durum = 'aktif';

-- getActiveProgram() sorgusu (user_id + durum='aktif') için.
create index if not exists study_programs_user_id_idx
  on public.study_programs (user_id);

-- ============================================================
-- 2) study_days — bir programın takvim günleri
-- ============================================================
create table if not exists public.study_days (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.study_programs(id) on delete cascade,
  tarih date not null,
  -- weeklyProgram.ts'teki HaftalikGunTuru ile birebir.
  gun_turu text not null check (gun_turu in ('calisma','deneme','tekrar')),
  butce_dakika integer not null default 0 check (butce_dakika >= 0),
  durum text not null default 'bekliyor' check (durum in ('bekliyor','devam_ediyor','tamamlandi','atlanildi')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (program_id, tarih)
);

-- Foreign key sütunları Postgres'te OTOMATİK indekslenmez — join/cascade
-- performansı için elle ekleniyor (program_id: "bu programın günleri",
-- tarih: "bugünün görevleri" gibi sorgular için).
create index if not exists study_days_program_id_idx on public.study_days (program_id);
create index if not exists study_days_tarih_idx on public.study_days (tarih);

-- ============================================================
-- 3) study_tasks — bir günün görevleri
-- ============================================================
create table if not exists public.study_tasks (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references public.study_days(id) on delete cascade,
  sira smallint not null check (sira >= 0),
  label text not null,
  dakika integer not null check (dakika >= 0),
  -- Konu bazlı görevlerde topic_progress ile AYNI string-anahtar deseni
  -- (FK değil — konular data/konular.json'da yaşıyor, DB'de değil).
  -- weeklyProgram.ts'in bugünkü HaftalikGorev çıktısı bu üçlüyü ayrık
  -- taşımıyor (sadece label+dakika) — bkz. programPersistence.ts'teki not,
  -- bu yüzden bu sütunlar şimdilik null yazılıyor, ileride dolar.
  section text check (section in ('TYT','AYT')),
  subject_key text,
  topic text,
  durum text not null default 'bekliyor' check (durum in ('bekliyor','devam_ediyor','tamamlandi','atlanildi')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (day_id, sira)
);

create index if not exists study_tasks_day_id_idx on public.study_tasks (day_id);

-- ============================================================
-- 4) Row Level Security
-- ============================================================
alter table public.study_programs enable row level security;
alter table public.study_days enable row level security;
alter table public.study_tasks enable row level security;

-- study_programs: doğrudan user_id sütunu var, mevcut tablolarla aynı desen.
drop policy if exists "own rows only" on public.study_programs;
create policy "own rows only" on public.study_programs for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- study_days: kendi user_id'si yok — sahiplik parent study_programs
-- üzerinden DOLAYLI olarak, EXISTS alt sorgusuyla doğrulanır. Böylece
-- "günler parent program üzerinden otomatik korunsun" kuralı, servis
-- kodunun disipliniyle değil veritabanı seviyesinde sağlanır.
drop policy if exists "own rows via program" on public.study_days;
create policy "own rows via program" on public.study_days for all
  using (exists (
    select 1 from public.study_programs sp
    where sp.id = study_days.program_id and sp.user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.study_programs sp
    where sp.id = study_days.program_id and sp.user_id = auth.uid()
  ));

-- study_tasks: sahiplik iki seviye yukarıdan (day -> program) doğrulanır.
drop policy if exists "own rows via program" on public.study_tasks;
create policy "own rows via program" on public.study_tasks for all
  using (exists (
    select 1 from public.study_days sd
    join public.study_programs sp on sp.id = sd.program_id
    where sd.id = study_tasks.day_id and sp.user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.study_days sd
    join public.study_programs sp on sp.id = sd.program_id
    where sd.id = study_tasks.day_id and sp.user_id = auth.uid()
  ));
