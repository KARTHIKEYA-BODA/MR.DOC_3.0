-- Safe rolling upgrade: older deployments retain these values in user_data.
alter table public.chats
  add column if not exists assistant_state jsonb not null default '{}'::jsonb;
alter table public.appointments
  add column if not exists reminder_minutes integer not null default 0
    check (reminder_minutes in (0, 60, 120)),
  add column if not exists reminder_fired_at text not null default '';

-- Backfill only matching, owner-scoped rows from the last workspace snapshot.
update public.chats c set assistant_state = item -> 'assistantState'
from public.user_data u, lateral jsonb_array_elements(
  case when jsonb_typeof(u.data_json -> 'chats') = 'array' then u.data_json -> 'chats' else '[]'::jsonb end
) item
where c.user_id = u.user_id and c.id = item ->> 'id'
  and c.assistant_state = '{}'::jsonb and jsonb_typeof(item -> 'assistantState') = 'object';

update public.appointments a set
  reminder_minutes = case when item ->> 'reminderMinutes' in ('60', '120') then (item ->> 'reminderMinutes')::integer else 0 end,
  reminder_fired_at = coalesce(item ->> 'reminderFiredAt', '')
from public.user_data u, lateral jsonb_array_elements(
  case when jsonb_typeof(u.data_json -> 'appointments') = 'array' then u.data_json -> 'appointments' else '[]'::jsonb end
) item
where a.user_id = u.user_id and a.id = item ->> 'id' and a.reminder_minutes = 0;
