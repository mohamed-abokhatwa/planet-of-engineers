-- 1.4.0: "Invite friends". A new user can say who invited them (by username), once, within 30 days of joining.
-- The inviter sees how many friends joined through them and earns badges at 1, 3 and 10.
-- Safe to run again. Old app versions never call these functions.

create table if not exists public.invites (
  invitee uuid primary key references public.profiles (id) on delete cascade,
  inviter uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists invites_inviter_idx on public.invites (inviter);
alter table public.invites enable row level security;
-- no policies: nobody reads or writes the table directly, only through the functions below
revoke all on public.invites from public, anon, authenticated;

-- Returns 'ok', 'already', 'not_found', 'self', 'too_old' or 'no_profile'.
create or replace function public.claim_invite(p_handle text)
returns text language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  joined timestamptz;
  who uuid;
begin
  if me is null then raise exception 'not_allowed'; end if;
  select created_at into joined from profiles where id = me;
  if joined is null then return 'no_profile'; end if;
  if exists (select 1 from invites where invitee = me) then return 'already'; end if;
  if joined < now() - interval '30 days' then return 'too_old'; end if;
  select id into who from profiles where lower(handle) = lower(btrim(coalesce(p_handle, ''), ' @'));
  if who is null then return 'not_found'; end if;
  if who = me then return 'self'; end if;
  insert into invites (invitee, inviter) values (me, who) on conflict do nothing;
  return 'ok';
end $$;

-- My invite numbers: how many joined through me, who invited me, and whether I can still say who invited me.
create or replace function public.my_invites()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'not_allowed'; end if;
  return jsonb_build_object(
    'count', (select count(*) from invites where inviter = me),
    'invited_by', (select p.handle from invites i join profiles p on p.id = i.inviter where i.invitee = me),
    'can_claim', not exists (select 1 from invites where invitee = me)
                 and exists (select 1 from profiles where id = me and created_at >= now() - interval '30 days')
  );
end $$;

revoke all on function public.claim_invite(text) from public, anon;
revoke all on function public.my_invites() from public, anon;
grant execute on function public.claim_invite(text) to authenticated;
grant execute on function public.my_invites() to authenticated;
