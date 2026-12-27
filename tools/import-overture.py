"""Adds resorts to tools/data/resorts.json from Overture Maps, which republishes
OpenStreetMap's lifts and runs. Data (c) OpenStreetMap contributors, ODbL.

  pip install pyarrow shapely
  python tools/import-overture.py [release, such as 2026-12-16.0]

For machines that can't reach the OpenSkiMap dumps (tools/import-openskimap.mjs).
Overture keeps only its last two releases, so pass a current one.
Then run `node tools/make-mountains.mjs`, which writes the migration.
"""
import json
import os
import sys

import pyarrow.compute as pc
import pyarrow.dataset as ds
import pyarrow.fs as fs
import shapely

RELEASE = sys.argv[1] if len(sys.argv) > 1 else '2026-12-16.0'
# west, south, east, north, and the ski area's name (Hunter's has none).
RESORTS = {
    'camelback': (-75.40, 41.02, -75.31, 41.08, 'Camelback Mountain Resort'),
    'elk': (-75.60, 41.69, -75.52, 41.75, 'Elk Mountain Ski Resort'),
    'creek': (-74.55, 41.15, -74.46, 41.22, 'Mountain Creek'),
    'attitash': (-71.29, 44.05, -71.18, 44.11, 'Attitash Mountain Resort'),
    'killington': (-72.88, 43.56, -72.70, 43.70, 'Killington Resort'),
    'hunter': (-74.27, 42.16, -74.18, 42.23, None),
}
LIFTS = {'chair_lift', 'gondola', 'cable_car', 'mixed_lift', 'drag_lift', 't-bar', 'j-bar', 'platter', 'rope_tow', 'magic_carpet'}

s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'),
                     tls_ca_file_path=os.environ.get('SSL_CERT_FILE', ''))


def read(kind):
    inside = None
    for w, s, e, n, _ in RESORTS.values():
        box = ((pc.field('bbox', 'xmin') < e) & (pc.field('bbox', 'xmax') > w)
               & (pc.field('bbox', 'ymin') < n) & (pc.field('bbox', 'ymax') > s))
        inside = box if inside is None else inside | box
    table = ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/theme=base/type={kind}/', filesystem=s3).to_table(
        filter=inside, columns=['geometry', 'names', 'class', 'source_tags'])
    return [{**row, 'geometry': shapely.from_wkb(row['geometry']), 'name': (row['names'] or {}).get('primary'),
             'tags': dict(row['source_tags'] or [])} for row in table.to_pylist()]


def rounded(coords):
    return [round(c, 6) for c in coords[:2]] if isinstance(coords[0], (int, float)) else [rounded(c) for c in coords]


def feature(kind, row):
    geometry = json.loads(shapely.to_geojson(row['geometry']))
    return {'kind': kind, 'name': row['name'], 'difficulty': row['tags'].get('piste:difficulty') if kind == 'run' else None,
            'geometry': {'type': geometry['type'], 'coordinates': rounded(geometry['coordinates'])}}


land, built = read('land_use'), read('infrastructure')
path = os.path.join(os.path.dirname(__file__), 'data', 'resorts.json')
with open(path, encoding='utf8') as f:
    resorts = json.load(f)
for mountain, (w, s, e, n, name) in RESORTS.items():
    box = shapely.box(w, s, e, n)
    areas = [r for r in land if r['class'] == 'winter_sports' and r['name'] == name and box.contains(r['geometry'].centroid)]
    assert len(areas) == 1, f'{len(areas)} ski areas found for {mountain}'
    near = areas[0]['geometry'].buffer(0.001)  # about 100 m: runs end in the car park
    here = lambda r: near.contains(r['geometry'].centroid)
    lifts = [r for r in built if r['class'] in LIFTS and here(r)]
    runs = [r for r in land if r['class'] in ('downhill', 'snow_park') and here(r)]
    resorts[mountain] = [feature('area', r) for r in areas] + [feature('lift', r) for r in lifts] + [feature('run', r) for r in runs]
    print(mountain, f'lifts {len(lifts)}, runs {len(runs)}')
with open(path, 'w', encoding='utf8') as f:
    json.dump(resorts, f, separators=(',', ':'), ensure_ascii=False)
