-- 1.3: anonymous usage counts. The app sends aggregated counts (event, short key, number) with its platform and
-- version; no user id, inputs or text are stored. Daily totals per event/key/platform/version only.
-- Old app versions never call this. Safe to run again.

create table if not exists public.usage_daily (
  day date not null default (now() at time zone 'utc')::date,
  event text not null check (event in ('open', 'screen', 'tool', 'pdf', 'share', 'practice', 'exam_start', 'exam_done', 'review_ask')),
  key text not null default '' check (key ~ '^[a-z0-9_/-]{0,40}$'),
  platform text not null default '' check (platform in ('', 'ios', 'android', 'web')),
  version text not null default '' check (version ~ '^[0-9.]{0,12}$'),
  n bigint not null default 0,
  primary key (day, event, key, platform, version)
);
alter table public.usage_daily enable row level security;
-- no policies: nobody reads or writes the table directly; the owner reads it in the SQL editor
revoke all on public.usage_daily from anon, authenticated;

create or replace function public.log_usage(p_rows jsonb, p_platform text, p_version text)
returns void language plpgsql security definer set search_path = public as $$
declare r jsonb; v_event text; v_key text; v_n int; v_platform text; v_version text;
begin
  if auth.uid() is null then return; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 50 then return; end if;
  v_platform := case when p_platform in ('ios', 'android', 'web') then p_platform else '' end;
  v_version := case when coalesce(p_version, '') ~ '^[0-9.]{0,12}$' then coalesce(p_version, '') else '' end;
  for r in select * from jsonb_array_elements(p_rows) loop
    v_event := r->>'e';
    v_key := lower(coalesce(r->>'k', ''));
    v_n := least(greatest(coalesce((r->>'n')::int, 0), 0), 500);
    -- anything unexpected is skipped, never an error for the app
    continue when v_n = 0
      or v_event is null
      or v_event not in ('open', 'screen', 'tool', 'pdf', 'share', 'practice', 'exam_start', 'exam_done', 'review_ask')
      or v_key !~ '^[a-z0-9_/-]{0,40}$';
    insert into usage_daily (event, key, platform, version, n) values (v_event, v_key, v_platform, v_version, v_n)
    on conflict (day, event, key, platform, version) do update set n = usage_daily.n + excluded.n;
  end loop;
exception when others then
  return;
end $$;
revoke all on function public.log_usage(jsonb, text, text) from public, anon;
grant execute on function public.log_usage(jsonb, text, text) to authenticated;

-- Keep a year of daily counts (the daily cleanup in 0003 runs on Supabase only).
create or replace function public.prune_usage() returns void language sql security definer set search_path = public as $$
  delete from usage_daily where day < (now() at time zone 'utc')::date - 400;
$$;
revoke all on function public.prune_usage() from public, anon, authenticated;
