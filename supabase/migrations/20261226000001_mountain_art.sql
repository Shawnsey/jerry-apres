-- Mountain art and details come from here instead of the app build, so a new
-- mountain needs no new build. Only adds; installed apps keep working.

-- { rows, palette, locked }: 64 strings of 64 palette keys, then the colors
-- earned and not yet earned. Apps built before this draw badges.sprite instead.
alter table public.badges add column art jsonb;

-- How far from the centre still counts as being there.
alter table public.mountains add column radius_m int not null default 3000 check (radius_m > 0);

create table public.trail_maps (
  id             text primary key,    -- a mountains.id, or 'region'
  path           text not null,       -- in the "maps" storage bucket; new art gets a new path
  width          int not null check (width > 0),
  height         int not null check (height > 0),
  control_points jsonb not null       -- [{ name, lat, lng, x, y }], x and y in art pixels
);
alter table public.trail_maps enable row level security;
revoke all on public.trail_maps from anon, authenticated;
grant all on public.trail_maps to service_role;
grant select on public.trail_maps to authenticated;
create policy read_all on public.trail_maps for select to authenticated using (true);
