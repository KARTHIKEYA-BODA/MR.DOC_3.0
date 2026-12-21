-- Track server-generated appointment email subject tags per user.

alter table if exists public.appointments
  add column if not exists email_subject_tag text not null default '',
  add column if not exists email_status text not null default '';
