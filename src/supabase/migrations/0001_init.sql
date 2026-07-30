-- YKS Koçu — Foundation şeması
-- Bu dosyayı Supabase projenin SQL Editor'ünde (https://supabase.com/dashboard/project/_/sql)
-- çalıştır. Ücretsiz plan yeterlidir.

-- ============================================================
-- 1) profiles — auth.users ile 1:1, kullanıcı tercihleri
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  theme text not null default 'dark' check (theme in ('dark','light')),
  track text not null default 'sayisal' check (track in ('sayisal','ea','sozel','dil')),
  exam_date date not null default '2027-06-19',
  daily_hours smallint not null default 4,
  months_left text not null default '6-9' check (months_left in ('<3','3-6','6-9','9+')),
  show_targets boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- 2) net_entries — TYT/AYT net girişleri (satır satır, JSON blob değil)
-- ============================================================
create table if not exists public.net_entries (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  exam_section text not null check (exam_section in ('TYT','AYT')),
  subject_key text not null,
  dogru numeric,
  yanlis numeric,
  net numeric not null,
  is_target boolean not null default false,
  entered_on date not null default current_date,
  created_at timestamptz not null default now(),
  unique (user_id, exam_section, subject_key, is_target, entered_on)
);

-- ============================================================
-- 3) tercih_list — üniversite tercih listesi
-- ============================================================
create table if not exists public.tercih_list (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kilavuz_kodu text not null,
  universite text,
  program text,
  il text,
  universite_turu text,
  puan_turu text,
  approx_rank integer,
  position integer not null,
  created_at timestamptz not null default now(),
  unique (user_id, kilavuz_kodu)
);

-- ============================================================
-- 4) completed_topics — tamamlanan konu işaretleri
-- ============================================================
create table if not exists public.completed_topics (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_key text not null,
  topic text not null,
  completed_at timestamptz not null default now(),
  unique (user_id, subject_key, topic)
);

-- ============================================================
-- 5) Phase-2 için rezerve edilmiş tablolar (şimdi kullanılmıyor,
--    ileride şema değişikliği gerekmesin diye şimdiden oluşturuluyor)
-- ============================================================
create table if not exists public.study_plans (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  generated_at timestamptz not null default now(),
  plan_json jsonb not null
);

create table if not exists public.goals (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('daily','weekly')),
  target_value numeric not null,
  period_start date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.study_sessions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_key text not null,
  duration_minutes integer,
  question_count integer,
  session_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.badges (
  id bigint generated always as identity primary key,
  code text unique not null,
  label text not null,
  description text,
  icon text
);

create table if not exists public.user_badges (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  badge_id bigint not null references public.badges(id),
  earned_at timestamptz not null default now(),
  unique (user_id, badge_id)
);

-- ============================================================
-- 6) Row Level Security — her kullanıcı sadece kendi satırlarını görür
-- ============================================================
alter table public.profiles enable row level security;
alter table public.net_entries enable row level security;
alter table public.tercih_list enable row level security;
alter table public.completed_topics enable row level security;
alter table public.study_plans enable row level security;
alter table public.goals enable row level security;
alter table public.study_sessions enable row level security;
alter table public.user_badges enable row level security;
alter table public.badges enable row level security;

drop policy if exists "own rows only" on public.profiles;
create policy "own rows only" on public.profiles for all
  using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "own rows only" on public.net_entries;
create policy "own rows only" on public.net_entries for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows only" on public.tercih_list;
create policy "own rows only" on public.tercih_list for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows only" on public.completed_topics;
create policy "own rows only" on public.completed_topics for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows only" on public.study_plans;
create policy "own rows only" on public.study_plans for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows only" on public.goals;
create policy "own rows only" on public.goals for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows only" on public.study_sessions;
create policy "own rows only" on public.study_sessions for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows only" on public.user_badges;
create policy "own rows only" on public.user_badges for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "public read" on public.badges;
create policy "public read" on public.badges for select using (true);

-- ============================================================
-- 7) Kayıt olunca otomatik profiles satırı oluştur
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
