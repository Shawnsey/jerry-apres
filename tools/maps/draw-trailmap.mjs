// Draws a resort's pixel-art trail map straight from its real runs and lifts, in the
// look of Blue's and Loon's maps, which Higgsfield drew (ADR-0003). Needs no image service.
//   node tools/maps/draw-trailmap.mjs <folder> camelback elk ...
// Then `node tools/maps/snap.mjs <folder>`.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';

import { LANDMARKS } from './landmarks.mjs';
import { points, projection, resorts } from './project.mjs';

const brand = createRequire(import.meta.url)('../../brand/colors.js');
const W = 480, H = 320;
const SNOW = brand.offWhite, POWDER = '#dfe9f5', SHADE = '#b8d0e0', DEEP = '#86a9c0';
const NIGHT = '#14323a', DARK = '#1f4a45', PINE = '#2e6b55', LEAF = '#4a8c6a';
const DIFFICULTY = { novice: '#2e9e4f', easy: '#2e9e4f', intermediate: brand.blue, advanced: brand.ink, expert: '#d11a2a', freeride: '#d11a2a' };
const LODGE = [
  '.....KKKKK.....', '...KKYYYYYKK...', '..KYYYYYYYYYK..', '.KYYYYYYYYYYYK.', 'KYYYYYYYYYYYYYK', 'KKKKKKKKKKKKKKK',
  '.KBBBBBBBBBBBK.', '.KBYYBBDBBYYBK.', '.KBYYBDDDBYYBK.', '.KBBBBDDDBBBBK.', '.KKKKKKKKKKKKK.',
];
const LODGE_COLORS = { K: brand.ink, Y: brand.yellow, B: '#8b5434', D: '#5c3421' };
const TREES = [
  ['..l..', '.lp..', '.lpd.', 'lppd.', '.ppdd', 'lppdd', '..n..'],
  ['.l..', '.pd.', 'lpd.', '.pdd', 'lpdd', '.n..'],
  ['..s..', '.lp..', '.spd.', 'lppd.', 'lppdd', '..n..'],
];

const [dir, ...ids] = process.argv.slice(2);
if (!ids.length) throw new Error('usage: node tools/maps/draw-trailmap.mjs <folder> <mountain>...');
mkdirSync(dir, { recursive: true });

let salt = 0; // from the mountain's name, so each has its own woods
const hash = (x, y, seed) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed + salt, 1442695041);
  for (let i = 0; i < 2; i++) h = Math.imul(h ^ (h >>> 13), 1274126177) ^ (h >>> 16);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
};
/** Smooth noise, 0 to 1, in blobs `size` pixels across. */
const noise = (x, y, size, seed) => {
  const gx = Math.floor(x / size), gy = Math.floor(y / size), ease = (t) => t * t * (3 - 2 * t);
  const tx = ease(x / size - gx), ty = ease(y / size - gy);
  const row = (dy) => hash(gx, gy + dy, seed) * (1 - tx) + hash(gx + 1, gy + dy, seed) * tx;
  return row(0) * (1 - ty) + row(1) * ty;
};

for (const id of ids) {
  salt = [...id].reduce((n, c) => n * 31 + c.charCodeAt(0), 0) % 9973;
  const features = resorts[id];
  const at = projection(features);
  const line = (f) => points(f.geometry).map((c) => { const [x, y] = at(c); return [x * W, y * H]; });
  const canvas = Array.from({ length: H }, () => Array(W).fill(NIGHT));
  const put = (x, y, color) => { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < W && y < H) canvas[y][x] = color; };
  const walk = (path, visit) => {
    let done = 0; // so dashes and chairs keep their spacing around corners
    for (let i = 1; i < path.length; i++) {
      const [ax, ay] = path[i - 1], [bx, by] = path[i], length = Math.hypot(bx - ax, by - ay), steps = Math.ceil(length * 2) || 1;
      for (let s = 0; s <= steps; s++) visit(ax + ((bx - ax) * s) / steps, ay + ((by - ay) * s) / steps, done + (length * s) / steps);
      done += length;
    }
  };
  const inside = (ring) => (x, y) => ring.reduce((hit, [ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length];
    return (ay > y) !== (by > y) && x < ax + ((y - ay) / (by - ay)) * (bx - ax) ? !hit : hit;
  }, false);
  const mask = () => Array.from({ length: H }, () => new Uint8Array(W));
  const fill = (m, ring) => {
    const hit = inside(ring), ys = ring.map((p) => p[1]), xs = ring.map((p) => p[0]);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(H - 1, Math.max(...ys)); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(W - 1, Math.max(...xs)); x++) if (hit(x + 0.5, y + 0.5)) m[y][x] = 1;
    }
  };
  /** Marks everything within `r` of the marked pixels. */
  const grow = (m, r) => {
    const out = mask();
    m.forEach((row, y) => row.forEach((on, x) => {
      if (on) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + 1 && out[y + dy]?.[x + dx] === 0) out[y + dy][x + dx] = 1;
    }));
    return out;
  };

  const runs = features.filter((f) => f.kind === 'run'), lifts = features.filter((f) => f.kind === 'lift');
  const busy = runs.length > 150; // thinner snow, or a big resort is all white
  const trail = mask();
  for (const f of runs) {
    const path = line(f);
    if (f.geometry.type === 'LineString') walk(path, (x, y) => { if (x >= 0 && y >= 0 && x < W && y < H) trail[y | 0][x | 0] = 1; });
    else fill(trail, path);
  }
  const lodges = LANDMARKS[id].lodges.map((c) => { const [x, y] = at(c); return [Math.round(x * W), Math.round(y * H)]; });
  for (const [x, y] of lodges) for (let dy = -3; dy <= 5; dy++) for (let dx = -7; dx <= 7; dx++) if (trail[y + dy]?.[x + dx] === 0) trail[y + dy][x + dx] = 1;
  const snow = grow(trail, busy ? 2 : 3), edge = grow(trail, busy ? 3 : 5);
  const area = mask();
  for (const f of features.filter((g) => g.kind === 'area')) fill(area, line(f));
  const near = grow(area, 14);

  // Ground: clearings of open snow in the woods, more of them on the ski area.
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const open = noise(x, y * 1.8, 34, 1) * 0.65 + noise(x, y * 1.8, 11, 2) * 0.35 + (near[y][x] ? 0.05 : -0.06);
      canvas[y][x] = open > 0.7 ? POWDER : open > 0.65 ? SHADE : open > 0.63 ? ((x + y) % 2 ? DEEP : DARK) : near[y][x] ? DARK : NIGHT;
      if (edge[y][x]) canvas[y][x] = snow[y][x] ? SNOW : (x + y) % 2 || snow[y - 2]?.[x] ? SHADE : POWDER;
    }
  }

  // Woods, back to front. None stands on a run.
  for (let gy = 0; gy < H + 8; gy += 3) {
    for (let gx = 0; gx < W; gx += 4) {
      const x = gx + Math.floor(hash(gx, gy, 3) * 4), y = gy + Math.floor(hash(gx, gy, 4) * 3);
      const ground = canvas[Math.min(y, H - 1)][Math.min(x, W - 1)];
      if (hash(gx, gy, 5) > ([POWDER, SHADE].includes(ground) ? 0.3 : 0.94)) continue;
      const rows = TREES[Math.floor(hash(gx, gy, 6) * TREES.length)];
      const cells = rows.flatMap((row, ry) => [...row].map((c, rx) => [x + rx - 2, y + ry - rows.length + 1, c])).filter(([, , c]) => c !== '.');
      if (cells.some(([cx, cy]) => snow[cy]?.[cx])) continue;
      const lit = near[Math.min(y, H - 1)][Math.min(x, W - 1)] && noise(x, y, 40, 7) > 0.3;
      const colors = lit ? { l: LEAF, p: PINE, d: DARK, n: NIGHT, s: POWDER } : { l: PINE, p: DARK, d: NIGHT, n: NIGHT, s: hash(gx, gy, 8) > 0.8 ? DEEP : PINE };
      for (const [cx, cy, c] of cells) put(cx, cy, colors[c]);
    }
  }

  // Easy runs first, so the harder ones stay visible where they cross.
  const order = Object.keys(DIFFICULTY);
  for (const f of [...runs].sort((a, b) => order.indexOf(a.difficulty) - order.indexOf(b.difficulty))) {
    const color = DIFFICULTY[f.difficulty];
    if (!color || f.geometry.type !== 'LineString') continue;
    walk(line(f), (x, y) => { put(x, y, color); put(x + 1, y, color); if (!busy) put(x, y + 1, color); });
  }
  for (const f of lifts) {
    const path = line(f);
    walk(path, (x, y, d) => { if (d % 6 < 4) { put(x, y, brand.magenta); put(x + 1, y, brand.magenta); } });
    let next = 9;
    walk(path, (x, y, d) => { // chairs
      if (d < next) return;
      next += 17;
      for (const [dx, dy, c] of [[0, 1, brand.ink], [0, 2, brand.ink], [-1, 3, brand.magenta], [0, 3, brand.magenta], [1, 3, brand.magenta], [-1, 4, brand.ink], [0, 4, brand.ink], [1, 4, brand.ink]]) put(x + dx, y + dy, c);
    });
    for (const [x, y] of [path[0], path.at(-1)]) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) + Math.abs(dy) < 4) put(x + dx, y + dy, brand.magenta);
  }
  for (const [x, y] of lodges) LODGE.forEach((row, ry) => [...row].forEach((c, rx) => { if (c !== '.') put(x + rx - 7, y + ry - 6, LODGE_COLORS[c]); }));

  const png = new PNG({ width: W, height: H });
  canvas.forEach((row, y) => row.forEach((hex, x) => png.data.set([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(255), (y * W + x) * 4)));
  writeFileSync(join(dir, `${id}.png`), PNG.sync.write(png));
}
