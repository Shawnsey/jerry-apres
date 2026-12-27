// Checks the mountains in tools/mountains.mjs against their real lifts: node tools/mountains.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { art } from './mountain-badges.mjs';
import { MOUNTAINS } from './mountains.mjs';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const resorts = read('./data/resorts.json'), maps = read('../demo/maps.json'), demo = read('../demo/mountains.json');
const meters = ([aLng, aLat], [bLng, bLat]) => Math.hypot((aLat - bLat) * 111_195, (aLng - bLng) * 111_195 * Math.cos((aLat * Math.PI) / 180));

for (const m of MOUNTAINS) {
  const ends = resorts[m.id].filter((f) => f.kind === 'lift').flatMap((f) => [f.geometry.coordinates[0], f.geometry.coordinates.at(-1)]);
  assert.equal(new Set(m.spots.map((s) => s.id)).size, m.spots.length, `${m.id}: spot ids differ`);
  for (const s of m.spots) {
    // The phone wakes on the circle inside the square, so a lift has to end in it.
    if (s.kind !== 'lodge') assert(ends.some((e) => meters(e, s.at) < s.r - 30), `${m.id} ${s.name}: a lift ends inside the circle`);
    assert(s.r >= 100, `${m.id} ${s.name}: the phone watches at least 100 m`);
    assert(meters(s.at, m.at) < (m.radius ?? 3000), `${m.id} ${s.name}: counts as at the mountain`);
    if (s.badge) assert(m.badges[s.badge], `${m.id} ${s.name}: badge exists`);
  }
  // Halfway down must not count as the top.
  for (const top of m.spots.filter((s) => s.kind === 'summit')) for (const base of m.spots.filter((s) => s.kind === 'base')) {
    const [dLng, dLat] = [Math.abs(top.at[0] - base.at[0]) * Math.cos((top.at[1] * Math.PI) / 180), Math.abs(top.at[1] - base.at[1])].map((d) => d * 111_195);
    assert(Math.max(dLng, dLat) > top.r + base.r, `${m.id}: ${top.name} and ${base.name} don't overlap`);
  }
  for (const kind of Object.keys(m.badges)) {
    assert(m.spots.some((s) => s.badge === kind), `${m.id}: ${kind} can be earned`);
    const rows = art[`${m.id}-${kind}`];
    assert(rows.length === 64 && rows.every((r) => r.length === 64), `${m.id}-${kind} is 64x64`);
  }
  assert(maps.some((t) => t.id === m.id), `${m.id} has a trail map`);
  assert(demo.mountains.some((d) => d.id === m.id), `${m.id} is in the demo: run tools/make-mountains.mjs`);
}
console.log(`${MOUNTAINS.length} mountains ok`);
