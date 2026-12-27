-- Fixes from the security review (docs/security-review.md).

------------------------------------------------ closed by default

-- Supabase grants every new table and function to anon and authenticated. From
-- here on a migration must grant what the app needs, so a forgotten line breaks
-- a feature instead of opening it to the internet.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

------------------------------------------------ no passwords

-- Login is passwordless, but the Auth API still takes passwords. One set by
-- someone else (before the owner's first login, or from a borrowed phone) would
-- keep working after "log out", so none is ever stored.
create function public.guard_auth_user() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.encrypted_password := null;
  -- The app has no way to change these, so only someone with a stolen session would.
  if coalesce(new.email_change, '') <> '' or coalesce(new.phone_change, '') <> '' or coalesce(new.phone, '') <> '' then
    raise exception 'changing the email or phone is not allowed';
  end if;
  if pg_column_size(new.raw_user_meta_data) > 8000 then
    raise exception 'user metadata too large';
  end if;
  return new;
end $$;
create trigger guard_auth_user before insert or update on auth.users
  for each row execute function public.guard_auth_user();
update auth.users set encrypted_password = null where encrypted_password is not null;

------------------------------------------------ live location

-- What friends can read. On a mountain (its ski area and 300 m around it, or a
-- check-in spot) that is the exact point. Anywhere else "on the road" is enough:
-- the point is stored to 0.1 degree, about 11 km, so nobody's home shows.
create function public.guard_live_location() returns trigger
language plpgsql set search_path = '' as $$
declare here extensions.geometry := extensions.st_setsrid(extensions.st_makepoint(new.lng, new.lat), 4326);
begin
  -- A spot outlives its last upload by 30 minutes at most, so a phone that can't
  -- reach the server to stop doesn't leave its rider visible for hours.
  new.expires_at := least(new.expires_at, now() + interval '30 minutes');

  if exists (select 1 from public.ski_features s where s.kind = 'area'
             and extensions.st_dwithin(s.geom::extensions.geography, here::extensions.geography, 300))
     or exists (select 1 from public.geofences g where extensions.st_contains(g.area, here))
     -- A mountain whose ski area isn't imported yet: anywhere in its radius.
     or exists (select 1 from public.mountains m
                where extensions.st_distancesphere(extensions.st_makepoint(m.lng, m.lat), here) <= m.radius_m
                  and not exists (select 1 from public.ski_features s where s.mountain = m.id and s.kind = 'area')) then
    return new;
  end if;

  new.lat := round(new.lat::numeric, 1);
  new.lng := round(new.lng::numeric, 1);
  -- Rounding can land in a mountain's radius, and the app would say they are there.
  while new.lat < 90 and exists (select 1 from public.mountains m where extensions.st_distancesphere(
      extensions.st_makepoint(m.lng, m.lat), extensions.st_makepoint(new.lng, new.lat)) <= m.radius_m) loop
    new.lat := round(new.lat::numeric + 0.1, 1);
  end loop;
  return new;
end $$;
create trigger guard before insert or update on public.live_locations
  for each row execute function public.guard_live_location();

-- Realtime sends DELETE events to every subscriber without checking RLS, which
-- told strangers when someone stopped sharing. The app does not listen for them.
alter publication supabase_realtime set (publish = 'insert, update');

------------------------------------------------ check-in history

-- Friends see recent check-ins, not years of someone's movements.
alter policy read_friends on public.check_ins
  using (user_id = (select auth.uid())
         or (created_at > now() - interval '30 days'
             and public.is_friend((select auth.uid()), user_id)));

------------------------------------------------ friend requests and blocks

-- 'ignored' looks like 'pending' to the requester, who can't ask again.
alter table public.friendships drop constraint friendships_status_check;
alter table public.friendships add constraint friendships_status_check
  check (status in ('pending','accepted','blocked','ignored'));

-- Both riders can block each other, one row each (the blocker is the addressee),
-- so blocking first doesn't cancel the other side's block.
drop index public.friendships_pair;
create unique index friendships_pair on public.friendships
  (least(requester_id, addressee_id), greatest(requester_id, addressee_id))
  where status <> 'blocked';

-- A trigger, not a policy: a policy can't see the other rows of a bulk insert.
create function public.guard_request() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status <> 'pending' then return new; end if;
  perform pg_advisory_xact_lock(hashtextextended('request' || new.requester_id::text, 0));
  if exists (select 1 from public.friendships f where f.status = 'blocked'
             and (f.requester_id, f.addressee_id) in ((new.requester_id, new.addressee_id), (new.addressee_id, new.requester_id))) then
    raise exception 'You can''t send this request.';
  end if;
  if (select count(*) from public.friendships f where f.requester_id = new.requester_id
        and (f.status = 'pending' or (f.status = 'ignored' and f.created_at > now() - interval '30 days'))) >= 50 then
    raise exception 'You have too many requests waiting. Try again later.';
  end if;
  return new;
end $$;
create trigger guard before insert on public.friendships
  for each row execute function public.guard_request();

-- The requester isn't told about a block or an ignored request.
alter policy read_own on public.friendships
  using (addressee_id = (select auth.uid())
         or (requester_id = (select auth.uid()) and status not in ('blocked','ignored')));
alter policy answer on public.friendships
  using (addressee_id = (select auth.uid()) and status in ('pending','ignored'))
  with check (addressee_id = (select auth.uid()) and status in ('accepted','blocked','ignored'));
alter policy remove on public.friendships
  using (addressee_id = (select auth.uid())
         or (requester_id = (select auth.uid()) and status not in ('blocked','ignored')));

create or replace function public.block_rider(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null or p_id = me then raise exception 'not allowed'; end if;
  delete from public.friendships f
   where (f.requester_id, f.addressee_id) in ((me, p_id), (p_id, me))
     and not (f.status = 'blocked' and f.addressee_id = p_id);   -- their block of me stays
  insert into public.friendships (requester_id, addressee_id, status) values (p_id, me, 'blocked')
  on conflict (requester_id, addressee_id) do update set status = 'blocked';
end $$;

create or replace function public.my_friends()
returns table (other_id uuid, username text, display_name text, rider_type text,
               avatar jsonb, status text, incoming boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.display_name, p.rider_type,
         case when f.status = 'accepted' then p.avatar end,
         case when f.status = 'ignored' and f.requester_id = (select auth.uid()) then 'pending' else f.status end,
         f.addressee_id = (select auth.uid())
  from public.friendships f
  join public.profiles p on p.id = case when f.requester_id = (select auth.uid())
                                        then f.addressee_id else f.requester_id end
  where (select auth.uid()) in (f.requester_id, f.addressee_id)
    and (f.status <> 'blocked' or f.addressee_id = (select auth.uid()))
  order by p.display_name;
$$;

-- A public profile is still closed to anyone its owner blocked.
create or replace function public.can_see_profile(owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select owner = (select auth.uid())
      or public.is_friend((select auth.uid()), owner)
      or (exists (select 1 from public.preferences p
                  where p.user_id = owner and p.profile_public)
          and not exists (select 1 from public.friendships f
                          where f.status = 'blocked' and f.requester_id = (select auth.uid())
                            and f.addressee_id = owner));
$$;

------------------------------------------------ names

-- "not valid" leaves existing rows alone until their next change.
-- Zero-width joiners stay legal: emoji and Persian need them.
alter table public.profiles add constraint display_name_readable check (
  display_name !~ '[\u0001-\u001F\u007F-\u009F\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180E\u200B\u200E\u200F\u2028-\u202E\u2060-\u206F\u3164\uFEFF\uFFA0]'
  and display_name ~ '[^\s\u200C\u200D\u2800\uFE00-\uFE0F\u0300-\u036F]'
  and display_name !~ '[\u0300-\u036F]{4}') not valid;
alter table public.profiles add constraint username_not_reserved check (
  username !~ '^(admin|administrator|support|help|staff|moderator|mod|official|security|system|root|jerryapres.*|jerry_apres.*)$') not valid;

------------------------------------------------ push tokens

create or replace function public.register_push_token(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_token is null or p_token !~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$' then raise exception 'bad token'; end if;
  insert into public.push_tokens (token, user_id) values (p_token, auth.uid())
  on conflict (token) do update set user_id = excluded.user_id, updated_at = now();
  -- One rider's newest five phones; more is junk.
  delete from public.push_tokens t where t.user_id = auth.uid() and t.token not in (
    select n.token from public.push_tokens n where n.user_id = auth.uid()
    order by n.updated_at desc, n.token = p_token desc limit 5);
end $$;
