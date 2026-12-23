-- Build 52: error reports on questions (« Signaler une erreur ») reach the publisher.
-- A signed-in learner may insert rows for themself and nothing else: no select, update or delete policy,
-- so learners cannot read the table. The owner reads it in the Supabase dashboard (the dashboard bypasses RLS).
-- Only this new table is touched; nothing of the other apps that share the project.

create table if not exists public.tef_flags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  question_id text not null check (char_length(question_id) between 1 and 300),
  lesson text not null default '' check (char_length(lesson) <= 40),
  qtype text not null default '' check (char_length(qtype) <= 20),
  ai boolean not null default false,
  note text not null default '' check (char_length(note) <= 500),
  build integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.tef_flags enable row level security;

create policy "insert own tef flags" on public.tef_flags
for insert to authenticated with check ((select auth.uid()) = user_id);

revoke all on public.tef_flags from anon, authenticated;
grant insert on public.tef_flags to authenticated;

create index if not exists tef_flags_created_idx on public.tef_flags(created_at desc);
