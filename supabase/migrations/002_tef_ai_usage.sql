-- Build 50: per-user monthly AI usage (api/_quota.js). Run once in the Supabase SQL editor.
-- Safe to run again. It only adds objects named tef_...; no existing table, policy or setting changes.
-- The project is shared with other apps: nothing here touches their tables.

create table if not exists public.tef_ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  month text not null check (month ~ '^[0-9]{4}-[0-9]{2}$'),   -- UTC month, e.g. 2026-12
  kind text not null check (kind ~ '^[a-z]{1,20}$'),            -- writing, oral, notes, tutor, exercises, voice, translate
  count integer not null default 0 check (count >= 0),          -- calls; minutes for voice
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, month, kind)
);

alter table public.tef_ai_usage enable row level security;

-- A learner may read their own rows. Nobody writes rows directly: no insert, update or delete policy,
-- and the write privileges are taken away as well. Rows change only through the two functions below.
drop policy if exists "tef read own ai usage" on public.tef_ai_usage;
create policy "tef read own ai usage" on public.tef_ai_usage
for select to authenticated using ((select auth.uid()) = user_id);

revoke all on public.tef_ai_usage from anon;
revoke insert, update, delete, truncate, references, trigger on public.tef_ai_usage from authenticated;
grant select on public.tef_ai_usage to authenticated;

-- Check the caps and count, in one step, for the signed-in learner (auth.uid()) and the current UTC month.
-- p_cap: cap for this kind; p_total_cap: cap for all kinds together; null = no cap of that sort.
-- A learner who calls it directly can only add to their own count, never lower it.
create or replace function public.tef_ai_consume(p_kind text, p_amount integer, p_cap integer, p_total_cap integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_month text := to_char(now() at time zone 'utc', 'YYYY-MM');
  v_kind integer;
  v_total integer;
begin
  if v_user is null then raise exception 'not signed in'; end if;
  if p_kind is null or p_kind !~ '^[a-z]{1,20}$' then raise exception 'bad kind'; end if;
  if p_amount is null or p_amount < 1 or p_amount > 60 then raise exception 'bad amount'; end if;
  -- One count at a time per learner and month, so two requests sent together cannot both pass the last free call.
  perform pg_advisory_xact_lock(hashtextextended('tef_ai_usage:' || v_user::text || ':' || v_month, 0));
  select coalesce(sum(u.count), 0), coalesce(sum(u.count) filter (where u.kind = p_kind), 0)
    into v_total, v_kind
    from public.tef_ai_usage u where u.user_id = v_user and u.month = v_month;
  if p_total_cap is not null and v_total + p_amount > p_total_cap then
    return jsonb_build_object('ok', false, 'reason', 'total', 'used', v_kind, 'total', v_total);
  end if;
  if p_cap is not null and v_kind + p_amount > p_cap then
    return jsonb_build_object('ok', false, 'reason', 'kind', 'used', v_kind, 'total', v_total);
  end if;
  insert into public.tef_ai_usage as u (user_id, month, kind, count)
  values (v_user, v_month, p_kind, p_amount)
  on conflict (user_id, month, kind) do update set count = u.count + excluded.count, updated_at = now();
  return jsonb_build_object('ok', true, 'used', v_kind + p_amount, 'total', v_total + p_amount);
end;
$$;

-- Add the tokens of one AI call to the learner's row for the month (cost tracking only; it gates nothing).
create or replace function public.tef_ai_add_tokens(p_kind text, p_in bigint, p_out bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then return; end if;
  update public.tef_ai_usage u
     set input_tokens = u.input_tokens + least(greatest(coalesce(p_in, 0), 0), 10000000),
         output_tokens = u.output_tokens + least(greatest(coalesce(p_out, 0), 0), 10000000),
         updated_at = now()
   where u.user_id = v_user and u.month = to_char(now() at time zone 'utc', 'YYYY-MM') and u.kind = p_kind;
end;
$$;

revoke all on function public.tef_ai_consume(text, integer, integer, integer) from public, anon;
revoke all on function public.tef_ai_add_tokens(text, bigint, bigint) from public, anon;
grant execute on function public.tef_ai_consume(text, integer, integer, integer) to authenticated;
grant execute on function public.tef_ai_add_tokens(text, bigint, bigint) to authenticated;
