-- Restore of this app's three tables from the CSV files that backup.sql wrote, read from the current folder.
-- How to run it: README, « Backup and restore ».
--   no option               rehearsal: does everything, prints the counts, then takes it all back
--   -v commit=yes           for real
--   -v replace_user=<uuid>  also puts this one account's progress back to the backup (otherwise existing progress is kept)
-- It adds the rows that are missing and never deletes one. It writes to learner_state, study_events and
-- tef_ai_questions only; auth.users is read, to leave out accounts that no longer exist.
\set ON_ERROR_STOP on
-- Windows consoles start in another alphabet: the files are always UTF-8.
\encoding UTF8
\if :{?commit}
\else
  \set commit no
\endif
\if :{?replace_user}
\else
  \set replace_user ''
\endif
select :'commit' = 'yes' as for_real \gset

begin;
create temp table b_state (user_id uuid, state jsonb, updated_at timestamptz) on commit drop;
create temp table b_events (id bigint, user_id uuid, kind text, payload jsonb, created_at timestamptz) on commit drop;
create temp table b_questions (id bigint, user_id uuid, topic_id text, also text[], sig text, q jsonb, created_at timestamptz) on commit drop;
create temp table b_result (table_name text, in_backup bigint, added bigint, replaced bigint, no_account bigint, not_restored bigint) on commit drop;

\copy b_state from 'pasko-learner_state.csv' with (format csv, header match)
\copy b_events from 'pasko-study_events.csv' with (format csv, header match)
\copy b_questions from 'pasko-tef_ai_questions.csv' with (format csv, header match)

-- Progress. A replaced row gets a fresh date inside the state too: the app keeps whichever copy is newer, so without it
-- a phone would send its own copy over the restored one.
with rep as (
  update public.learner_state t
  set state = jsonb_set(b.state, '{updatedAt}', to_jsonb(to_char(clock_timestamp() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))),
      updated_at = clock_timestamp()
  from b_state b
  where t.user_id = b.user_id and b.user_id = nullif(:'replace_user', '')::uuid
  returning 1
), ins as (
  insert into public.learner_state (user_id, state, updated_at)
  select b.user_id, b.state, b.updated_at from b_state b join auth.users u on u.id = b.user_id
  on conflict do nothing
  returning 1
)
insert into b_result select 'learner_state', (select count(*) from b_state), (select count(*) from ins), (select count(*) from rep),
  (select count(*) from b_state b where not exists (select 1 from auth.users u where u.id = b.user_id));

with ins as (
  insert into public.study_events (id, user_id, kind, payload, created_at)
  select b.id, b.user_id, b.kind, b.payload, b.created_at from b_events b join auth.users u on u.id = b.user_id order by b.id
  on conflict do nothing
  returning 1
)
insert into b_result select 'study_events', (select count(*) from b_events), (select count(*) from ins), 0,
  (select count(*) from b_events b where not exists (select 1 from auth.users u where u.id = b.user_id));

-- Questions keep their id: the answer history and each phone's copy go by it.
with ins as (
  insert into public.tef_ai_questions (id, user_id, topic_id, also, sig, q, created_at) overriding system value
  select b.id, b.user_id, b.topic_id, b.also, b.sig, b.q, b.created_at from b_questions b join auth.users u on u.id = b.user_id order by b.id
  on conflict do nothing
  returning 1
)
insert into b_result select 'tef_ai_questions', (select count(*) from b_questions), (select count(*) from ins), 0,
  (select count(*) from b_questions b where not exists (select 1 from auth.users u where u.id = b.user_id));

-- not_restored: rows of an existing account that are still not in the table (their id is used by another row). Expect 0.
update b_result set not_restored = case table_name
  when 'learner_state' then (select count(*) from b_state b join auth.users u on u.id = b.user_id
    where not exists (select 1 from public.learner_state t where t.user_id = b.user_id))
  when 'study_events' then (select count(*) from b_events b join auth.users u on u.id = b.user_id
    where not exists (select 1 from public.study_events t where t.id = b.id and t.user_id = b.user_id and t.created_at = b.created_at))
  else (select count(*) from b_questions b join auth.users u on u.id = b.user_id
    where not exists (select 1 from public.tef_ai_questions t where t.user_id = b.user_id and t.sig = b.sig)) end;
select * from b_result order by table_name;

\if :for_real
  -- New rows must continue after the restored ones. The counters only ever move up.
  select setval(s, m) is not null as counter_ok from (
    select pg_get_serial_sequence('public.study_events', 'id')::regclass as s, (select max(id) from public.study_events) as m
    union all
    select pg_get_serial_sequence('public.tef_ai_questions', 'id')::regclass, (select max(id) from public.tef_ai_questions)
  ) c where m > coalesce(pg_sequence_last_value(s), 0);
  commit;
  \echo Restored.
\else
  rollback;
  \echo Rehearsal only: nothing was changed. Add -v commit=yes to restore for real.
\endif
