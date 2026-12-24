-- The AI question bank (build 37). The table has been live since 16 Nov 2026; this file puts it in the repo.
-- It matches the live table as read on 23 Dec 2026, so running it there changes nothing. It is for rebuilding the
-- database from the repo. Safe to run again.
-- The project is shared with other apps: nothing here touches their tables.

create table if not exists public.tef_ai_questions (
  id bigint generated always as identity primary key,            -- order inside a subject; the answer history relies on it
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  topic_id text not null check (topic_id ~ '^g[0-9]{1,3}$'),
  also text[] not null default '{}',
  sig text not null check (length(sig) <= 400),                  -- hash of the question: never stored twice
  q jsonb not null check (pg_column_size(q) < 6000),
  created_at timestamptz not null default now(),
  unique (user_id, sig)
);

create index if not exists tef_ai_questions_user_id_idx on public.tef_ai_questions (user_id, id);

alter table public.tef_ai_questions enable row level security;

-- Own rows only: a signed-in learner reads and adds. No update or delete policy, so nobody changes a row through the API.
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'tef_ai_questions'
                 and policyname = 'read own tef ai questions') then
    create policy "read own tef ai questions" on public.tef_ai_questions
    for select to authenticated using ((select auth.uid()) = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'tef_ai_questions'
                 and policyname = 'insert own tef ai questions') then
    create policy "insert own tef ai questions" on public.tef_ai_questions
    for insert to authenticated with check ((select auth.uid()) = user_id);
  end if;
end $$;

revoke all on public.tef_ai_questions from anon;
grant select, insert on public.tef_ai_questions to authenticated;
