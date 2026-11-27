-- Mr.Doc AI Health Copilot - Supabase Storage Buckets & Access Policies
-- Creates private buckets for medical record uploads (images/PDFs) and profile avatars,
-- enforcing per-user folder isolation: <user_id>/...

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'medical-records',
    'medical-records',
    false,
    10485760,
    array['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
  ),
  (
    'profile-avatars',
    'profile-avatars',
    false,
    5242880,
    array['image/png', 'image/jpeg', 'image/webp']
  )
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "medical_records_select_own" on storage.objects;
create policy "medical_records_select_own"
on storage.objects for select
to authenticated
using (
  bucket_id = 'medical-records'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "medical_records_insert_own" on storage.objects;
create policy "medical_records_insert_own"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'medical-records'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "medical_records_update_own" on storage.objects;
create policy "medical_records_update_own"
on storage.objects for update
to authenticated
using (
  bucket_id = 'medical-records'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'medical-records'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "medical_records_delete_own" on storage.objects;
create policy "medical_records_delete_own"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'medical-records'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "profile_avatars_select_own" on storage.objects;
create policy "profile_avatars_select_own"
on storage.objects for select
to authenticated
using (
  bucket_id = 'profile-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "profile_avatars_insert_own" on storage.objects;
create policy "profile_avatars_insert_own"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'profile-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "profile_avatars_update_own" on storage.objects;
create policy "profile_avatars_update_own"
on storage.objects for update
to authenticated
using (
  bucket_id = 'profile-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'profile-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "profile_avatars_delete_own" on storage.objects;
create policy "profile_avatars_delete_own"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'profile-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
