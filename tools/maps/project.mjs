// Where a resort's real coordinates land on its map. Shared by the tools that draw
// the maps, so the control points fit them all.
import { readFileSync } from 'node:fs';

const W = 1536, H = 1024, MARGIN = 90;
export const resorts = JSON.parse(readFileSync(new URL('../data/resorts.json', import.meta.url), 'utf8'));
export const points = (g) => (g.type === 'LineString' ? g.coordinates : g.coordinates.flat());

/** Fits a resort in the frame with south at the top, since these resorts mostly face north. Returns [x, y], each 0 to 1. */
export function projection(features) {
  const all = features.flatMap((f) => points(f.geometry));
  const k = Math.cos((all[0][1] * Math.PI) / 180);
  const flat = ([lng, lat]) => [-lng * k, lat]; // 180 degree turn: east is left, south is up
  const xs = all.map((c) => flat(c)[0]), ys = all.map((c) => flat(c)[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const scale = Math.min((W - 2 * MARGIN) / (Math.max(...xs) - minX), (H - 2 * MARGIN) / (Math.max(...ys) - minY));
  const offX = (W - (Math.max(...xs) - minX) * scale) / 2, offY = (H - (Math.max(...ys) - minY) * scale) / 2;
  return (c) => { const [x, y] = flat(c); return [(offX + (x - minX) * scale) / W, (offY + (y - minY) * scale) / H]; };
}
