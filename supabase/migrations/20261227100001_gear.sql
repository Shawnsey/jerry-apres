-- Gear for the avatar: a pack for every badge earned, a wardrobe, and trades
-- between friends. Riders never write what they own: packs are granted by a
-- trigger, opened by open_pack, and gear changes hands only in accept_trade.

---------------------------------------------------------------- catalog

create table public.packs (
  id          text primary key,
  name        text not null,
  description text not null,
  -- The day this becomes the pack that badges give, until a later one starts.
  -- Null: only given by badges that name it in badges.pack_id.
  starts_on   date,
  art         jsonb not null           -- { rows, palette }, 64x64 like a badge
);

create table public.gear (
  id      text primary key check (id ~ '^[a-z0-9-]{1,40}$'),
  name    text not null,
  slot    text not null check (slot in
            ('helmet','goggles','jacket','pants','mittens','boots','board','back','neck')),
  rarity  text not null check (rarity in ('common','rare','epic')),
  pack_id text not null references public.packs,
  art     jsonb not null               -- { x, y, rows, palette?, ski? }, see tools/make-gear.mjs
);
create index gear_pack on public.gear (pack_id);

alter table public.badges add column pack_id text references public.packs;

---------------------------------------------------------------- what riders own

create table public.user_packs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles on delete cascade,
  badge_id   text not null references public.badges,
  pack_id    text not null references public.packs,
  created_at timestamptz not null default now(),
  opened_at  timestamptz,
  unique (user_id, badge_id)
);

create table public.user_gear (
  user_id uuid references public.profiles on delete cascade,
  gear_id text references public.gear,
  count   int not null default 1 check (count > 0),
  primary key (user_id, gear_id)
);

-- Open offers only: taking one back, turning it down or accepting it deletes the row.
create table public.trades (
  id         uuid primary key default gen_random_uuid(),
  from_id    uuid not null references public.profiles on delete cascade,
  to_id      uuid not null references public.profiles on delete cascade,
  give_gear  text not null references public.gear,
  want_gear  text references public.gear,   -- null: a gift
  created_at timestamptz not null default now(),
  unique (from_id, to_id),                  -- one offer at a time per friend
  check (from_id <> to_id),
  check (give_gear <> want_gear)
);
create index trades_to on public.trades (to_id);

-- Server-only: trades a rider finished on `day`. Not counted from trades, or a
-- throwaway account could reset its friend's limit by deleting itself.
create table public.trade_counts (
  user_id uuid primary key references public.profiles on delete cascade,
  day     date not null default current_date,
  count   int not null default 1
);

---------------------------------------------------------------- triggers

create function public.pack_for_badge(p_badge text) returns text
language sql stable set search_path = '' as $$
  select coalesce(
    (select b.pack_id from public.badges b where b.id = p_badge),
    (select p.id from public.packs p where p.starts_on <= current_date order by p.starts_on desc, p.id limit 1));
$$;

-- However a badge is earned, it comes with a pack.
create function public.grant_pack() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.user_packs (user_id, badge_id, pack_id)
  select new.user_id, new.badge_id, p from public.pack_for_badge(new.badge_id) p where p is not null
  on conflict do nothing;
  return new;
end $$;
create trigger grant_pack after insert on public.user_badges
  for each row execute function public.grant_pack();

-- profiles.avatar.gear is what the rider wears, { slot: gear id }. The rider
-- writes it, so keep only gear they own, in the slot it belongs to.
create function public.keep_owned_gear() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(new.avatar) = 'object' and new.avatar ? 'gear' then
    new.avatar := new.avatar || jsonb_build_object('gear', coalesce(
      (select jsonb_object_agg(g.slot, g.id)
         from public.user_gear u join public.gear g on g.id = u.gear_id
        where u.user_id = new.id and new.avatar -> 'gear' ->> g.slot = g.id), '{}'));
  end if;
  return new;
end $$;
create trigger keep_owned_gear before insert or update of avatar on public.profiles
  for each row execute function public.keep_owned_gear();

-- Open offers end with the friendship, whether by unfriending or a block.
create function public.drop_trades() returns trigger
language plpgsql security definer set search_path = '' as $$
declare f public.friendships := case tg_op when 'DELETE' then old else new end;
begin
  if tg_op = 'DELETE' or f.status <> 'accepted' then
    delete from public.trades t
     where (t.from_id, t.to_id) in ((f.requester_id, f.addressee_id), (f.addressee_id, f.requester_id));
  end if;
  return null;
end $$;
create trigger drop_trades after insert or update or delete on public.friendships
  for each row execute function public.drop_trades();

---------------------------------------------------------------- grants + RLS

do $$
declare t text;
begin
  foreach t in array array['packs','gear','user_packs','user_gear','trades','trade_counts'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

-- Packs that haven't started stay a surprise.
grant select on public.packs, public.gear to authenticated;
create policy read_started on public.packs for select to authenticated
  using (starts_on is null or starts_on <= current_date);
create policy read_started on public.gear for select to authenticated
  using (exists (select 1 from public.packs p where p.id = pack_id));

grant select on public.user_packs to authenticated;
create policy read_self on public.user_packs for select to authenticated
  using (user_id = (select auth.uid()));

-- Friends see your gear, to ask for a trade.
grant select on public.user_gear to authenticated;
create policy read_friends on public.user_gear for select to authenticated
  using (user_id = (select auth.uid()) or public.is_friend((select auth.uid()), user_id));

grant select, delete on public.trades to authenticated;
grant insert (from_id, to_id, give_gear, want_gear) on public.trades to authenticated;
create policy read_own on public.trades for select to authenticated
  using ((select auth.uid()) in (from_id, to_id));
-- The subqueries see user_gear through its own policy: yours and your friends'.
create policy offer on public.trades for insert to authenticated
  with check (from_id = (select auth.uid()) and public.is_friend(from_id, to_id)
    and exists (select 1 from public.user_gear u where u.user_id = from_id and u.gear_id = give_gear)
    and (want_gear is null
         or exists (select 1 from public.user_gear u where u.user_id = to_id and u.gear_id = want_gear)));
create policy cancel_or_decline on public.trades for delete to authenticated
  using ((select auth.uid()) in (from_id, to_id));

---------------------------------------------------------------- RPCs

-- Three different pieces from the pack, the rarer the less likely.
create function public.open_pack(p_id uuid) returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  pack text;
  drawn text[];
begin
  if me is null then raise exception 'not signed in'; end if;
  update public.user_packs set opened_at = now()
   where id = p_id and user_id = me and opened_at is null
   returning pack_id into pack;
  if pack is null then raise exception 'That pack is already open.'; end if;

  select array_agg(g.id) into drawn from (
    select id from public.gear where pack_id = pack
    -- Weighted draw without repeats: common 6, rare 3, epic 1.
    order by -ln(1 - random()) / case rarity when 'common' then 6 when 'rare' then 3 else 1 end
    limit 3) g;
  if drawn is null then raise exception 'That pack is empty.'; end if;

  insert into public.user_gear (user_id, gear_id) select me, unnest(drawn)
  on conflict (user_id, gear_id) do update set count = public.user_gear.count + 1;
  return drawn;
end $$;

create function public.move_gear(p_gear text, p_from uuid, p_to uuid) returns void
language plpgsql set search_path = '' as $$
begin
  update public.user_gear set count = count - 1 where user_id = p_from and gear_id = p_gear and count > 1;
  if not found then
    delete from public.user_gear where user_id = p_from and gear_id = p_gear;
    if not found then raise exception 'One of you no longer has that gear.'; end if;
  end if;
  insert into public.user_gear (user_id, gear_id) values (p_to, p_gear)
  on conflict (user_id, gear_id) do update set count = public.user_gear.count + 1;
end $$;

-- By id, so a changed offer can't be accepted by mistake: a new offer is a new row.
create function public.accept_trade(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  t public.trades;
  rider uuid;
  today int;
begin
  select * into t from public.trades where id = p_id and to_id = me;
  if t.id is null then raise exception 'That offer is gone.'; end if;
  -- One trade at a time per rider, always locked in the same order.
  perform pg_advisory_xact_lock(hashtextextended('gear' || least(t.from_id, t.to_id)::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('gear' || greatest(t.from_id, t.to_id)::text, 0));
  delete from public.trades where id = p_id;
  if not found then raise exception 'That offer is gone.'; end if;
  if not public.is_friend(t.from_id, t.to_id) then raise exception 'You are not friends.'; end if;

  -- Ten trades a day each, so gear can't be drained out of throwaway accounts in one
  -- go. Below that, gifts between friends are allowed on purpose: gear isn't worth money.
  foreach rider in array array[me, t.from_id] loop
    insert into public.trade_counts as c (user_id) values (rider)
    on conflict (user_id) do update
      set count = case when c.day = current_date then c.count + 1 else 1 end, day = current_date
    returning c.count into today;
    if today > 10 then
      raise exception '%', case when rider = me then 'That is enough trading for today. Try again tomorrow.'
        else 'They have traded enough for today. Try again tomorrow.' end;
    end if;
  end loop;

  perform public.move_gear(t.give_gear, t.from_id, t.to_id);
  if t.want_gear is not null then perform public.move_gear(t.want_gear, t.to_id, t.from_id); end if;
  -- Runs keep_owned_gear, which takes off gear its owner no longer has.
  update public.profiles p set avatar = p.avatar
   where p.id in (t.from_id, t.to_id)
     and exists (select 1 from jsonb_each_text(p.avatar -> 'gear') w where w.value in (t.give_gear, t.want_gear));
end $$;

-- Supabase grants execute on new functions to the API roles by default.
revoke execute on function public.pack_for_badge(text), public.grant_pack(), public.keep_owned_gear(),
  public.drop_trades(), public.open_pack(uuid), public.move_gear(text, uuid, uuid), public.accept_trade(uuid)
  from public, anon, authenticated;
grant execute on function public.open_pack(uuid), public.accept_trade(uuid) to authenticated;
