-- ADR-0001 (tables, RLS) and ADR-0003 (geofences, server-checked check-ins).
-- Row Level Security is the security boundary: supabase/tests covers every policy.

create extension if not exists postgis with schema extensions;
create extension if not exists pg_cron;

---------------------------------------------------------------- tables

create table public.mountains (
  id       text primary key,
  name     text not null,
  place    text not null,
  lat      double precision not null,
  lng      double precision not null,
  timezone text not null
);

create table public.profiles (
  id            uuid primary key references auth.users on delete cascade,
  username      text unique not null check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name  text not null check (char_length(display_name) between 1 and 40),
  rider_type    text not null default 'snowboard' check (rider_type in ('ski','snowboard')),
  home_mountain text references public.mountains,
  avatar        jsonb not null default '{}' check (pg_column_size(avatar) < 2000),
  onboarded_at  timestamptz,
  created_at    timestamptz not null default now()
);

create table public.preferences (
  user_id        uuid primary key references public.profiles on delete cascade,
  units          text not null default 'imperial' check (units in ('imperial','metric')),
  profile_public boolean not null default false,
  share_default_minutes int not null default 120 check (share_default_minutes between 15 and 480),
  updated_at     timestamptz not null default now()
);

create table public.friendships (
  requester_id uuid references public.profiles on delete cascade,
  addressee_id uuid references public.profiles on delete cascade,
  status       text not null default 'pending' check (status in ('pending','accepted','blocked')),
  created_at   timestamptz not null default now(),
  primary key (requester_id, addressee_id),
  check (requester_id <> addressee_id)
);
-- One relationship per pair, whichever side asked.
create unique index friendships_pair on public.friendships
  (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_addressee on public.friendships (addressee_id);

create table public.badges (
  id          text primary key,
  name        text not null,
  description text not null,
  sprite      text not null
);

create table public.user_badges (
  user_id   uuid references public.profiles on delete cascade,
  badge_id  text references public.badges,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

create table public.geofences (
  id       text primary key,
  mountain text not null references public.mountains,
  name     text not null,
  kind     text not null check (kind in ('base','lodge','summit')),
  area     extensions.geometry(Polygon, 4326) not null,
  badge_id text references public.badges
);
create index geofences_area on public.geofences using gist (area);

create table public.check_ins (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles on delete cascade,
  mountain    text not null references public.mountains,
  geofence_id text not null references public.geofences,
  created_at  timestamptz not null default now()
);
create index check_ins_user_time on public.check_ins (user_id, created_at desc);

-- At most one row per user: no location history.
create table public.live_locations (
  user_id    uuid primary key references public.profiles on delete cascade,
  lat        double precision not null check (lat between -90 and 90),
  lng        double precision not null check (lng between -180 and 180),
  expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);

-- Runs, lifts and ski areas from OpenSkiMap (tools/import-openskimap.mjs).
create table public.ski_features (
  id         bigint generated always as identity primary key,
  mountain   text not null references public.mountains,
  kind       text not null check (kind in ('area','run','lift')),
  name       text,
  difficulty text,
  geom       extensions.geometry(Geometry, 4326) not null
);
create index ski_features_mountain on public.ski_features (mountain);

create table public.push_tokens (
  token      text primary key check (char_length(token) <= 200),
  user_id    uuid not null references public.profiles on delete cascade,
  updated_at timestamptz not null default now()
);
create index push_tokens_user on public.push_tokens (user_id);

-- Server-only: rate limit for "X started sharing" pushes.
create table public.push_state (
  user_id            uuid primary key references public.profiles on delete cascade,
  last_share_push_at timestamptz not null default now()
);

---------------------------------------------------------------- triggers

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username, display_name)
  values (new.id, 'rider_' || substr(replace(new.id::text, '-', ''), 1, 12), 'New rider');
  insert into public.preferences (user_id) values (new.id);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger touch before update on public.preferences
  for each row execute function public.touch_updated_at();
create trigger touch before insert or update on public.live_locations
  for each row execute function public.touch_updated_at();

---------------------------------------------------------------- policy helpers

-- Only answers about pairs that include the caller, so it can't be used to map
-- other people's friendships.
create function public.is_friend(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) in (a, b) and exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester_id = a and f.addressee_id = b) or
           (f.requester_id = b and f.addressee_id = a)));
$$;

create function public.can_see_profile(owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select owner = (select auth.uid())
      or public.is_friend((select auth.uid()), owner)
      or exists (select 1 from public.preferences p
                 where p.user_id = owner and p.profile_public);
$$;

---------------------------------------------------------------- grants + RLS

do $$
declare t text;
begin
  foreach t in array array['mountains','profiles','preferences','friendships','badges',
    'user_badges','geofences','check_ins','live_locations','ski_features',
    'push_tokens','push_state'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

grant select on public.mountains, public.badges, public.geofences, public.ski_features to authenticated;
create policy read_all on public.mountains    for select to authenticated using (true);
create policy read_all on public.badges       for select to authenticated using (true);
create policy read_all on public.geofences    for select to authenticated using (true);
create policy read_all on public.ski_features for select to authenticated using (true);

grant select on public.profiles to authenticated;
grant update (username, display_name, rider_type, home_mountain, avatar, onboarded_at)
  on public.profiles to authenticated;
create policy read_visible on public.profiles for select to authenticated
  using (public.can_see_profile(id));
create policy update_self on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant select on public.preferences to authenticated;
grant update (units, profile_public, share_default_minutes) on public.preferences to authenticated;
create policy read_self on public.preferences for select to authenticated
  using (user_id = (select auth.uid()));
create policy update_self on public.preferences for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, delete on public.friendships to authenticated;
grant insert (requester_id, addressee_id) on public.friendships to authenticated;
grant update (status) on public.friendships to authenticated;
create policy read_own on public.friendships for select to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));
create policy request on public.friendships for insert to authenticated
  with check (requester_id = (select auth.uid()) and status = 'pending');
-- Only a pending request can be answered. A 'blocked' row from block_rider names
-- the blocker as addressee, so without this they could "accept" someone who
-- never asked and see their location.
create policy answer on public.friendships for update to authenticated
  using (addressee_id = (select auth.uid()) and status = 'pending')
  with check (addressee_id = (select auth.uid()) and status in ('accepted','blocked'));
-- Either side may remove a friendship, but only the blocker may lift a block;
-- otherwise a blocked rider could delete it and ask again.
create policy remove on public.friendships for delete to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id)
         and (status <> 'blocked' or addressee_id = (select auth.uid())));

grant select on public.user_badges to authenticated;
create policy read_visible on public.user_badges for select to authenticated
  using (public.can_see_profile(user_id));

grant select on public.check_ins to authenticated;
create policy read_friends on public.check_ins for select to authenticated
  using (user_id = (select auth.uid()) or public.is_friend((select auth.uid()), user_id));

grant select, delete on public.live_locations to authenticated;
grant insert (user_id, lat, lng, expires_at) on public.live_locations to authenticated;
grant update (user_id, lat, lng, expires_at) on public.live_locations to authenticated;
create policy read_live on public.live_locations for select to authenticated
  using (user_id = (select auth.uid())
         or (expires_at > now() and public.is_friend((select auth.uid()), user_id)));
create policy share_insert on public.live_locations for insert to authenticated
  with check (user_id = (select auth.uid())
              and expires_at > now() and expires_at <= now() + interval '481 minutes');
create policy share_update on public.live_locations for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid())
              and expires_at > now() and expires_at <= now() + interval '481 minutes');
create policy share_stop on public.live_locations for delete to authenticated
  using (user_id = (select auth.uid()));

grant select, delete on public.push_tokens to authenticated;
create policy read_self on public.push_tokens for select to authenticated
  using (user_id = (select auth.uid()));
create policy delete_self on public.push_tokens for delete to authenticated
  using (user_id = (select auth.uid()));

---------------------------------------------------------------- RPCs

-- The only writer of check_ins and user_badges. The position is not stored.
create function public.check_in(
  p_lat double precision, p_lng double precision,
  p_accuracy double precision, p_at timestamptz default now()
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  here extensions.geometry;
  last_at timestamptz;
  last_area extensions.geometry;
  spots jsonb;
  earned text[];
begin
  if me is null then raise exception 'not signed in'; end if;
  if p_lat is null or p_lng is null or not (p_lat between -90 and 90 and p_lng between -180 and 180) then
    raise exception 'bad position';
  end if;
  if p_accuracy is null or not (p_accuracy >= 0 and p_accuracy <= 100) then
    return jsonb_build_object('status', 'poor_fix');
  end if;
  if p_at is null or p_at < now() - interval '10 minutes' or p_at > now() + interval '2 minutes' then
    return jsonb_build_object('status', 'stale');
  end if;

  -- Serialise one user's check-ins so a double tap can't record two.
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  here := extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326);

  select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'mountain', g.mountain) order by g.id)
    into spots
    from public.geofences g where extensions.st_contains(g.area, here);
  if spots is null then return jsonb_build_object('status', 'no_spot'); end if;

  -- Impossible speed: faster than 90 m/s from the previous spot, with 1.5 km slack.
  select c.created_at, g.area into last_at, last_area
    from public.check_ins c join public.geofences g on g.id = c.geofence_id
    where c.user_id = me order by c.created_at desc limit 1;
  if last_at is not null and
     greatest(extensions.st_distancesphere(extensions.st_centroid(last_area), here) - 1500, 0)
       / greatest(extract(epoch from now() - last_at), 1) > 90 then
    return jsonb_build_object('status', 'too_fast');
  end if;

  insert into public.check_ins (user_id, mountain, geofence_id)
  select me, g.mountain, g.id from public.geofences g
  where extensions.st_contains(g.area, here)
    and not exists (select 1 from public.check_ins c
                    where c.user_id = me and c.geofence_id = g.id
                      and c.created_at > now() - interval '30 minutes');

  with candidates(badge_id) as (
    select g.badge_id from public.geofences g
      where extensions.st_contains(g.area, here) and g.badge_id is not null
    union select 'first-chair'
    union select 'early-bird' where exists (
      select 1 from public.geofences g join public.mountains m on m.id = g.mountain
      where extensions.st_contains(g.area, here)
        and (now() at time zone m.timezone)::time between time '05:00' and time '09:00')
    union select 'east-coast-tour' where
      (select count(distinct c.mountain) from public.check_ins c where c.user_id = me) >= 2
    union select 'regular' where
      (select count(distinct (c.created_at at time zone m.timezone)::date)
         from public.check_ins c join public.mountains m on m.id = c.mountain
         where c.user_id = me) >= 5
  ), new_badges as (
    insert into public.user_badges (user_id, badge_id)
    select me, badge_id from candidates
    on conflict do nothing
    returning badge_id
  )
  select array_agg(badge_id) into earned from new_badges;

  return jsonb_build_object(
    'status', 'ok',
    'spots', spots,
    'badges', coalesce((select jsonb_agg(to_jsonb(b) order by b.id)
                        from public.badges b where b.id = any(earned)), '[]'::jsonb));
end $$;

-- The spots closest to the caller, as circles the phone can watch.
create function public.nearest_geofences(
  p_lat double precision, p_lng double precision, p_limit int default 15
) returns table (id text, name text, mountain text, lat double precision, lng double precision, radius_m double precision)
language sql stable security definer set search_path = '' as $$
  select g.id, g.name, g.mountain,
         extensions.st_y(c.pt), extensions.st_x(c.pt),
         -- Inside the polygon, so entering the circle means the check-in can pass.
         greatest(100, extensions.st_distance(c.pt::extensions.geography,
                         extensions.st_exteriorring(g.area)::extensions.geography))
  from public.geofences g
  cross join lateral (select extensions.st_centroid(g.area) as pt) c
  order by extensions.st_distancesphere(c.pt,
           extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326))
  limit least(greatest(p_limit, 0), 19);
$$;

create function public.find_rider(p_username text)
returns table (id uuid, username text, display_name text, rider_type text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.display_name, p.rider_type from public.profiles p
  where p.username = lower(trim(p_username)) and p.id <> (select auth.uid())
    and (select auth.uid()) is not null
    and not exists (select 1 from public.friendships f
                    where f.status = 'blocked'
                      and f.requester_id = (select auth.uid()) and f.addressee_id = p.id);
$$;

-- Friends and requests with names. Avatars are only shown once accepted, and a
-- blocked rider is not told.
create function public.my_friends()
returns table (other_id uuid, username text, display_name text, rider_type text,
               avatar jsonb, status text, incoming boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.display_name, p.rider_type,
         case when f.status = 'accepted' then p.avatar end,
         f.status, f.addressee_id = (select auth.uid())
  from public.friendships f
  join public.profiles p on p.id = case when f.requester_id = (select auth.uid())
                                        then f.addressee_id else f.requester_id end
  where (select auth.uid()) in (f.requester_id, f.addressee_id)
    and (f.status <> 'blocked' or f.addressee_id = (select auth.uid()))
  order by p.display_name;
$$;

create function public.block_rider(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null or p_id = me then raise exception 'not allowed'; end if;
  if exists (select 1 from public.friendships f   -- already blocked by them
             where f.status = 'blocked' and f.requester_id = me and f.addressee_id = p_id) then
    return;
  end if;
  delete from public.friendships f
   where (f.requester_id, f.addressee_id) in ((me, p_id), (p_id, me));
  insert into public.friendships (requester_id, addressee_id, status) values (p_id, me, 'blocked');
end $$;

create function public.register_push_token(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into public.push_tokens (token, user_id) values (p_token, auth.uid())
  on conflict (token) do update set user_id = excluded.user_id, updated_at = now();
end $$;

-- on delete cascade removes everything else.
create function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.is_friend(uuid, uuid), public.can_see_profile(uuid),
  public.check_in(double precision, double precision, double precision, timestamptz),
  public.nearest_geofences(double precision, double precision, int),
  public.find_rider(text), public.my_friends(), public.block_rider(uuid),
  public.register_push_token(text), public.delete_account()
  to authenticated;

---------------------------------------------------------------- realtime + cleanup

alter publication supabase_realtime add table public.live_locations;

select cron.schedule('delete-expired-live-locations', '*/5 * * * *',
  $$delete from public.live_locations where expires_at <= now()$$);
