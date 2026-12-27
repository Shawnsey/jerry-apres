// The five-year calendar: dates that say what they mean, and art for every badge.
//   node tools/seasons.test.mjs
import assert from 'node:assert/strict';

import { art } from './make-seasons.mjs';
import { LIFETIME, SEASONS, span } from './seasons.mjs';

const badges = SEASONS.flatMap((s) => s.badges);
const find = (id) => badges.find((b) => b.id === id);
const DAY = 86_400_000;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

SEASONS.slice(1).forEach((s, i) => assert.equal(Date.parse(span(s).starts_on) - Date.parse(span(SEASONS[i]).ends_on), DAY, `gap before ${s.id}`));
assert.equal(new Set([...badges, ...LIFETIME].map((b) => b.id)).size, badges.length + LIFETIME.length, 'ids are unique');

for (const s of SEASONS) {
  for (const b of s.badges) {
    const { from = span(s).starts_on, to = span(s).ends_on } = b;
    for (const d of [from, to]) assert.equal(iso(Date.parse(d)), d, `${b.id}: ${d} is a real date`);
    // Outside its season it could be earned while still hidden.
    assert(from <= to && from >= span(s).starts_on && to <= span(s).ends_on, `${b.id} is inside its season`);
    assert((Date.parse(to) - Date.parse(from)) / DAY + 1 >= (b.days ?? 1), `${b.id} has enough days`);
  }
}

// The nth weekday (0 is Sunday) of a month.
const nth = (year, month, weekday, n) => {
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  return iso(Date.UTC(year, month - 1, 1 + ((weekday - first + 7) % 7) + (n - 1) * 7));
};
for (const [id, year] of [['nr-turkey', 2027], ['wm-acorn', 2028], ['rr-player-one', 2029], ['lg-feast', 2030]]) assert.equal(find(id).from, nth(year, 11, 4, 4), `${id} starts on Thanksgiving`);
for (const [id, year] of [['ft-groomer', 2027], ['wm-moose', 2029], ['rr-high-score', 2030], ['lg-dragon', 2031]]) assert.equal(find(id).to, nth(year, 1, 1, 3), `${id} ends on the January holiday`);
for (const [id, year] of [['ft-hearts', 2027], ['wm-fox', 2029], ['rr-podium', 2030], ['lg-sword', 2031]]) assert.equal(find(id).to, nth(year, 2, 1, 3), `${id} ends on Presidents' Day`);
assert.equal(new Date(find('lg-black-cat').from).getUTCDay(), 5, 'the unlucky day is a Friday');

// Full moons, counted from one in January 2000; right to within a day.
const fullMoonIn = (from, to) => {
  const age = ((Date.parse(from) - Date.UTC(2000, 0, 21, 4, 40)) / DAY) % 29.530588;
  return 29.530588 - age <= (Date.parse(to) - Date.parse(from)) / DAY + 1;
};
for (const id of ['nr-wolf-moon', 'wm-blue-moon', 'nr-harvest']) assert(fullMoonIn(find(id).from, find(id).to), `${id} has a full moon`);
assert(fullMoonIn('2028-12-01', '2028-12-04'), 'December 2028 has two, so the second is a blue moon');

assert.equal(Object.keys(art).length, badges.length + LIFETIME.length);
for (const [id, { rows, palette, locked }] of Object.entries(art)) {
  assert.equal(rows.length, 64, id);
  for (const row of rows) {
    assert.equal(row.length, 64, id);
    for (const c of row) assert(c === '.' || (palette[c] && locked[c]), `${id} uses an unknown color ${c}`);
  }
}
assert.equal(new Set(Object.values(art).map((a) => a.rows.join())).size, Object.keys(art).length, 'no two badges look the same');
console.log(`seasons ok: ${SEASONS.length} seasons, ${badges.length + LIFETIME.length} badges`);
