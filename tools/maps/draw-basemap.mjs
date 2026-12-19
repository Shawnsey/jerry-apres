// Draws a rough top-down map of each resort from tools/data/resorts.json: the
// reference image for the pixel-art trail map (ADR-0003). Summit is at the top,
// so both launch resorts (which face north) are turned 180 degrees.
//   node tools/maps/draw-basemap.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { LANDMARKS } from './landmarks.mjs';

const W = 1536, H = 1024, MARGIN = 90;
const DIFFICULTY = { novice: [46, 158, 79], easy: [46, 158, 79], intermediate: [45, 125, 255], advanced: [30, 26, 43], expert: [209, 26, 42] };
const resorts = JSON.parse(readFileSync('tools/data/resorts.json', 'utf8'));
const points = (g) => (g.type === 'LineString' ? g.coordinates : g.coordinates.flat());

const controlPoints = {};
for (const [id, features] of Object.entries(resorts)) {
  const all = features.flatMap((f) => points(f.geometry));
  const k = Math.cos((all[0][1] * Math.PI) / 180);
  const flat = ([lng, lat]) => [-lng * k, lat]; // 180 degree turn: east is left, south is up
  const xs = all.map((c) => flat(c)[0]), ys = all.map((c) => flat(c)[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const scale = Math.min((W - 2 * MARGIN) / (Math.max(...xs) - minX), (H - 2 * MARGIN) / (Math.max(...ys) - minY));
  const offX = (W - (Math.max(...xs) - minX) * scale) / 2, offY = (H - (Math.max(...ys) - minY) * scale) / 2;
  const project = (c) => { const [x, y] = flat(c); return [offX + (x - minX) * scale, offY + (y - minY) * scale]; };

  const png = new PNG({ width: W, height: H });
  const set = (x, y, [r, g, b]) => {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    png.data.set([r, g, b, 255], (y * W + x) * 4);
  };
  const disc = (cx, cy, radius, color) => {
    for (let y = -radius; y <= radius; y++)
      for (let x = -radius; x <= radius; x++) if (x * x + y * y <= radius * radius) set(cx + x, cy + y, color);
  };
  const line = (a, b, radius, color, dash) => {
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
    for (let i = 0; i <= steps; i++) {
      if (dash && (i % (dash * 2)) >= dash) continue;
      disc(a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps, radius, color);
    }
  };
  const fill = (ring, color) => {
    const ys2 = ring.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys2)); y <= Math.max(...ys2); y++) {
      const cuts = [];
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length];
        if ((a[1] > y) !== (b[1] > y)) cuts.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      });
      cuts.sort((p, q) => p - q);
      for (let i = 0; i + 1 < cuts.length; i += 2) for (let x = cuts[i]; x <= cuts[i + 1]; x++) set(x, y, color);
    }
  };

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) set(x, y, [36, 92, 66]); // forest
  for (const f of features.filter((f) => f.kind === 'area')) fill(points(f.geometry).map(project), [74, 128, 96]);

  for (const f of features.filter((f) => f.kind === 'run')) {
    const p = points(f.geometry).map(project);
    if (f.geometry.type === 'Polygon') fill(p, [238, 244, 255]);
    else for (let i = 1; i < p.length; i++) line(p[i - 1], p[i], 11, [238, 244, 255]);
  }
  for (const f of features.filter((f) => f.kind === 'run' && f.geometry.type === 'LineString')) {
    const p = points(f.geometry).map(project);
    for (let i = 1; i < p.length; i++) line(p[i - 1], p[i], 3, DIFFICULTY[f.difficulty] ?? [120, 120, 130]);
  }
  for (const f of features.filter((f) => f.kind === 'lift')) {
    const p = points(f.geometry).map(project);
    for (let i = 1; i < p.length; i++) line(p[i - 1], p[i], 3, [255, 46, 147], 12);
    for (const end of [p[0], p[p.length - 1]]) disc(end[0], end[1], 8, [255, 46, 147]);
  }
  for (const [lng, lat] of LANDMARKS[id].lodges) {
    const [x, y] = project([lng, lat]);
    fill([[x - 18, y - 12], [x + 18, y - 12], [x + 18, y + 14], [x - 18, y + 14]], [139, 84, 52]);
    fill([[x - 24, y - 12], [x, y - 32], [x + 24, y - 12]], [255, 214, 10]);
  }

  writeFileSync(`tools/maps/${id}-base.png`, PNG.sync.write(png));
  controlPoints[id] = LANDMARKS[id].points.map(({ name, at }) => {
    const [x, y] = project(at);
    return { name, lat: at[1], lng: at[0], x: +(x / W).toFixed(4), y: +(y / H).toFixed(4) };
  });
}
writeFileSync('tools/maps/base-control-points.json', JSON.stringify(controlPoints, null, 1) + '\n');
console.log('wrote base maps and control points');
