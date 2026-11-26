-- Version 1.2: profile photos, account recovery keys, and a larger daily-challenge bank.
-- Additive only: every function used by 1.0 and 1.1 keeps its signature and behaviour.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- ───────────────────────── Profile photos ─────────────────────────
-- The photo lives in the public 'avatars' bucket under <user id>/<random>.jpg; the profile keeps its path.

alter table public.profiles add column if not exists avatar_path text check (char_length(avatar_path) <= 120);
-- profiles are directly writable by their owner, so the photo must sit in the owner's own folder
alter table public.profiles drop constraint if exists profiles_avatar_own;
alter table public.profiles add constraint profiles_avatar_own check (avatar_path is null or avatar_path like id::text || '/%');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 307200, array['image/jpeg', 'image/png'])
on conflict (id) do nothing;

drop policy if exists "avatars: upload own folder" on storage.objects;
drop policy if exists "avatars: update own" on storage.objects;
drop policy if exists "avatars: delete own" on storage.objects;
drop policy if exists "avatars: list own" on storage.objects;
create policy "avatars: upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars: update own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars: delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars: list own" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

/** Sets (or with null removes) the caller's photo. Suspended users may only remove theirs. */
create or replace function public.set_my_avatar(p_path text)
returns void language plpgsql security definer set search_path = public as $$
declare
  uid uuid := require_user();
begin
  if p_path is not null then
    if not can_post(uid) then raise exception 'suspended'; end if;
    if p_path !~ ('^' || uid::text || '/[A-Za-z0-9_-]{6,40}\.(jpg|png)$') then raise exception 'invalid'; end if;
  end if;
  update profiles set avatar_path = p_path where id = uid;
  delete from photo_reports where target_id = uid;
end $$;

/** Photo paths for up to 200 handles (people with a photo who are not banned). */
create or replace function public.avatars_for(p_handles text[])
returns table (handle text, path text) language sql stable security definer set search_path = public as $$
  select p.handle, p.avatar_path
  from profiles p
  where p.avatar_path is not null
    and lower(p.handle) in (select lower(x) from unnest(p_handles[1:200]) x)
    and not exists (select 1 from sanctions s where s.user_id = p.id and s.kind = 'ban' and not s.lifted);
$$;

-- A photo reported by 3 different people is removed automatically; staff can also remove it.
create table if not exists public.photo_reports (
  user_id uuid not null references public.profiles on delete cascade,
  target_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, target_id)
);
alter table public.photo_reports enable row level security;

create or replace function public.report_photo(p_handle text)
returns void language plpgsql security definer set search_path = public as $$
declare
  uid uuid := require_user();
  target uuid;
begin
  select id into target from profiles where lower(handle) = lower(p_handle) and avatar_path is not null;
  if target is null or target = uid then return; end if;
  insert into photo_reports (user_id, target_id) values (uid, target) on conflict do nothing;
  if (select count(*) from photo_reports where target_id = target) >= 3 then
    update profiles set avatar_path = null where id = target;
    delete from photo_reports where target_id = target;
  end if;
end $$;

create or replace function public.mod_remove_photo(p_handle text)
returns void language plpgsql security definer set search_path = public as $$
declare
  uid uuid := require_staff();
  target uuid;
begin
  select id into target from profiles where lower(handle) = lower(p_handle);
  if target is null then raise exception 'not found'; end if;
  if target <> uid and not outranks(uid, target) then raise exception 'forbidden'; end if;
  if staff_role(uid) = 'uni_moderator' and target <> uid
     and not exists (select 1 from profiles p join staff s on s.user_id = uid where p.id = target and p.university_id = s.university_id) then
    raise exception 'forbidden';
  end if;
  update profiles set avatar_path = null where id = target;
  delete from photo_reports where target_id = target;
  perform log_action(uid, 'remove_photo', 'user', p_handle, null, null);
end $$;

-- mod_user also returns the photo path and how many people reported it (same signature as 1.1).
create or replace function public.mod_user(p_handle text)
returns json language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := require_staff();
  t record;
begin
  select p.*, s.reputation into t from profiles p left join user_stats s on s.user_id = p.id where lower(p.handle) = lower(p_handle);
  if t.id is null then return null; end if;
  return json_build_object(
    'handle', t.handle, 'discipline', t.discipline, 'country', t.country, 'role', t.role, 'reputation', coalesce(t.reputation, 0),
    'joined', t.created_at, 'staffRole', staff_role(t.id), 'universityId', t.university_id,
    'universityName', (select name from universities where id = t.university_id),
    'questions', (select count(*) from questions where author_id = t.id),
    'answers', (select count(*) from answers where author_id = t.id),
    'reportsAgainst', (select coalesce(sum(report_count), 0) from questions where author_id = t.id) + (select coalesce(sum(report_count), 0) from answers where author_id = t.id),
    'canPost', can_post(t.id),
    'avatarPath', t.avatar_path,
    'photoReports', (select count(*) from photo_reports where target_id = t.id),
    'sanctions', coalesce((select json_agg(json_build_object('kind', x.kind, 'reason', x.reason, 'until', x.until, 'lifted', x.lifted, 'createdAt', x.created_at,
                    'by', (select handle from profiles where id = x.by_user)) order by x.created_at desc) from sanctions x where x.user_id = t.id), '[]'::json)
  );
end $$;

-- ───────────────────────── Account recovery ─────────────────────────
-- Accounts are anonymous. A user can create a recovery key (shown once, only its hash is stored) and use it
-- with their username on a new phone. The account then moves to the new phone's sign-in (the photo is
-- re-uploaded from the new phone, because photos live in a folder named after the sign-in).

create table if not exists public.account_keys (
  user_id uuid primary key references public.profiles on delete cascade,
  key_hash text not null,
  created_at timestamptz not null default now()
);
alter table public.account_keys enable row level security;

create table if not exists public.recovery_attempts (
  handle_lower text not null,
  at timestamptz not null default now()
);
create index if not exists recovery_attempts_idx on public.recovery_attempts (handle_lower, at);
alter table public.recovery_attempts enable row level security;

create or replace function public.has_recovery_key()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from account_keys where user_id = auth.uid());
$$;

/** Creates (or replaces) the caller's recovery key and returns it once, as XXXX-XXXX-XXXX-XXXX. */
create or replace function public.create_recovery_key()
returns text language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  uid uuid := require_user();
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';  -- 32 symbols, no I/O/0/1
  b bytea := gen_random_bytes(16);
  k text := '';
begin
  if not exists (select 1 from profiles where id = uid) then raise exception 'no profile'; end if;
  for i in 0..15 loop
    k := k || substr(alphabet, (get_byte(b, i) % 32) + 1, 1);
  end loop;
  insert into account_keys (user_id, key_hash) values (uid, crypt(k, gen_salt('bf', 8)))
  on conflict (user_id) do update set key_hash = excluded.key_hash, created_at = now();
  return substr(k, 1, 4) || '-' || substr(k, 5, 4) || '-' || substr(k, 9, 4) || '-' || substr(k, 13, 4);
end $$;

/**
 * Moves the account named p_handle to the caller's sign-in when p_key matches. Any profile the caller already
 * has on this phone is replaced. Returns {ok: true} or {ok: false, reason: 'invalid' | 'locked'}.
 */
create or replace function public.claim_account(p_handle text, p_key text)
returns json language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  me uuid := require_user();
  old uuid;
  original text;
  h text;
  norm text := upper(regexp_replace(coalesce(p_key, ''), '[^A-Za-z0-9]', '', 'g'));
  r record;
begin
  delete from recovery_attempts where at < now() - interval '1 day';
  if (select count(*) from recovery_attempts where handle_lower = lower(btrim(coalesce(p_handle, '')))) >= 10 then
    return json_build_object('ok', false, 'reason', 'locked');
  end if;
  select p.id, p.handle, k.key_hash into old, original, h
  from profiles p join account_keys k on k.user_id = p.id
  where lower(p.handle) = lower(btrim(coalesce(p_handle, '')));
  if old is null or char_length(norm) <> 16 or crypt(norm, h) <> h then
    insert into recovery_attempts (handle_lower) values (lower(btrim(coalesce(p_handle, ''))));
    return json_build_object('ok', false, 'reason', 'invalid');
  end if;
  if old = me then return json_build_object('ok', true); end if;

  -- the fresh profile this phone may have made is replaced by the recovered one
  delete from profiles where id = me;
  update profiles set handle = 'x' || substr(md5(random()::text), 1, 15) where id = old;
  insert into profiles
  select (jsonb_populate_record(null::profiles, to_jsonb(p) || jsonb_build_object('id', me, 'handle', original, 'avatar_path', null))).*
  from profiles p where p.id = old;
  delete from user_stats where user_id = me;  -- made by the insert trigger; the old row moves below
  for r in
    select c.conrelid::regclass as tbl, a.attname as col
    from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
    where c.contype = 'f' and c.confrelid = 'public.profiles'::regclass
  loop
    execute format('update %s set %I = $1 where %I = $2', r.tbl, r.col, r.col) using me, old;
  end loop;
  delete from profiles where id = old;
  delete from auth.users where id = old;
  return json_build_object('ok', true);
end $$;

-- ───────────────────────── Daily challenge, larger bank (1.2+) ─────────────────────────
-- 1.0/1.1 keep using challenge_keys (32 questions). 1.2 uses challenge_keys2 (filled by 0007_challenge_keys2.sql).

create table if not exists public.challenge_keys2 (
  idx int primary key,
  answer smallint not null check (answer between 0 and 3)
);
alter table public.challenge_keys2 enable row level security;

create or replace function public.challenge_index2(d date)
returns int language sql stable security definer set search_path = public as $$
  select ((d - date '1970-01-01') % greatest((select count(*) from challenge_keys2), 1))::int;
$$;

/** Size of the 1.2 bank; the app uses it to pick today's question (0 = not installed yet). */
create or replace function public.challenge_bank2()
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from challenge_keys2;
$$;

create or replace function public.answer_challenge2(p_choice int)
returns json language plpgsql security definer set search_path = public as $$
declare
  uid uuid := require_user();
  d date := (now() at time zone 'utc')::date;
  is_correct boolean;
  existing record;
begin
  select * into existing from challenge_answers c where c.user_id = uid and c.day = d;
  if found then return json_build_object('correct', existing.correct); end if;
  select (k.answer = p_choice) into is_correct from challenge_keys2 k where k.idx = challenge_index2(d);
  is_correct := coalesce(is_correct, false);
  insert into challenge_answers (user_id, day, choice, correct) values (uid, d, p_choice, is_correct);
  update user_stats s set
    streak = case when s.last_challenge_day = d - 1 then s.streak + 1 when s.last_challenge_day = d then s.streak else 1 end,
    last_challenge_day = d,
    challenges_correct = s.challenges_correct + (case when is_correct then 1 else 0 end),
    reputation = s.reputation + (case when is_correct then 1 else 0 end)
  where s.user_id = uid;
  return json_build_object('correct', is_correct);
end $$;

-- ───────────────────────── Permissions ─────────────────────────

revoke all on function public.set_my_avatar, public.avatars_for, public.report_photo, public.mod_remove_photo,
  public.has_recovery_key, public.create_recovery_key, public.claim_account, public.answer_challenge2, public.challenge_bank2 from public, anon;
grant execute on function public.set_my_avatar, public.avatars_for, public.report_photo, public.mod_remove_photo,
  public.has_recovery_key, public.create_recovery_key, public.claim_account, public.answer_challenge2, public.challenge_bank2 to authenticated;
revoke all on function public.challenge_index2 from public, anon, authenticated;
revoke all on table public.photo_reports, public.account_keys, public.recovery_attempts, public.challenge_keys2 from anon, authenticated;
