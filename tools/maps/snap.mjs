// Turns the generated art into the app's maps (ADR-0003): snap to the game
// palette, shrink to a 480x320 pixel grid, and write the pictures to supabase/maps
// (uploaded to the "maps" storage bucket) and the migration that points at them.
//   node tools/maps/snap.mjs <folder with a <mountain>.png from Higgsfield or draw-trailmap.mjs>
// Only the mountains in the folder change.
// The region map is drawn here from coordinates, so it needs no art.
// Once that migration is merged, point MIGRATION at a new file name so it applies again.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';

const brand = createRequire(import.meta.url)('../../brand/colors.js');
const MIGRATION = 'supabase/migrations/20261227300003_six_trail_maps.sql';
const W = 480, H = 320;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// Brand colors, then the shades a mountain needs. `keep` colors are thin lines
// (runs, lifts) that must survive shrinking even when they cover little of a pixel.
const PALETTE = [
  [brand.magenta, true], [brand.blue, true], [brand.ink, true], ['#2e9e4f', true], ['#d11a2a', true],
  [brand.yellow, true], ['#8b5434', false], ['#5c3421', false], [brand.offWhite, false],
  ['#dfe9f5', false], ['#b8d0e0', false], ['#86a9c0', false], ['#14323a', false],
  ['#1f4a45', false], ['#2e6b55', false], ['#4a8c6a', false], ['#c9d6f2', false],
].map(([hex, keep]) => ({ c: rgb(hex), keep }));

const nearest = (r, g, b) => {
  let best = 0, bestD = Infinity;
  PALETTE.forEach(({ c }, i) => {
    const d = 2 * (c[0] - r) ** 2 + 4 * (c[1] - g) ** 2 + 3 * (c[2] - b) ** 2;
    if (d < bestD) [best, bestD] = [i, d];
  });
  return best;
};

function shrink(src) {
  const out = new PNG({ width: W, height: H });
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const votes = new Array(PALETTE.length).fill(0);
      let total = 0;
      for (let sy = Math.floor((y * src.height) / H); sy < Math.floor(((y + 1) * src.height) / H); sy++) {
        for (let sx = Math.floor((x * src.width) / W); sx < Math.floor(((x + 1) * src.width) / W); sx++) {
          const i = (sy * src.width + sx) * 4;
          votes[nearest(src.data[i], src.data[i + 1], src.data[i + 2])]++;
          total++;
        }
      }
      const top = (ok) => votes.reduce((best, n, i) => (ok(i) && n > (votes[best] ?? 0) ? i : best), -1);
      const line = top((i) => PALETTE[i].keep);
      const pick = line >= 0 && votes[line] > total * 0.28 ? line : top(() => true);
      out.data.set([...PALETTE[pick].c, 255], (y * W + x) * 4);
    }
  }
  return out;
}

const dir = process.argv[2];
if (!dir) throw new Error('usage: node tools/maps/snap.mjs <folder with a <mountain>.png for each new map>');
mkdirSync('supabase/maps', { recursive: true });
// Named after its contents: phones keep a map until its path changes.
const save = (id, png) => {
  const bytes = PNG.sync.write(png);
  const path = `${id}-${createHash('sha256').update(bytes).digest('hex').slice(0, 8)}.png`;
  writeFileSync(`supabase/maps/${path}`, bytes);
  return path;
};

const base = JSON.parse(readFileSync('tools/maps/base-control-points.json', 'utf8'));
const maps = {};
for (const id of Object.keys(base).filter((id) => existsSync(join(dir, `${id}.png`)))) {
  const src = PNG.sync.read(readFileSync(join(dir, `${id}.png`)));
  // Higgsfield kept the base map's framing, so its control points carry over.
  // If a new render drifts, re-pick them with tools/maps/control-points.html.
  maps[id] = {
    path: save(id, shrink(src)), width: W, height: H,
    controlPoints: base[id].map(({ name, lat, lng, x, y }) => ({ name, lat, lng, x: Math.round(x * W), y: Math.round(y * H) })),
  };
}

// Region map: a plain lat/lng grid over the resorts and the cities between.
const WEST = -77, EAST = -69.5, SOUTH = 39.4, NORTH = 45.4;
const RW = 240, RH = 256;
const px = (lng) => ((lng - WEST) / (EAST - WEST)) * RW;
const py = (lat) => ((NORTH - lat) / (NORTH - SOUTH)) * RH;
const COAST = [ // rough Atlantic shoreline, south to north, then out to sea
  [-75.55, 39.4], [-74.9, 38.95], [-74.0, 40.0], [-73.98, 40.55], [-72.0, 41.0], [-73.6, 40.95],
  [-72.9, 41.28], [-71.4, 41.45], [-70.6, 41.7], [-70.0, 41.65], [-70.05, 42.05], [-70.6, 41.95],
  [-71.0, 42.35], [-70.7, 42.7], [-70.75, 43.1], [-70.2, 43.65], [-69.5, 43.9], [-69.5, 39.4],
];
const inside = (x, y, ring) => ring.reduce((hit, [ax, ay], i) => {
  const [bx, by] = ring[(i + 1) % ring.length];
  return (ay > y) !== (by > y) && x < ax + ((y - ay) / (by - ay)) * (bx - ax) ? !hit : hit;
}, false);
const region = new PNG({ width: RW, height: RH });
const put = (x, y, hex) => {
  if (x >= 0 && y >= 0 && x < RW && y < RH) region.data.set([...rgb(hex), 255], ((y | 0) * RW + (x | 0)) * 4);
};
for (let y = 0; y < RH; y++) {
  for (let x = 0; x < RW; x++) {
    const lng = WEST + (x / RW) * (EAST - WEST), lat = NORTH - (y / RH) * (NORTH - SOUTH);
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    const noise = ((h ^ (h >>> 16)) >>> 0) % 97;
    if (inside(lng, lat, COAST)) put(x, y, noise < 4 ? '#3f6fb8' : '#1e3f7a');
    else put(x, y, noise < 6 ? '#4a8c6a' : noise < 9 ? '#1f4a45' : '#2e6b55');
  }
}
const sprite = (cx, cy, rows, colors) => rows.forEach((row, ry) => [...row].forEach((ch, rx) => {
  if (colors[ch]) put(Math.round(cx) - (row.length >> 1) + rx, Math.round(cy) - (rows.length >> 1) + ry, colors[ch]);
}));
const PEAK = ['.....K.....', '....KWK....', '...KWWWK...', '..KWKWKWK..', '..KPPPPPK..', '.KPPPPPPPK.', 'KPPPPPPPPPK', 'KKKKKKKKKKK'];
const CITY = ['KKKKK', 'KYKYK', 'KKKKK', 'KYKYK', 'KKKKK'];
// North to south, so a peak never hides the top of one below it.
for (const { lng, lat } of Object.values(base).map((p) => p[1]).sort((a, b) => b.lat - a.lat)) {
  sprite(px(lng), py(lat), PEAK, { K: brand.ink, W: brand.offWhite, P: brand.purple });
}
for (const [lng, lat] of [[-75.16, 39.95], [-74.0, 40.71], [-71.06, 42.36]]) {
  sprite(px(lng), py(lat), CITY, { K: brand.ink, Y: brand.yellow });
}
maps.region = {
  path: save('region', region), width: RW, height: RH,
  controlPoints: [[WEST, NORTH], [EAST, NORTH], [WEST, SOUTH], [EAST, SOUTH]]
    .map(([lng, lat]) => ({ name: 'corner', lat, lng, x: Math.round(px(lng)), y: Math.round(py(lat)) })),
};

const q = (v) => `'${String(v).replaceAll("'", "''")}'`;
const rows = Object.entries(maps).map(([id, m]) =>
  `(${q(id)}, ${q(m.path)}, ${m.width}, ${m.height}, ${q(JSON.stringify(m.controlPoints))})`);
writeFileSync(MIGRATION, `-- Generated by tools/maps/snap.mjs. The pictures are in supabase/maps.
insert into public.trail_maps (id, path, width, height, control_points) values
${rows.join(',\n')}
on conflict (id) do update set path = excluded.path, width = excluded.width,
  height = excluded.height, control_points = excluded.control_points;
`);
// The browser demo has no database.
const DEMO = new URL('../../demo/maps.json', import.meta.url);
const changed = Object.entries(maps).map(([id, { controlPoints, ...m }]) => ({ id, ...m, control_points: controlPoints }));
const kept = JSON.parse(readFileSync(DEMO, 'utf8')).filter((m) => !maps[m.id]);
writeFileSync(DEMO, `${JSON.stringify([...kept, ...changed])}\n`);
console.log(`wrote supabase/maps and ${MIGRATION}`);
