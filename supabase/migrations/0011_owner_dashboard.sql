-- 1.3.1: "App progress" for the owner, in the app (Me → App progress). Only totals: no names, no individual data.
-- Safe to run again. Old app versions never call it.

create or replace function public.owner_dashboard()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  today date := (now() at time zone 'utc')::date;
  r jsonb;
begin
  if staff_role(auth.uid()) is distinct from 'owner' then
    raise exception 'not_allowed';
  end if;
  select jsonb_build_object(
    'generated_at', now(),
    -- people
    'users_total',   (select count(*) from profiles),
    'users_today',   (select count(*) from profiles where created_at >= today),
    'users_7d',      (select count(*) from profiles where created_at >= today - 6),
    'users_prev_7d', (select count(*) from profiles where created_at >= today - 13 and created_at < today - 6),
    'users_30d',     (select count(*) from profiles where created_at >= today - 29),
    'students',      (select count(*) from profiles where role = 'student'),
    'countries',     (select count(distinct country) from profiles where country <> 'XX'),
    -- activity (anonymous counts from 1.3; one "open" per device per day)
    'active_today',  (select coalesce(sum(n), 0) from usage_daily where event = 'open' and day = today),
    'active_7d_avg', (select round(coalesce(sum(n), 0) / 7.0, 1) from usage_daily where event = 'open' and day >= today - 6),
    'active_prev_7d_avg', (select round(coalesce(sum(n), 0) / 7.0, 1) from usage_daily where event = 'open' and day >= today - 13 and day < today - 6),
    'tools_7d',      (select coalesce(sum(n), 0) from usage_daily where event = 'tool' and day >= today - 6),
    'pdf_7d',        (select coalesce(sum(n), 0) from usage_daily where event = 'pdf' and day >= today - 6),
    'shares_7d',     (select coalesce(sum(n), 0) from usage_daily where event = 'share' and day >= today - 6),
    'exams_7d',      (select coalesce(sum(n), 0) from usage_daily where event = 'exam_done' and day >= today - 6),
    -- community
    'questions_total', (select count(*) from questions),
    'questions_7d',    (select count(*) from questions where created_at >= today - 6),
    'answers_total',   (select count(*) from answers),
    'answers_7d',      (select count(*) from answers where created_at >= today - 6),
    'salaries_total',  (select count(*) from salaries),
    'challenge_7d',    (select count(*) from challenge_answers where day >= today - 6),
    -- lists
    'top_tools', coalesce((select jsonb_agg(jsonb_build_object('k', key, 'n', n) order by n desc) from (
        select key, sum(n)::int as n from usage_daily where event = 'tool' and day >= today - 29 group by key order by 2 desc limit 8) t), '[]'::jsonb),
    'top_countries', coalesce((select jsonb_agg(jsonb_build_object('k', country, 'n', n) order by n desc) from (
        select country, count(*)::int as n from profiles group by country order by 2 desc limit 8) t), '[]'::jsonb),
    'platforms', coalesce((select jsonb_agg(jsonb_build_object('k', platform, 'n', n) order by n desc) from (
        select platform, sum(n)::int as n from usage_daily where event = 'open' and day >= today - 29 and platform <> '' group by platform) t), '[]'::jsonb),
    -- last 30 days, oldest first: new users and active devices per day
    'daily', (select jsonb_agg(jsonb_build_object('d', d,
                'new', (select count(*) from profiles where created_at >= d and created_at < d + 1),
                'active', (select coalesce(sum(n), 0) from usage_daily where event = 'open' and day = d)) order by d)
              from generate_series(today - 29, today, interval '1 day') as g(d0), lateral (select g.d0::date as d) x)
  ) into r;
  return r;
end $$;
revoke all on function public.owner_dashboard() from public, anon;
grant execute on function public.owner_dashboard() to authenticated;
