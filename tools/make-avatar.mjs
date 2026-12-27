// Draws the rider's standard outfit (shapes in rider.mjs) and writes them
// into avatar/avatar.js, between the <layers> markers.
//   node tools/make-avatar.mjs
import { readFileSync, writeFileSync } from 'node:fs';

import { STANDARD, blank, cut } from './rider.mjs';

const FILE = new URL('../avatar/avatar.js', import.meta.url);

const shadow = blank().ellipse(48, 118, 33, 4, 'shadow', { tone: 0 }).finish({ outline: false });

// Both poles in the free hand; the other one holds the skis.
const poleLayer = blank();
for (const x of [18, 23]) {
  poleLayer.poly([[x, 62], [x + 3, 62], [x + 3, 67], [x, 67]], 'frame', { round: 0.6 })
    .poly([[x, 78], [x + 3, 78], [x + 3, 116], [x, 116]], 'trim', { round: 0.9 })
    .ellipse(x + 1.5, 110, 3, 1.6, 'frame', { flat: 0.5 });
}
const poles = poleLayer.finish();

const layers = {
  shadow,
  board: STANDARD.board(blank()).finish(),
  skis: STANDARD.skis(blank()).finish(),
  poles,
  ...Object.fromEntries(['pants', 'boots', 'jacket', 'mittens', 'face', 'helmet', 'goggles'].map((slot) => [slot, cut(slot).rows()])),
};
const text = Object.entries(layers).map(([name, l]) =>
  `    ${name}: { x: ${l.x}, y: ${l.y}, rows: [\n${l.rows.map((r) => `      '${r}',`).join('\n')}\n    ] },`).join('\n');
const src = readFileSync(FILE, 'utf8');
writeFileSync(FILE, src.replace(/(\/\/ <layers>\r?\n)[\s\S]*?([ ]*\/\/ <\/layers>)/, `$1${text}\n$2`));
console.log('wrote', Object.entries(layers).map(([n, l]) => `${n} ${l.rows[0].length}x${l.rows.length}`).join(', '));
