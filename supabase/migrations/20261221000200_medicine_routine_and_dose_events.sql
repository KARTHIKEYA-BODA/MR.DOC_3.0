-- Phase 1: Medicine routine spoken notes and scheduled dose_events tracking.

alter table if exists public.medical_records
  add column if not exists doctor_said text not null default '',
  add column if not exists pharmacist_said text not null default '',
  add column if not exists bill_file_id uuid references public.uploaded_files(id) on delete set null,
  add column if not exists routine_created_at timestamptz;

create table if not exists public.dose_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  record_id text not null default '',
  reminder_id text not null default '',
  family_member_id text not null default '',
  medicine_name text not null default '',
  strength text not null default '',
  food_rule text not null default '',
  slot_label text not null default '' check (slot_label in ('', 'morning', 'afternoon', 'evening', 'night', 'sos')),
  scheduled_at timestamptz not null,
  status text not null default 'due' check (status in ('due', 'taken', 'snoozed', 'missed')),
  marked_at timestamptz,
  snoozed_until timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

create index if not exists dose_events_user_sched_idx on public.dose_events (user_id, scheduled_at desc);
create index if not exists dose_events_user_record_idx on public.dose_events (user_id, record_id);

drop trigger if exists trg_dose_events_updated_at on public.dose_events;
create trigger trg_dose_events_updated_at
  before update on public.dose_events
  for each row execute function public.set_updated_at();

alter table public.dose_events enable row level security;

drop policy if exists dose_events_select_own on public.dose_events;
create policy dose_events_select_own
  on public.dose_events for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists dose_events_insert_own on public.dose_events;
create policy dose_events_insert_own
  on public.dose_events for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists dose_events_update_own on public.dose_events;
create policy dose_events_update_own
  on public.dose_events for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists dose_events_delete_own on public.dose_events;
create policy dose_events_delete_own
  on public.dose_events for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.dose_events to authenticated;
grant all privileges on public.dose_events to service_role;
