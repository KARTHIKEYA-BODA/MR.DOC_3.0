-- Mr.Doc AI Health Copilot - Initial Supabase Postgres Schema
-- Migrates local SQLite (users, user_data) and browser workspace entities
-- (profile, family_members, medical_records, chats, health_items, reminders, appointments, uploaded_files)
-- to Supabase Postgres with auth.users ownership and Row Level Security.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. User profiles & workspace settings (replaces SQLite `users` password/profile fields; auth lives in `auth.users`)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  email text not null default '',
  username text not null default '',
  profile_id uuid not null default gen_random_uuid(),
  profile jsonb not null default '{}'::jsonb,
  lang text not null default 'en' check (lang in ('en', 'hi', 'te', 'ta')),
  voice boolean not null default true,
  reader_mode boolean not null default false,
  watch_connected boolean not null default false,
  onboarding_status text not null default '' check (onboarding_status in ('', 'deferred', 'complete')),
  onboarding_draft jsonb,
  cur_record text,
  active_chat_id text,
  family_role text not null default '' check (family_role in ('', 'father', 'mother', 'son', 'daughter', 'custom')),
  family_custom_name text not null default '',
  family_self_name text not null default '',
  family_self_age text not null default '',
  family_self_photo text not null default '',
  family_selected_member_id text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists profiles_email_lower_idx on public.profiles (lower(email));

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Automatically create a profile row whenever a user signs up (Email, Google OAuth, etc.)
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  resolved_username text;
begin
  resolved_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );
  insert into public.profiles (id, user_id, email, username)
  values (new.id, new.id, coalesce(new.email, ''), coalesce(resolved_username, ''))
  on conflict (id) do update
    set email = coalesce(nullif(excluded.email, ''), public.profiles.email),
        username = coalesce(nullif(public.profiles.username, ''), excluded.username);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 2. Legacy-compatible workspace snapshot table (mirrors SQLite `user_data`)
create table if not exists public.user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_user_data_updated_at on public.user_data;
create trigger trg_user_data_updated_at
  before update on public.user_data
  for each row execute function public.set_updated_at();

-- 3. Family member profiles (mirrors `S.familyMembers`)
create table if not exists public.family_members (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  relation text not null,
  name text not null default '',
  age text not null default '',
  photo text not null default '',
  photo_file_id uuid,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id),
  unique (user_id, relation)
);

create index if not exists family_members_user_id_idx on public.family_members (user_id);

drop trigger if exists trg_family_members_updated_at on public.family_members;
create trigger trg_family_members_updated_at
  before update on public.family_members
  for each row execute function public.set_updated_at();

-- 4. Uploaded file metadata referencing Supabase Storage objects
create table if not exists public.uploaded_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  record_id text,
  family_member_id text,
  bucket_id text not null check (bucket_id in ('medical-records', 'profile-avatars')),
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10485760),
  purpose text not null default 'medical_record' check (purpose in ('medical_record', 'family_photo', 'self_photo', 'abha_card')),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists uploaded_files_user_id_idx on public.uploaded_files (user_id);
create index if not exists uploaded_files_user_record_idx on public.uploaded_files (user_id, record_id);

-- 5. Medical records (mirrors `S.records` and `familyMembers[].records`)
create table if not exists public.medical_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  family_member_id text not null default '',
  record_type text not null default 'Medical record',
  title text not null default '',
  facility text not null default '',
  doctor_name text not null default '',
  patient_name text not null default '',
  patient_age text not null default '',
  patient_gender text not null default '',
  record_date date,
  summary text not null default '',
  abnormal_explanation text not null default '',
  diagnoses jsonb not null default '[]'::jsonb,
  medicines jsonb not null default '[]'::jsonb,
  lab_tests jsonb not null default '[]'::jsonb,
  self_care_tips jsonb not null default '[]'::jsonb,
  doctor_questions jsonb not null default '[]'::jsonb,
  body_site text not null default '',
  injury_description text not null default '',
  cause text not null default '',
  injury_start_date date,
  documented_severity text not null default '' check (documented_severity in ('', 'low', 'medium', 'serious')),
  verbatim_transcription text not null default '',
  secondary_ocr_text text not null default '',
  ocr_readers jsonb not null default '[]'::jsonb,
  secondary_ocr_status text not null default '',
  ocr_confidence integer check (ocr_confidence is null or (ocr_confidence >= 0 and ocr_confidence <= 100)),
  review_items jsonb not null default '[]'::jsonb,
  review_required boolean not null default false,
  image_quality text not null default 'unknown' check (image_quality in ('good', 'fair', 'poor', 'unknown')),
  source_languages jsonb not null default '[]'::jsonb,
  medicines_confirmed boolean not null default false,
  document_reviewed boolean not null default false,
  ocr_version integer not null default 0,
  confirmed_by_user_at timestamptz,
  imported_from_file boolean not null default false,
  is_demo boolean not null default false,
  translations jsonb not null default '{}'::jsonb,
  fhir_bundle jsonb,
  file_id uuid references public.uploaded_files(id) on delete set null,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

create index if not exists medical_records_user_date_idx on public.medical_records (user_id, record_date desc);
create index if not exists medical_records_user_family_idx on public.medical_records (user_id, family_member_id);

drop trigger if exists trg_medical_records_updated_at on public.medical_records;
create trigger trg_medical_records_updated_at
  before update on public.medical_records
  for each row execute function public.set_updated_at();

-- 6. Chat conversations (mirrors `S.chats`)
create table if not exists public.chats (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  title text not null default 'New chat',
  msgs jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

create index if not exists chats_user_order_idx on public.chats (user_id, sort_order);

drop trigger if exists trg_chats_updated_at on public.chats;
create trigger trg_chats_updated_at
  before update on public.chats
  for each row execute function public.set_updated_at();

-- 7. Health tracking items / injury healing progress (mirrors `S.healthItems`)
create table if not exists public.health_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  record_id text not null default '',
  label text not null default '',
  body_site text not null default '',
  cause text not null default '',
  started_at text not null default '',
  severity text not null default 'medium' check (severity in ('low', 'medium', 'serious')),
  healed boolean not null default false,
  healed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

create index if not exists health_items_user_record_idx on public.health_items (user_id, record_id);

drop trigger if exists trg_health_items_updated_at on public.health_items;
create trigger trg_health_items_updated_at
  before update on public.health_items
  for each row execute function public.set_updated_at();

-- 8. Medicine & care reminders (mirrors `S.reminders`)
create table if not exists public.reminders (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  type text not null default 'medicine' check (type in ('medicine', 'care')),
  record_id text not null,
  medicine_index integer not null default -1,
  message text not null default '',
  days jsonb not null default '[]'::jsonb,
  start_date date,
  end_date date,
  time text not null,
  scheduled_at text not null default '',
  fired_at text not null default '',
  last_fired text not null default '',
  taken_dates jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

create index if not exists reminders_user_record_idx on public.reminders (user_id, record_id);

drop trigger if exists trg_reminders_updated_at on public.reminders;
create trigger trg_reminders_updated_at
  before update on public.reminders
  for each row execute function public.set_updated_at();

-- 9. Doctor appointments (mirrors `S.appointments`)
create table if not exists public.appointments (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  date date,
  time text not null default '',
  clinician text not null default '',
  facility text not null default '',
  tests text not null default '',
  notes text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

create index if not exists appointments_user_date_idx on public.appointments (user_id, date);

drop trigger if exists trg_appointments_updated_at on public.appointments;
create trigger trg_appointments_updated_at
  before update on public.appointments
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security (RLS) on every table
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_data enable row level security;
alter table public.family_members enable row level security;
alter table public.uploaded_files enable row level security;
alter table public.medical_records enable row level security;
alter table public.chats enable row level security;
alter table public.health_items enable row level security;
alter table public.reminders enable row level security;
alter table public.appointments enable row level security;

-- Helper policies: each authenticated user can only read/write rows they own.
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles',
    'user_data',
    'family_members',
    'uploaded_files',
    'medical_records',
    'chats',
    'health_items',
    'reminders',
    'appointments'
  ]
  loop
    execute format('drop policy if exists %I_select_own on public.%I', tbl, tbl);
    execute format('create policy %I_select_own on public.%I for select to authenticated using ((select auth.uid()) = user_id)', tbl, tbl);

    execute format('drop policy if exists %I_insert_own on public.%I', tbl, tbl);
    execute format('create policy %I_insert_own on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', tbl, tbl);

    execute format('drop policy if exists %I_update_own on public.%I', tbl, tbl);
    execute format('create policy %I_update_own on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', tbl, tbl);

    execute format('drop policy if exists %I_delete_own on public.%I', tbl, tbl);
    execute format('create policy %I_delete_own on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', tbl, tbl);
  end loop;
end;
$$;

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all privileges on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

