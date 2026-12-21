-- Phase 3: Family circle groups, single-use 24h hashed invites, and strict dose-only sharing RLS.

create table if not exists public.family_groups (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'My Family',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_family_groups_updated_at on public.family_groups;
create trigger trg_family_groups_updated_at
  before update on public.family_groups
  for each row execute function public.set_updated_at();

create table if not exists public.family_memberships (
  group_id uuid not null references public.family_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null default 'member' check (role in ('owner', 'member')),
  care_role text not null default 'adult' check (care_role in ('owner', 'elderly', 'child', 'adult', 'dependent')),
  revoked_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (group_id, user_id)
);

create index if not exists family_memberships_user_active_idx
  on public.family_memberships (user_id, group_id)
  where revoked_at is null;

create table if not exists public.family_invites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.family_groups(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  code_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid references auth.users(id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists family_invites_group_idx
  on public.family_invites (group_id, expires_at desc);

create or replace function public.shares_active_family_group(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.family_memberships self_m
    join public.family_memberships target_m
      on target_m.group_id = self_m.group_id
    where self_m.user_id = (select auth.uid())
      and target_m.user_id = target_user_id
      and self_m.revoked_at is null
      and target_m.revoked_at is null
  );
$$;

alter table public.family_groups enable row level security;
alter table public.family_memberships enable row level security;
alter table public.family_invites enable row level security;

-- family_groups RLS
drop policy if exists family_groups_select_member on public.family_groups;
create policy family_groups_select_member
  on public.family_groups for select to authenticated
  using (
    owner_user_id = (select auth.uid())
    or exists (
      select 1 from public.family_memberships m
      where m.group_id = id
        and m.user_id = (select auth.uid())
        and m.revoked_at is null
    )
  );

drop policy if exists family_groups_insert_owner on public.family_groups;
create policy family_groups_insert_owner
  on public.family_groups for insert to authenticated
  with check (owner_user_id = (select auth.uid()));

drop policy if exists family_groups_update_owner on public.family_groups;
create policy family_groups_update_owner
  on public.family_groups for update to authenticated
  using (owner_user_id = (select auth.uid()))
  with check (owner_user_id = (select auth.uid()));

drop policy if exists family_groups_delete_owner on public.family_groups;
create policy family_groups_delete_owner
  on public.family_groups for delete to authenticated
  using (owner_user_id = (select auth.uid()));

-- family_memberships RLS
drop policy if exists family_memberships_select_group on public.family_memberships;
create policy family_memberships_select_group
  on public.family_memberships for select to authenticated
  using (
    user_id = (select auth.uid())
    or (revoked_at is null and public.shares_active_family_group(user_id))
    or exists (
      select 1 from public.family_groups g
      where g.id = group_id and g.owner_user_id = (select auth.uid())
    )
  );

drop policy if exists family_memberships_insert_owner on public.family_memberships;
create policy family_memberships_insert_owner
  on public.family_memberships for insert to authenticated
  with check (
    exists (
      select 1 from public.family_groups g
      where g.id = group_id and g.owner_user_id = (select auth.uid())
    )
  );

drop policy if exists family_memberships_update_owner on public.family_memberships;
create policy family_memberships_update_owner
  on public.family_memberships for update to authenticated
  using (
    exists (
      select 1 from public.family_groups g
      where g.id = group_id and g.owner_user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.family_groups g
      where g.id = group_id and g.owner_user_id = (select auth.uid())
    )
  );

drop policy if exists family_memberships_delete_owner on public.family_memberships;
create policy family_memberships_delete_owner
  on public.family_memberships for delete to authenticated
  using (
    exists (
      select 1 from public.family_groups g
      where g.id = group_id and g.owner_user_id = (select auth.uid())
    )
  );

-- family_invites RLS: owner-only (invite redemption runs server-side via hash lookup)
drop policy if exists family_invites_owner_select on public.family_invites;
create policy family_invites_owner_select
  on public.family_invites for select to authenticated
  using (
    exists (
      select 1 from public.family_groups g
      where g.id = group_id and g.owner_user_id = (select auth.uid())
    )
  );

drop policy if exists family_invites_owner_insert on public.family_invites;
create policy family_invites_owner_insert
  on public.family_invites for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and exists (
      select 1 from public.family_groups g
      where g.id = group_id and g.owner_user_id = (select auth.uid())
    )
  );

drop policy if exists family_invites_owner_update on public.family_invites;
create policy family_invites_owner_update
  on public.family_invites for update to authenticated
  using (
    exists (
      select 1 from public.family_groups g
      where g.id = group_id and g.owner_user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.family_groups g
      where g.id = group_id and g.owner_user_id = (select auth.uid())
    )
  );

drop policy if exists family_invites_owner_delete on public.family_invites;
create policy family_invites_owner_delete
  on public.family_invites for delete to authenticated
  using (
    exists (
      select 1 from public.family_groups g
      where g.id = group_id and g.owner_user_id = (select auth.uid())
    )
  );

-- dose_events sharing policy: active group members can read ONLY dose_events of members in the same group.
-- Never grants access to medical_records, chat_messages, uploaded_files, or notes.
drop policy if exists dose_events_select_family_circle on public.dose_events;
create policy dose_events_select_family_circle
  on public.dose_events for select to authenticated
  using (
    (select auth.uid()) = user_id
    or public.shares_active_family_group(user_id)
  );

-- Minimal-column view exposing ONLY member display_name + medicine_name, slot_label, scheduled_at, status.
create or replace view public.family_dose_feed
with (security_invoker = true) as
  select
    d.id,
    d.user_id,
    coalesce(nullif(m.display_name, ''), 'Family member') as display_name,
    d.medicine_name,
    d.slot_label,
    d.scheduled_at,
    d.status
  from public.dose_events d
  join public.family_memberships m
    on m.user_id = d.user_id
   and m.revoked_at is null
  where public.shares_active_family_group(d.user_id);

grant select, insert, update, delete on public.family_groups to authenticated;
grant select, insert, update, delete on public.family_memberships to authenticated;
grant select, insert, update, delete on public.family_invites to authenticated;
grant select on public.family_dose_feed to authenticated;
grant all privileges on public.family_groups to service_role;
grant all privileges on public.family_memberships to service_role;
grant all privileges on public.family_invites to service_role;
