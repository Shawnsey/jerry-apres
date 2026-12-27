-- Seasons, and badges that are earned by rule and can have dates. The content is
-- in tools/seasons.mjs. Everything opens by date, with no app build or new migration.

create table public.seasons (
  id        text primary key,
  name      text not null,
  tagline   text not null,
  starts_on date not null,
  ends_on   date not null check (ends_on > starts_on)
);
alter table public.seasons enable row level security;
revoke all on public.seasons from anon, authenticated;
grant all on public.seasons to service_role;
grant select on public.seasons to authenticated;
create policy read_all on public.seasons for select to authenticated using (true);

-- `days` set: earned by checking in on that many different days that match every
-- other column that is set. `days` null: earned at a geofence that names the badge.
alter table public.badges
  add column season    text references public.seasons,
  add column days      int check (days > 0),
  add column starts_on date,
  add column ends_on   date,
  add column kind      text check (kind in ('base','lodge','summit')),
  add column mountains text[],   -- only these, and each at least once
  add column from_time time,
  add column to_time   time,
  add check (starts_on <= ends_on),
  add check ((from_time is null) = (to_time is null) and from_time <= to_time);

update public.badges set days = 1 where id = 'first-chair';
update public.badges set days = 1, from_time = '05:00', to_time = '09:00' where id = 'early-bird';
update public.badges set days = 5 where id = 'regular';
-- Any two mountains used to do.
update public.badges set days = 1, mountains = '{blue,loon}' where id = 'east-coast-tour';

-- A season's badges stay a surprise until it starts.
drop policy read_all on public.badges;
create policy read_started on public.badges for select to authenticated using (
  season is null or exists (select 1 from public.seasons s where s.id = season and s.starts_on <= current_date));

-- Every rule badge this rider's check-ins add up to, in each mountain's own time.
create function public.earned_by_rule(p_user uuid) returns setof text
language sql stable set search_path = '' as $$
  select b.id from public.badges b
  join (select c.mountain, g.kind, c.created_at at time zone m.timezone as at
        from public.check_ins c
        join public.geofences g on g.id = c.geofence_id
        join public.mountains m on m.id = c.mountain
        where c.user_id = p_user) v
    on (b.starts_on is null or v.at::date >= b.starts_on)
   and (b.ends_on   is null or v.at::date <= b.ends_on)
   and (b.from_time is null or v.at::time between b.from_time and b.to_time)
   and (b.kind      is null or v.kind = b.kind)
   and (b.mountains is null or v.mountain = any(b.mountains))
  where b.days is not null
  group by b.id
  having count(distinct v.at::date) >= b.days
     and (b.mountains is null or count(distinct v.mountain) = cardinality(b.mountains));
$$;
-- Only for check_in: called directly it would tell strangers about a rider's visits.
revoke execute on function public.earned_by_rule(uuid) from public, anon, authenticated;

-- As before, except that rule badges now come from earned_by_rule.
create or replace function public.check_in(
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
    union select public.earned_by_rule(me)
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
