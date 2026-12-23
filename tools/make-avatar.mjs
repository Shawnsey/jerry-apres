// Draws the avatar's high-detail pixel layers from simple shapes and writes them
// into avatar/avatar.js, between the <layers> markers.
//   node tools/make-avatar.mjs
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';

import { Layer } from './pixel-layer.mjs';

const require = createRequire(import.meta.url);
const FILE = new URL('../avatar/avatar.js', import.meta.url);
const { W, H, KEYS } = require('../avatar/avatar.js');

const layer = () => new Layer({ W, H, KEYS });

const shadow = layer().ellipse(48, 118, 33, 4, 'shadow', { tone: 0 }).finish({ outline: false });

const board = layer()
  .ellipse(83, 20, 9, 8, 'board', { part: 'board' })
  .ellipse(83, 110, 9, 8, 'board', { part: 'board' })
  .poly([[74, 20], [92, 20], [92, 110], [74, 110]], 'board', { part: 'board' })
  .band(13, 16, 'board', 'trim')
  .band(40, 43, 'board', 'art').band(46, 47, 'board', 'art')
  .band(84, 85, 'board', 'art').band(88, 91, 'board', 'art')
  .poly([[75, 28], [91, 28], [91, 34], [75, 34]], 'frame', { round: 0.7 })
  .poly([[75, 94], [91, 94], [91, 100], [75, 100]], 'frame', { round: 0.7 })
  .line([[77, 31], [89, 31]], { delta: -2 }).line([[77, 97], [89, 97]], { delta: -2 })
  .line([[77, 18], [77, 60]], { delta: -1 }).line([[90, 24], [90, 108]], { delta: 1 })
  .finish();

const skis = layer();
for (const x of [77, 87]) {
  skis.ellipse(x, 18, 4, 6, 'board', { part: `ski${x}` })
    .poly([[x - 4, 18], [x + 4, 18], [x + 4, 115], [x - 4, 115]], 'board', { part: `ski${x}` })
    .poly([[x - 4, 64], [x + 4, 64], [x + 4, 72], [x - 4, 72]], 'frame', { round: 0.6 })
    .line([[x - 2, 66], [x + 2, 66]], { delta: -2 });
}
skis.band(13, 15, 'board', 'trim').band(36, 39, 'board', 'art').band(96, 97, 'board', 'art');
const skisLayer = skis.finish();

// Both poles in the free hand; the other one holds the skis.
const poleLayer = layer();
for (const x of [18, 23]) {
  poleLayer.poly([[x, 62], [x + 3, 62], [x + 3, 67], [x, 67]], 'frame', { round: 0.6 })
    .poly([[x, 78], [x + 3, 78], [x + 3, 116], [x, 116]], 'trim', { round: 0.9 })
    .ellipse(x + 1.5, 110, 3, 1.6, 'frame', { flat: 0.5 });
}
const poles = poleLayer.finish();

const body = layer()
  // Pants: waist, then two legs with a gap, cuffs over the boots.
  .poly([[30, 70], [66, 70], [66, 86], [30, 86]], 'pants', { part: 'pants' })
  .poly([[30, 84], [47, 84], [46, 104], [31, 104]], 'pants', { part: 'pants' })
  .poly([[49, 84], [66, 84], [65, 104], [50, 104]], 'pants', { part: 'legR' })
  .poly([[29, 98], [47, 98], [47, 106], [29, 106]], 'pants', { part: 'cuffL' })
  .poly([[49, 98], [67, 98], [67, 106], [49, 106]], 'pants', { part: 'cuffR' })
  .line([[33, 91], [37, 93], [40, 92]]).line([[41, 94], [44, 92]])
  .line([[53, 92], [57, 94], [60, 93]]).line([[61, 95], [63, 93]])
  .line([[34, 87], [34, 96]], { delta: -1 }).line([[52, 87], [52, 96]], { delta: -1 })
  // Boots, with a strap and laces.
  .poly([[29, 105], [46, 105], [47, 112], [46, 117], [27, 117], [27, 111]], 'boots')
  .poly([[50, 105], [67, 105], [69, 111], [69, 117], [50, 117], [49, 112]], 'boots')
  .line([[28, 115], [46, 115]], { to: 'frame', tone: 2 }).line([[50, 115], [68, 115]], { to: 'frame', tone: 2 })
  .line([[29, 109], [46, 109]], { delta: 2 }).line([[50, 109], [67, 109]], { delta: 2 })
  .line([[35, 106], [40, 106]], { to: 'trim', tone: 1 }).line([[56, 106], [61, 106]], { to: 'trim', tone: 1 })
  // Jacket: torso, hem, collar; zip, chest stripe, pockets.
  .poly([[26, 36], [70, 36], [71, 48], [69, 76], [27, 76], [25, 48]], 'jacket', { part: 'torso' })
  .poly([[26, 74], [70, 74], [70, 81], [26, 81]], 'jacket', { part: 'hem', ny: 0.25 })
  .line([[34, 64], [38, 73]]).line([[62, 64], [58, 73]])
  .line([[32, 44], [40, 44]], { delta: 1 }).line([[32, 45], [40, 45]], { delta: -1 })
  .band(52, 56, 'jacket', 'stripe')
  // Arms over the torso, with folds and the stripe carried across.
  .poly([[23, 39], [32, 39], [32, 50], [30, 68], [19, 69], [20, 50]], 'jacket', { part: 'armL', round: 0.95 })
  .poly([[64, 39], [73, 40], [78, 52], [81, 63], [72, 66], [66, 51]], 'jacket', { part: 'armR', round: 0.95 })
  .band(52, 56, 'jacket', 'stripe')
  .line([[21, 59], [27, 57], [30, 58]]).line([[20, 64], [26, 62]])
  .line([[70, 57], [75, 55]]).line([[73, 61], [78, 58]])
  .line([[20, 66], [30, 65]], { delta: 2 }).line([[72, 63], [80, 61]], { delta: 2 })
  .line([[48, 38], [48, 80]], { to: 'trim', tone: 3 }).line([[47, 42], [47, 45]], { to: 'trim', tone: 1 })
  .poly([[33, 32], [63, 32], [65, 40], [57, 43], [48, 40], [39, 43], [31, 40]], 'jacket', { part: 'collar', round: 0.85 })
  .line([[36, 34], [60, 34]], { delta: -1 })
  // Mittens: left hangs, right grips the board.
  .ellipse(25, 73, 6.5, 6.5, 'mittens', { part: 'mittL' })
  .ellipse(30.5, 70.5, 2.5, 3.5, 'mittens', { part: 'thumbL' })
  .line([[20, 70], [30, 69]], { delta: 1 })
  .ellipse(77, 67, 6.5, 6.5, 'mittens', { part: 'mittR' })
  .line([[73, 69], [81, 69]], { delta: 1 }).line([[73, 72], [80, 72]], { delta: 1 })
  .finish();

const head = layer()
  .ellipse(48, 17, 17.5, 16, 'helmet', { part: 'helmet' })
  .line([[42, 5], [42, 9]], { delta: 2 }).line([[48, 3], [48, 8]], { delta: 2 }).line([[54, 5], [54, 9]], { delta: 2 })
  .line([[36, 10], [40, 6]], { delta: -2 })
  .ellipse(48, 30.5, 12.5, 9.5, 'skin', { part: 'face' })
  .ellipse(33, 26, 4, 7, 'helmet', { part: 'earL' })
  .ellipse(63, 26, 4, 7, 'helmet', { part: 'earR' })
  .poly([[29, 17], [67, 17], [67, 23], [29, 23]], 'frame', { part: 'strap', round: 0.5 })
  .poly([[33, 14], [63, 14], [66, 17], [66, 25], [59, 28], [53, 27], [48, 25], [43, 27], [37, 28], [30, 25], [30, 17]],
    'frame', { part: 'goggles', round: 0.7 })
  .poly([[35, 16], [61, 16], [64, 18], [64, 24], [58, 26], [53, 25], [48, 23], [43, 25], [38, 26], [32, 24], [32, 18]],
    'goggles', { part: 'lens', round: 0.8 })
  .line([[36, 23], [41, 17]], { delta: -2 }).line([[38, 24], [43, 18]], { delta: -2 }).line([[53, 23], [57, 18]], { delta: -1 })
  .line([[36, 17], [60, 17]], { delta: 1 })
  .line([[49, 29], [49, 31]], { delta: 1 }).line([[46, 32], [49, 32]], { delta: 1 })
  .line([[45, 35], [51, 35]], { delta: 2 })
  .line([[40, 36], [42, 38]], { delta: 1 }).line([[56, 36], [54, 38]], { delta: 1 }).line([[46, 38], [50, 38]], { delta: 1 })
  .finish();

const layers = { shadow, board, skis: skisLayer, poles, body, head };
const text = Object.entries(layers).map(([name, l]) =>
  `    ${name}: { x: ${l.x}, y: ${l.y}, rows: [\n${l.rows.map((r) => `      '${r}',`).join('\n')}\n    ] },`).join('\n');
const src = readFileSync(FILE, 'utf8');
writeFileSync(FILE, src.replace(/(\/\/ <layers>\r?\n)[\s\S]*?([ ]*\/\/ <\/layers>)/, `$1${text}\n$2`));
console.log('wrote', Object.entries(layers).map(([n, l]) => `${n} ${l.rows[0].length}x${l.rows.length}`).join(', '));
