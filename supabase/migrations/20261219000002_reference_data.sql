-- Starter mountains, badges and geofences (ADR-0003). Written by us, read-only to the app.
-- Polygons are drawn around buildings and lift ends from OpenStreetMap;
-- walk them on the mountain before launch and correct any in a new migration.

insert into public.mountains (id, name, place, lat, lng, timezone) values
  ('blue', 'Blue Mountain',  'Palmerton, PA', 40.8150, -75.5150, 'America/New_York'),
  ('loon', 'Loon Mountain',  'Lincoln, NH',   44.0460, -71.6360, 'America/New_York');

insert into public.badges (id, name, description, sprite) values
  ('first-chair',     'First Chair',       'Your first check-in.',                        'chair'),
  ('early-bird',      'Early Bird',        'Checked in between 5 and 9 in the morning.',  'sun'),
  ('regular',         'Regular',           'Checked in on five different days.',          'star'),
  ('east-coast-tour', 'East Coast Tour',   'Rode both Blue and Loon.',                    'pine'),
  ('blue-base',       'Blue Base',         'Arrived at the Valley Lodge.',                'lodge'),
  ('blue-summit',     'Blue Summit',       'Topped out on Blue Mountain.',                'peak'),
  ('blue-apres',      'Slopeside Après',   'Après at the Slopeside Pub, Blue Mountain.',  'mug'),
  ('loon-base',       'Loon Base',         'Arrived at the base of Loon.',                'lodge'),
  ('loon-summit',     'Loon Summit',       'Topped out on Loon Mountain.',                'peak'),
  ('loon-apres',      'Octagon Après',     'Après at the Octagon Lodge, Loon.',           'mug');

insert into public.geofences (id, mountain, name, kind, badge_id, area)
select id, mountain, name, kind, badge_id,
       extensions.st_makeenvelope(west, south, east, north, 4326)
from (values
  ('blue-base',   'blue', 'Valley Lodge & base',  'base',   'blue-base',   -75.5158, 40.8196, -75.5115, 40.8228),
  ('blue-summit', 'blue', 'Summit',               'summit', 'blue-summit', -75.5215, 40.8085, -75.5075, 40.8117),
  ('blue-apres',  'blue', 'Slopeside Pub',        'lodge',  'blue-apres',  -75.5215, 40.8100, -75.5190, 40.8119),
  ('loon-base',   'loon', 'Base area',            'base',   'loon-base',   -71.6362, 44.0545, -71.6268, 44.0574),
  ('loon-summit', 'loon', 'Summit',               'summit', 'loon-summit', -71.6300, 44.0345, -71.6190, 44.0385),
  ('loon-apres',  'loon', 'Octagon Lodge',        'lodge',  'loon-apres',  -71.6309, 44.0556, -71.6284, 44.0575)
) as g(id, mountain, name, kind, badge_id, west, south, east, north);
