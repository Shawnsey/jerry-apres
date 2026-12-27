// Draws the season badges and writes the migration that adds the seasons in
// tools/seasons.mjs, plus a copy for the browser demo.
//   node tools/make-seasons.mjs
// Once that migration is merged, point MIGRATION at a new file name so it applies again.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { badge, DAWN, DAY, DUSK, flat, hawk, layer, loonHead, peak, pine, ridge, snowfield, toArt } from './make-badges.mjs';
import { LIFETIME, SEASONS, span } from './seasons.mjs';

const MIGRATION = '../supabase/migrations/20261227200002_five_seasons.sql';

/* ------------------------------------------------------------------ skies */

const NIGHT = [['night', 4], ['night', 3], ['night', 2], ['purple', 3], ['purple', 2]];
const ICE = [['blue', 3], ['blue', 2], ['teal', 2], ['teal', 1], ['snow', 2]];
const SPRING = [['teal', 2], ['teal', 1], ['teal', 0], ['lime', 0]];
const FALL = [['blue', 2], ['blue', 1], ['yellow', 1], ['orange', 1], ['orange', 2]];
const FOREST = [['pine', 4], ['pine', 3], ['pine', 2], ['lime', 2]];
const NEON = [['night', 4], ['purple', 3], ['magenta', 3], ['magenta', 1], ['orange', 1]];
const STORM = [['dark', 4], ['dark', 3], ['night', 3], ['purple', 3], ['stone', 3]];
const ROSE = [['purple', 3], ['magenta', 3], ['magenta', 2], ['magenta', 1]];
const GOLD = [['orange', 3], ['orange', 2], ['yellow', 2], ['yellow', 1]];

/* ----------------------------------------------------------------- pieces */

const TAU = Math.PI * 2;
const ring = (cx, cy, r, n, from = -Math.PI / 2) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(from + (i * TAU) / n), cy + r * Math.sin(from + (i * TAU) / n)]);
const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const mirror = (pts, cx = 32) => pts.map(([x, y]) => [2 * cx - x, y]);
/** The same shape on both sides of the middle. */
const both = (l, pts, mat, opt = {}) => l.poly(pts, mat, { ...opt, part: `${opt.part}L` }).poly(mirror(pts), mat, { ...opt, part: `${opt.part}R` });
const bare = (l) => l.finish({ outline: false });
const dots = (mat, pts, tone = 0, r = 0.8) => bare(pts.reduce((l, [x, y]) => l.ellipse(x, y, r, r, mat, { tone }), layer()));
const stars = dots('snow', [[14, 15], [22, 10], [41, 11], [50, 18], [11, 26], [54, 29], [32, 9], [47, 25], [18, 21]]);
const snow = dots('snow', [[13, 18], [20, 12], [30, 10], [44, 13], [51, 22], [10, 31], [54, 35], [15, 42], [49, 44], [38, 9], [24, 19], [41, 20]]);
const moon = (x, y, r, mat = 'snow') => layer().ellipse(x, y, r, r, mat, { tone: 1 }).ellipse(x - r * 0.35, y - r * 0.2, r * 0.22, r * 0.22, mat, { tone: 2, part: 'crater' })
  .ellipse(x + r * 0.3, y + r * 0.35, r * 0.28, r * 0.28, mat, { tone: 2, part: 'crater' }).ellipse(x + r * 0.25, y - r * 0.45, r * 0.15, r * 0.15, mat, { tone: 2, part: 'crater' }).finish();
const ground = (y, mat = 'snow', tone = 1) => bare(layer().poly([[0, y + 2], [20, y], [44, y + 1], [64, y - 1], [64, 64], [0, 64]], mat, flat(tone))
  .poly([[0, y + 7], [26, y + 5], [64, y + 6], [64, 64], [0, 64]], mat, flat(tone + 1)));
const eye = (l, x, y, r = 1.8, mat = 'dark') => l.ellipse(x, y, r, r, mat, { part: `eye${x}`, tone: 4 }).line([[x - 1, y - 1], [x - 1, y - 1]], { to: 'snow', tone: 0 });
const eyes = (l, dx, y, r, mat) => eye(eye(l, 32 - dx, y, r, mat), 32 + dx, y, r, mat);
/** One pip per step up: 3, 10 and 20 days. */
const pips = (n, mat) => Array.from({ length: n }, (_, i) => i).reduce((l, i) => l.ellipse(32 + (i - (n - 1) / 2) * 8, 54, 3, 3, mat, { part: `pip${i}` }), layer()).finish();
/** Chunky digits, 5 wide and 7 high, drawn `s` pixels to the dot. */
const DIGITS = { 0: '11111100011000110001100011000111111', 3: '11111000010000101111000010000111111' };
const digits = (text, x, y, s, mat) => [...text].reduce((l, d, n) => [...DIGITS[d]].reduce((m, on, i) =>
  (on === '1' ? m.poly(box(x + (n * 6 + (i % 5)) * s, y + Math.floor(i / 5) * s, s, s), mat, { part: 'digits', tone: i < 10 ? 0 : i < 25 ? 1 : 3 }) : m), l), layer()).finish();

/* ---------------------------------------------------------------- mascots */

const goggles = () => layer()
  .poly([[6, 27], [58, 27], [58, 36], [6, 36]], 'magenta', { part: 'strap' })
  .poly([[13, 20], [51, 20], [55, 25], [55, 38], [49, 44], [38, 44], [32, 39], [26, 44], [15, 44], [9, 38], [9, 25]], 'snow', { part: 'frame' })
  .poly([[15, 23], [49, 23], [52, 27], [52, 36], [47, 41], [39, 41], [32, 35], [25, 41], [17, 41], [12, 36], [12, 27]], 'orange', { part: 'lens', tone: 2 })
  .poly([[15, 23], [49, 23], [52, 27], [52, 30], [12, 30], [12, 27]], 'yellow', { part: 'lens', tone: 1 })
  .poly([[20, 23], [26, 23], [17, 38], [13, 35]], 'snow', { part: 'lens', tone: 0 }).finish();

function owl(body = 'purple', belly = 'snow') {
  const l = layer()
    .poly([[18, 16], [24, 19], [40, 19], [46, 16], [47, 28], [48, 42], [42, 51], [22, 51], [16, 42], [17, 28]], body, { part: 'body' })
    .ellipse(32, 41, 10, 9, belly, { part: 'belly' });
  for (let y = 37; y < 49; y += 4) for (let x = 25 + (y % 8 ? 2 : 0); x < 40; x += 5) l.line([[x, y], [x + 1, y + 1], [x + 2, y]], { to: body, tone: 2 });
  both(l, [[17, 30], [21, 32], [22, 44], [18, 48], [14, 40]], body, { part: 'wing', tone: 3 });
  l.ellipse(25, 27, 7, 7, belly, { part: 'faceL' }).ellipse(39, 27, 7, 7, belly, { part: 'faceR' })
    .ellipse(25, 27, 4.6, 4.6, 'yellow', { part: 'irisL', tone: 1 }).ellipse(39, 27, 4.6, 4.6, 'yellow', { part: 'irisR', tone: 1 });
  return eyes(l, 7, 27, 2.4).poly([[29, 30], [35, 30], [32, 36]], 'orange', { part: 'beak' }).finish();
}

const yeti = () => {
  const l = layer()
    .poly([[14, 58], [12, 38], [16, 22], [24, 13], [40, 13], [48, 22], [52, 38], [50, 58]], 'snow', { part: 'fur' });
  both(l, [[19, 19], [12, 15], [13, 8], [18, 13], [23, 14]], 'stone', { part: 'horn' });
  for (const [x, y] of [[17, 40], [21, 46], [44, 45], [47, 38], [31, 49], [37, 52], [26, 53], [30, 16], [35, 17]]) l.line([[x, y], [x, y + 3]], { delta: 1 });
  l.poly([[22, 24], [42, 24], [45, 31], [41, 41], [23, 41], [19, 31]], 'blue', { part: 'face' })
    .poly([[19, 24], [30, 25], [30, 28], [20, 27]], 'snow', { part: 'browL' }).poly([[45, 24], [34, 25], [34, 28], [44, 27]], 'snow', { part: 'browR' });
  return eyes(l, 6, 31, 2.2).ellipse(32, 33.5, 2.5, 1.8, 'purple', { part: 'nose', tone: 3 })
    .poly([[25, 36], [39, 36], [37, 40], [27, 40]], 'dark', { part: 'mouth', tone: 4 })
    .poly([[27, 36], [30, 36], [28.5, 39]], 'snow', { part: 'toothL', tone: 0 }).poly([[34, 36], [37, 36], [35.5, 39]], 'snow', { part: 'toothR', tone: 0 }).finish();
};

function cassette(shell = 'dark', label = 'yellow') {
  const l = layer().poly([[10, 17], [54, 17], [56, 19], [56, 46], [8, 46], [8, 19]], shell, { part: 'shell', tone: 1 })
    .poly(box(12, 20, 40, 18), label, { part: 'label', tone: 1 })
    .poly(box(12, 24, 40, 2), 'magenta', { part: 'label', tone: 2 }).poly(box(12, 34, 40, 2), 'teal', { part: 'label', tone: 2 })
    .poly(box(19, 26, 26, 8), 'dark', { part: 'window', tone: 3 });
  for (const x of [24, 40]) l.ellipse(x, 30, 3.6, 3.6, 'snow', { part: `reel${x}`, tone: 1 }).ellipse(x, 30, 1.4, 1.4, 'dark', { part: `hub${x}`, tone: 4 });
  return l.poly([[18, 46], [21, 40], [43, 40], [46, 46]], shell, { part: 'foot', tone: 0 })
    .line([[25, 43], [25, 43]], { delta: 4 }).line([[39, 43], [39, 43]], { delta: 4 }).finish();
}

const crown = (mat) => {
  const l = layer().poly([[11, 20], [21, 31], [32, 14], [43, 31], [53, 20], [49, 46], [15, 46]], mat, { part: 'crown' })
    .poly([[14, 41], [50, 41], [49, 47], [15, 47]], mat, { part: 'band', ny: -0.4 });
  for (const [x, y] of [[11, 19], [32, 13], [53, 19]]) l.ellipse(x, y, 3, 3, 'magenta', { part: `tip${x}` });
  for (const [x, m] of [[21, 'teal'], [32, 'red'], [43, 'teal']]) l.poly(ring(x, 44, 2.6, 4), m, { part: `gem${x}` });
  return l.finish();
};

const milestones = {
  '2026-27': [[ICE, goggles], [DAY, goggles], [DAWN, goggles]],
  '2027-28': [[DUSK, () => owl('wood')], [NIGHT, () => owl('blue')], [NIGHT, () => owl('purple', 'yellow')]],
  '2028-29': [[FOREST, () => print()], [ICE, yeti], [DUSK, yeti]],
  '2029-30': [[NEON, cassette], [NEON, () => cassette('teal', 'snow')], [NIGHT, () => record()]],
  '2030-31': [[ICE, () => shieldArms()], [STORM, () => helm()], [ROSE, () => crown('yellow')]],
};

const print = () => {
  const l = layer().poly([[25, 24], [39, 24], [42, 32], [39, 48], [32, 51], [25, 48], [23, 33]], 'blue', { part: 'sole', tone: 3 });
  for (const [x, y, r] of [[22, 19, 4], [28, 15, 3.4], [34, 14, 3.2], [40, 16, 3], [44, 20, 2.6]]) l.ellipse(x, y, r, r * 1.15, 'blue', { part: `toe${x}`, tone: 3 });
  return l.finish();
};
const record = () => {
  const l = layer().ellipse(32, 31, 19, 19, 'yellow', { part: 'disc' });
  for (const r of [16, 13, 10]) l.line([...ring(32, 31, r, 40), [32, 31 - r]].map(([x, y]) => [Math.round(x), Math.round(y)]), { delta: 1 });
  return l.ellipse(32, 31, 6.5, 6.5, 'magenta', { part: 'label' }).ellipse(32, 31, 1.5, 1.5, 'dark', { part: 'hole', tone: 4 }).finish();
};
const shieldArms = () => layer().poly([[15, 13], [49, 13], [49, 31], [43, 42], [32, 50], [21, 42], [15, 31]], 'stone', { part: 'rim' })
  .poly([[18, 16], [32, 16], [32, 46], [23, 40], [18, 30]], 'blue', { part: 'l', tone: 2 }).poly([[32, 16], [46, 16], [46, 30], [41, 40], [32, 46]], 'snow', { part: 'r', tone: 1 })
  .poly([[32, 21], [42, 37], [22, 37]], 'yellow', { part: 'mount' }).poly([[32, 21], [36, 27], [32, 29], [28, 27]], 'snow', { part: 'cap', tone: 0 }).finish();
const helm = () => {
  const l = layer().poly([[32, 8], [45, 4], [50, 10], [42, 13], [33, 14]], 'red', { part: 'plume' })
    .poly([[17, 24], [23, 15], [32, 12], [41, 15], [47, 24], [47, 42], [40, 50], [24, 50], [17, 42]], 'stone', { part: 'helm' })
    .poly([[17, 25], [47, 25], [47, 30], [34, 31], [30, 31], [17, 30]], 'dark', { part: 'slit', tone: 4 })
    .poly(box(30, 13, 4, 37), 'yellow', { part: 'ridge' });
  for (const y of [36, 40, 44]) for (const x of [22, 26, 37, 41]) l.line([[x, y], [x + 1, y]], { delta: 2 });
  return l.finish();
};

/* ----------------------------------------------------------------- events */

/** Blue and Loon, each with a flag, and the trail between them. */
const tour = (sky, flagMat, extra = [], base = 'snow') => [sky, ...extra, peak(20, 26, 18, 52, 'blue'), peak(44, 26, 18, 52), ground(47, base),
  ...[[20, 26], [44, 26]].map(([x, y]) => layer().poly(box(x - 1, y - 11, 2, 13), 'wood', { part: 'pole' }).poly([[x + 1, y - 11], [x + 9, y - 8], [x + 1, y - 5]], flagMat, { part: 'flag' }).finish()),
  dots('red', [[18, 46], [22, 49], [27, 51], [32, 51.5], [37, 51], [42, 49], [46, 46]], 2, 1.2)];

const burst = (x, y, r, mat) => bare(ring(x, y, r, 10).reduce((l, [px, py], i) => l
  .poly([[x, y], [px + (py - y) * 0.09, py - (px - x) * 0.09], [px - (py - y) * 0.09, py + (px - x) * 0.09]], mat, flat(i % 2 ? 1 : 2)).ellipse(px, py, 1.2, 1.2, 'snow', { tone: 0 }), layer()).ellipse(x, y, 2, 2, 'snow', { tone: 0 }));

const heart = (cx, cy, s, mat) => layer().ellipse(cx - 7 * s, cy - 4 * s, 8 * s, 8 * s, mat, { part: 'heart' }).ellipse(cx + 7 * s, cy - 4 * s, 8 * s, 8 * s, mat, { part: 'heart' })
  .poly([[cx - 14.5 * s, cy - 1 * s], [cx + 14.5 * s, cy - 1 * s], [cx, cy + 16 * s]], mat, { part: 'heart' }).finish();

function shamrock() {
  const l = layer().poly([[31, 34], [34, 34], [37, 51], [33, 52]], 'pine', { part: 'stem' });
  for (const [x, y, dx, dy] of [[32, 18, 5, 0], [20, 32, 0, 5], [44, 32, 0, 5]]) {
    l.ellipse(x - dx, y - dy, 7, 7, 'lime', { part: `leaf${x}` }).ellipse(x + dx, y + dy, 7, 7, 'lime', { part: `leaf${x}` })
      .poly([[x - dx * 2, y - dy * 2], [x + dx * 2, y + dy * 2], [32, 35], [31, 32]], 'lime', { part: `leaf${x}`, tone: 2 }).line([[x, y], [32, 33]], { delta: 1 });
  }
  return l.finish();
}

function leaf(cx, cy, s, mat) {
  const half = [[0, -20], [4, -12], [9, -15], [8, -6], [18, -9], [15, -2], [20, 2], [9, 7], [10, 12], [2, 10]];
  const pts = [...half, ...half.slice(1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [cx + x * s, cy + y * s]);
  const l = layer().poly(box(cx - 1, cy + 8 * s, 2, 13 * s), 'wood', { part: 'stem' }).poly(pts, mat, { part: 'leaf', round: 0.7 });
  for (const [x, y] of [[0, -17], [13, -6], [-13, -6], [8, 8], [-8, 8]]) l.line([[cx, cy + 9 * s], [cx + x * s, cy + y * s]], { delta: 1 });
  return l.finish();
}

const flower = (x, y, mat, r = 4) => {
  const l = layer().poly(box(x - 0.5, y, 1.5, 58 - y), 'pine', { part: `stem${x}` });
  for (const [px, py] of ring(x, y, r, 5)) l.ellipse(px, py, r * 0.7, r * 0.7, mat, { part: `petal${x}` });
  return l.ellipse(x, y, r * 0.55, r * 0.55, 'yellow', { part: `eye${x}`, tone: 1 }).finish();
};

const groundhog = () => {
  const l = layer().ellipse(22, 22, 4, 4, 'wood', { part: 'earL' }).ellipse(42, 22, 4, 4, 'wood', { part: 'earR' })
    .poly([[21, 24], [27, 18], [37, 18], [43, 24], [46, 38], [47, 52], [17, 52], [18, 38]], 'wood', { part: 'body' })
    .ellipse(32, 45, 9, 9, 'wood', { part: 'belly', tone: 1 }).ellipse(32, 32, 7, 5, 'wood', { part: 'snout', tone: 0 })
    .ellipse(32, 29.5, 2.5, 1.8, 'dark', { part: 'nose', tone: 4 }).poly(box(30, 35, 4, 4), 'snow', { part: 'teeth', tone: 0 });
  return eyes(l, 7, 27, 2).ellipse(23, 43, 3, 4, 'wood', { part: 'pawL' }).ellipse(41, 43, 3, 4, 'wood', { part: 'pawR' }).finish();
};

const groomer = () => {
  const l = layer().poly([[26, 20], [44, 20], [48, 31], [48, 40], [26, 40]], 'red', { part: 'cab' })
    .poly([[29, 23], [42, 23], [45, 31], [29, 31]], 'teal', { part: 'glass', tone: 1 }).line([[36, 23], [36, 31]], { to: 'red', tone: 3 })
    .poly(box(16, 32, 12, 8), 'red', { part: 'bed' }).poly(box(33, 16, 8, 4), 'yellow', { part: 'light', tone: 1 })
    .poly([[14, 40], [47, 40], [50, 44], [47, 49], [14, 49], [11, 44]], 'dark', { part: 'track' })
    .poly([[49, 35], [54, 33], [56, 49], [50, 49]], 'yellow', { part: 'blade' });
  for (const x of [17, 25, 33, 41]) l.ellipse(x + 2, 44.5, 2.8, 2.8, 'stone', { part: `wheel${x}` });
  return l.finish();
};

const corduroy = () => {
  const l = layer().poly([[0, 47], [64, 47], [64, 64], [0, 64]], 'snow', flat(1));
  for (let x = 1; x < 64; x += 4) l.line([[x, 48], [x, 63]], { delta: 2 });
  return bare(l);
};

/** A rider crouched on a board, facing right. */
const skimmer = () => layer().poly([[13, 43], [51, 43], [55, 40], [53, 46], [13, 46], [9, 43]], 'yellow', { part: 'board' })
  .poly([[22, 32], [29, 33], [27, 43], [20, 43]], 'purple', { part: 'legL' }).poly([[31, 31], [40, 34], [43, 43], [36, 43], [31, 38]], 'purple', { part: 'legR' })
  .poly([[24, 18], [35, 18], [37, 34], [23, 34]], 'orange', { part: 'coat' })
  .poly([[25, 20], [14, 14], [12, 17], [23, 26]], 'orange', { part: 'armL' }).poly([[34, 20], [47, 18], [48, 21], [35, 26]], 'orange', { part: 'armR' })
  .ellipse(31, 12.5, 6, 6, 'teal', { part: 'helmet' }).poly(box(31, 11, 7, 4), 'magenta', { part: 'lens' }).finish();
const splash = () => layer().poly([[6, 48], [10, 34], [14, 42], [19, 37], [21, 46], [43, 46], [47, 38], [50, 43], [56, 35], [58, 48]], 'teal', { part: 'splash', tone: 0 }).finish();

const turkey = () => {
  const l = layer();
  ['red', 'orange', 'yellow', 'orange', 'red', 'orange', 'yellow', 'orange', 'red'].forEach((m, i) => {
    const a = Math.PI + (i * Math.PI) / 8, x = 32 + 18 * Math.cos(a), y = 35 + 20 * Math.sin(a);
    l.poly([[32 - 4 * Math.sin(a), 35 + 4 * Math.cos(a)], [x - 4 * Math.sin(a), y + 4 * Math.cos(a)], [x + 4 * Math.sin(a), y - 4 * Math.cos(a)], [32 + 4 * Math.sin(a), 35 - 4 * Math.cos(a)]], m, { part: `f${i}` })
      .ellipse(x, y, 4.4, 4.4, m, { part: `f${i}` });
  });
  l.ellipse(32, 41, 11, 11, 'wood', { part: 'body' }).ellipse(32, 26, 6.5, 6.5, 'wood', { part: 'head', tone: 1 });
  eyes(l, 3, 25, 1.4).poly([[29.5, 27], [34.5, 27], [32, 32]], 'yellow', { part: 'beak' }).poly(box(33, 29, 2, 6), 'red', { part: 'wattle' });
  return l.poly(box(26, 50, 3, 5), 'orange', { part: 'legL' }).poly(box(35, 50, 3, 5), 'orange', { part: 'legR' }).finish();
};

const discoBall = () => {
  const l = layer().poly(box(31, 5, 2, 12), 'stone', { part: 'chain' }).ellipse(32, 31, 16, 16, 'stone', { part: 'ball' });
  const tint = ['magenta', 'teal', 'yellow', 'purple'];
  for (let y = 16; y < 47; y += 4) for (let x = 16; x < 48; x += 4) {
    if ((x * 7 + y * 3) % 5 < 2) l.line([[x + 1, y + 1], [x + 2, y + 1], [x + 2, y + 2], [x + 1, y + 2]], { to: tint[(x + y) / 4 % 4], tone: 1 });
    l.line([[x, y], [x + 3, y]], { delta: 1 }).line([[x, y], [x, y + 3]], { delta: 1 });
  }
  return l.finish();
};
const beams = (cx, cy, mats) => bare(mats.reduce((l, m, i) => {
  const a = (i + 0.5) * (TAU / mats.length), w = 0.13;
  return l.poly([[cx, cy], [cx + 50 * Math.cos(a - w), cy + 50 * Math.sin(a - w)], [cx + 50 * Math.cos(a + w), cy + 50 * Math.sin(a + w)]], m, flat(2));
}, layer()));

const wolf = () => layer().poly([[14, 53], [17, 42], [24, 35], [28, 27], [27, 23], [31, 24], [40, 11], [43, 12], [41, 18], [38, 23], [38, 31], [42, 39], [42, 53]], 'dark', { part: 'wolf' })
  .poly([[29, 36], [36, 32], [38, 42], [34, 46]], 'stone', { part: 'ruff', tone: 3 }).poly([[15, 52], [9, 46], [8, 38], [13, 41], [19, 47]], 'dark', { part: 'tail' }).finish();

const frog = () => {
  const l = layer();
  both(l, [[20, 36], [12, 33], [8, 42], [15, 48], [8, 52], [24, 52]], 'lime', { part: 'leg' });
  l.ellipse(32, 41, 14, 11, 'lime', { part: 'body' }).ellipse(32, 45, 9, 7, 'yellow', { part: 'belly', tone: 0 })
    .ellipse(24, 23, 6, 6, 'lime', { part: 'bumpL' }).ellipse(40, 23, 6, 6, 'lime', { part: 'bumpR' }).ellipse(32, 29, 14, 8.5, 'lime', { part: 'head' })
    .ellipse(24, 22, 4, 4, 'snow', { part: 'whiteL', tone: 0 }).ellipse(40, 22, 4, 4, 'snow', { part: 'whiteR', tone: 0 });
  return eyes(l, 8, 22, 2.2).line([[22, 31], [26, 34], [38, 34], [42, 31]], { delta: 2 }).finish();
};

const glowBoard = () => {
  const l = layer().poly([[16, 52], [11, 47], [42, 9], [48, 8], [53, 12], [51, 18], [21, 53]], 'dark', { part: 'board' });
  l.line([[15, 48], [46, 11]], { to: 'lime', tone: 0 }).line([[16, 49], [47, 12]], { to: 'lime', tone: 1 }).line([[19, 50], [49, 15]], { to: 'magenta', tone: 1 }).line([[20, 51], [50, 16]], { to: 'magenta', tone: 0 });
  for (const [x, y] of [[26, 38], [37, 25]]) l.poly([[x - 4, y - 2], [x + 2, y - 5], [x + 6, y], [x, y + 5]], 'teal', { part: `bind${x}`, tone: 1 });
  return l.finish();
};
const glow = (cx, cy, r, mats) => bare(mats.reduce((l, [m, t], i) => l.ellipse(cx, cy, r - i * 4, r - i * 4, m, flat(t)), layer()));

const jar = () => {
  const l = layer().poly([[19, 20], [45, 20], [48, 25], [48, 47], [45, 52], [19, 52], [16, 47], [16, 25]], 'teal', { part: 'jar', tone: 3 })
    .poly([[20, 25], [24, 24], [23, 46], [20, 45]], 'snow', { part: 'jar', tone: 1 }).poly(box(20, 13, 24, 7), 'wood', { part: 'lid' });
  for (const [x, y] of [[29, 29], [39, 33], [31, 39], [41, 44], [27, 46], [36, 25]]) l.ellipse(x, y, 2.6, 2.6, 'yellow', { part: 'glow', tone: 2 }).ellipse(x, y, 1.3, 1.3, 'yellow', { part: 'glow', tone: 0 });
  return l.finish();
};

const pumpkin = () => {
  const l = layer().poly([[30, 21], [35, 19], [35, 29], [30, 29]], 'pine', { part: 'stem' });
  for (const [x, r] of [[20, 9], [44, 9], [26, 10], [38, 10], [32, 9]]) l.ellipse(x, 39, r, 13, 'orange', { part: `rib${x}` });
  both(l, [[21, 33], [28, 37], [21, 38]], 'yellow', { part: 'eye', tone: 0 });
  return l.poly([[20, 42], [26, 44], [29, 42], [32, 45], [35, 42], [38, 44], [44, 42], [39, 49], [25, 49]], 'yellow', { part: 'grin', tone: 0 }).finish();
};

const acorn = () => layer().poly([[30, 9], [35, 8], [34, 17], [30, 17]], 'wood', { part: 'stem' })
  .poly([[18, 27], [46, 27], [44, 40], [36, 49], [32, 54], [28, 49], [20, 40]], 'orange', { part: 'nut' }).ellipse(32, 23, 17, 8, 'wood', { part: 'cap' })
  .line([[18, 23], [26, 28], [34, 22], [44, 27]]).line([[20, 27], [30, 18], [40, 27]]).line([[24, 18], [36, 28], [46, 20]]).finish();

const mooseSign = () => {
  const l = layer().poly(box(30, 44, 4, 16), 'stone', { part: 'post' }).poly([[32, 7], [55, 30], [32, 53], [9, 30]], 'yellow', { part: 'sign', round: 0.4 })
    .line([[32, 10], [52, 30], [32, 50], [12, 30], [32, 10]], { to: 'dark', tone: 3 });
  return l.finish();
};
const moose = () => {
  const l = layer();
  both(l, [[29, 27], [21, 28], [16, 23], [15, 16], [18, 20], [20, 15], [22, 21], [25, 17], [26, 23], [30, 24]], 'dark', { part: 'antler', tone: 3 });
  both(l, [[27, 27], [22, 29], [27, 31]], 'dark', { part: 'ear', tone: 3 });
  return bare(l.poly([[27, 25], [37, 25], [37, 33], [38, 41], [35, 46], [29, 46], [26, 41], [27, 33]], 'dark', { part: 'head', tone: 3 })
    .line([[29, 30], [29, 30]], { to: 'yellow', tone: 1 }).line([[34, 30], [34, 30]], { to: 'yellow', tone: 1 }).line([[30, 42], [30, 42]], { to: 'yellow', tone: 2 }).line([[33, 42], [33, 42]], { to: 'yellow', tone: 2 }));
};

const fox = () => {
  const l = layer();
  both(l, [[13, 9], [27, 20], [16, 30]], 'orange', { part: 'ear' });
  both(l, [[15, 14], [22, 20], [17, 25]], 'dark', { part: 'inner', tone: 3 });
  l.poly([[21, 19], [43, 19], [53, 34], [38, 46], [32, 52], [26, 46], [11, 34]], 'orange', { part: 'face' });
  both(l, [[11, 34], [24, 33], [31, 45], [32, 52], [26, 46]], 'snow', { part: 'cheek', tone: 1 });
  return eyes(l, 8, 32, 2).ellipse(32, 49.5, 3, 2.4, 'dark', { part: 'nose', tone: 3 }).finish();
};

const bear = () => {
  const l = layer().ellipse(18, 18, 7, 7, 'dark', { part: 'earL' }).ellipse(46, 18, 7, 7, 'dark', { part: 'earR' }).ellipse(18, 19, 3.5, 3.5, 'wood', { part: 'inL' }).ellipse(46, 19, 3.5, 3.5, 'wood', { part: 'inR' })
    .ellipse(32, 32, 20, 18, 'dark', { part: 'head' }).ellipse(32, 40, 10, 8, 'wood', { part: 'snout', tone: 1 }).ellipse(32, 36, 4, 2.8, 'dark', { part: 'nose', tone: 4 })
    .line([[32, 39], [32, 43]], { to: 'dark', tone: 3 }).line([[28, 44], [36, 44]], { to: 'dark', tone: 3 }).ellipse(24, 29, 3, 3, 'snow', { part: 'whL', tone: 0 }).ellipse(40, 29, 3, 3, 'snow', { part: 'whR', tone: 0 });
  return eyes(l, 8, 29.5, 1.8).finish();
};

const joystick = () => layer().poly([[12, 39], [52, 39], [56, 53], [8, 53]], 'purple', { part: 'base' }).poly([[12, 38], [52, 38], [53, 43], [11, 43]], 'purple', { part: 'top', tone: 1 })
  .ellipse(26, 40, 7, 3, 'dark', { part: 'collar', tone: 3 }).poly([[24, 20], [28, 20], [28, 40], [24, 40]], 'stone', { part: 'stick' }).ellipse(26, 16, 8, 8, 'red', { part: 'ball' })
  .ellipse(40, 40, 3.5, 2.2, 'yellow', { part: 'b1' }).ellipse(47, 40.5, 3.2, 2.2, 'lime', { part: 'b2' }).finish();

const sweater = () => {
  const l = layer();
  both(l, [[20, 16], [9, 28], [8, 44], [15, 45], [21, 32]], 'red', { part: 'sleeve' });
  both(l, [[8, 41], [16, 42], [15, 47], [8, 46]], 'pine', { part: 'cuff' });
  l.poly([[20, 15], [27, 13], [32, 17], [37, 13], [44, 15], [46, 49], [18, 49]], 'red', { part: 'body' })
    .poly([[26, 12], [38, 12], [37, 17], [27, 17]], 'pine', { part: 'neck' }).poly(box(18, 46, 28, 5), 'pine', { part: 'hem' });
  for (let x = 20; x < 46; x += 4) l.line([[x, 23], [x + 2, 21], [x + 3, 22]], { to: 'snow', tone: 1 }).line([[x, 43], [x + 2, 41], [x + 3, 42]], { to: 'snow', tone: 1 });
  l.poly([[32, 24], [39, 38], [25, 38]], 'lime', { part: 'tree', tone: 2 });
  for (const [x, y, m] of [[32, 24, 'yellow'], [30, 32, 'magenta'], [34, 35, 'yellow'], [28, 36, 'teal'], [36, 37, 'magenta']]) l.ellipse(x, y, 1.3, 1.3, m, { part: 'light', tone: 0 });
  return l.finish();
};

const cabinet = () => {
  const l = layer().poly([[18, 9], [46, 9], [46, 32], [50, 38], [47, 55], [17, 55], [14, 38], [18, 32]], 'purple', { part: 'case' })
    .poly(box(19, 10, 26, 6), 'yellow', { part: 'marquee', tone: 1 }).poly(box(20, 18, 24, 15), 'dark', { part: 'screen', tone: 4 })
    .poly([[17, 36], [47, 36], [50, 41], [14, 41]], 'magenta', { part: 'panel' });
  l.poly([[21, 33], [28, 24], [32, 29], [37, 21], [43, 33]], 'teal', { part: 'screen', tone: 1 }).line([[36, 22], [37, 21], [38, 22]], { to: 'snow', tone: 0 })
    .line([[22, 20], [27, 20]], { to: 'lime', tone: 0 });
  for (const [x, m] of [[24, 'red'], [36, 'yellow'], [41, 'lime']]) l.ellipse(x, 38.5, 1.8, 1.6, m, { part: `btn${x}`, tone: 1 });
  return l.poly(box(27, 45, 10, 7), 'dark', { part: 'coin' }).line([[30, 47], [30, 49]], { to: 'yellow', tone: 1 }).line([[34, 47], [34, 49]], { to: 'yellow', tone: 1 }).finish();
};

const medal = () => {
  const l = layer().poly([[17, 6], [27, 6], [36, 26], [28, 30]], 'blue', { part: 'ribL' }).poly([[47, 6], [37, 6], [28, 26], [36, 30]], 'red', { part: 'ribR' }).ellipse(32, 38, 14, 14, 'yellow', { part: 'medal' })
    .ellipse(32, 38, 10.5, 10.5, 'yellow', { part: 'face', tone: 3 });
  return l.poly([[32, 29], [41, 44], [23, 44]], 'yellow', { part: 'mount', tone: 1 }).poly([[32, 29], [35.5, 35], [32, 36], [28.5, 35]], 'snow', { part: 'cap', tone: 0 }).finish();
};

const hotDog = () => layer().poly([[14, 30], [18, 24], [46, 24], [50, 30], [50, 36], [14, 36]], 'orange', { part: 'bunBack', tone: 0 })
  .ellipse(12, 33, 6, 5.5, 'red', { part: 'dog', tone: 2 }).ellipse(52, 33, 6, 5.5, 'red', { part: 'dog', tone: 3 }).poly(box(12, 27.5, 40, 11), 'red', { part: 'dog', ny: -0.2, round: 0.5 })
  .line([[11, 31], [16, 29], [21, 33], [27, 29], [33, 33], [39, 29], [45, 33], [51, 30], [54, 31]], { to: 'yellow', tone: 0 }).line([[11, 32], [16, 30], [21, 34], [27, 30], [33, 34], [39, 30], [45, 34], [51, 31], [54, 32]], { to: 'yellow', tone: 1 })
  .poly([[12, 37], [52, 37], [51, 43], [46, 47], [18, 47], [13, 43]], 'orange', { part: 'bun', ny: -0.2, round: 0.6 }).finish();
const shades = () => { const l = layer().poly(box(18, 17, 28, 3), 'dark', { part: 'bar', tone: 3 }); both(l, [[17, 18], [30, 18], [29, 25], [20, 25]], 'dark', { part: 'lens', tone: 4 }); return l.line([[21, 20], [23, 20]], { to: 'teal', tone: 0 }).line([[38, 20], [40, 20]], { to: 'teal', tone: 0 }).finish(); };

const popsicle = () => {
  const l = layer().poly(box(29, 41, 6, 14), 'wood', { part: 'stick', tone: 0 });
  l.ellipse(32, 19, 11, 10, 'red', { part: 'pop' }).poly(box(21, 19, 22, 24), 'red', { part: 'pop' }).band(20, 30, 'red', 'snow').band(31, 43, 'red', 'blue');
  for (const x of [28, 36]) l.line([[x, 17], [x, 38]], { delta: 1 });
  return l.poly([[36, 8], [44, 8], [44, 19], [40, 16], [36, 15]], 'purple', { part: 'bite', tone: 2 }).finish();
};

const flannel = () => {
  const l = layer();
  both(l, [[20, 14], [10, 24], [8, 46], [16, 47], [21, 31]], 'red', { part: 'sleeve' });
  l.poly([[20, 14], [44, 14], [46, 52], [18, 52]], 'red', { part: 'body' });
  for (let y = 18; y < 52; y += 7) l.line([[8, y], [56, y]], { to: 'dark', tone: 3 }).line([[8, y + 1], [56, y + 1]], { to: 'dark', tone: 2 });
  for (const x of [12, 23, 29, 36, 42, 52]) l.line([[x, 14], [x, 51]], { to: 'dark', tone: 3 });
  l.poly(box(31, 17, 3, 35), 'red', { part: 'placket', tone: 1 });
  both(l, [[25, 11], [32, 18], [27, 23], [21, 15]], 'red', { part: 'collar', tone: 1 });
  for (const y of [25, 33, 41]) l.ellipse(32.5, y, 1.2, 1.2, 'snow', { part: 'button', tone: 0 });
  return l.finish();
};

const feast = () => layer().ellipse(32, 47, 25, 6, 'stone', { part: 'plate' }).ellipse(30, 35, 16, 12, 'orange', { part: 'roast' })
  .poly([[40, 30], [50, 20], [53, 23], [44, 35]], 'snow', { part: 'bone' }).ellipse(51.5, 19.5, 3.4, 3.4, 'snow', { part: 'knob1' }).ellipse(54, 23, 3, 3, 'snow', { part: 'knob2' })
  .line([[20, 30], [26, 26], [32, 25]], { to: 'yellow', tone: 0 }).ellipse(15, 45, 4, 4, 'lime', { part: 'pea1' }).ellipse(47, 45, 4, 4, 'red', { part: 'apple' }).ellipse(41, 47, 3, 3, 'lime', { part: 'pea2' }).finish();

const blackCat = () => {
  const l = layer();
  both(l, [[15, 10], [28, 20], [17, 29]], 'dark', { part: 'ear' });
  both(l, [[18, 15], [24, 20], [19, 24]], 'magenta', { part: 'in', tone: 3 });
  l.ellipse(32, 33, 18, 16, 'dark', { part: 'head' });
  for (const x of [24, 40]) l.ellipse(x, 31, 5, 4.5, 'lime', { part: `iris${x}`, tone: 1 }).poly(box(x - 1, 27, 2, 8), 'dark', { part: `slit${x}`, tone: 4 });
  l.poly([[30, 37], [34, 37], [32, 40]], 'magenta', { part: 'nose', tone: 1 }).line([[32, 40], [28, 43]], { to: 'stone', tone: 3 }).line([[32, 40], [36, 43]], { to: 'stone', tone: 3 });
  for (const y of [38, 41]) l.line([[15, y], [24, y]], { to: 'stone', tone: 1 }).line([[40, y], [49, y]], { to: 'stone', tone: 1 });
  return l.finish();
};

const dragon = () => {
  const l = layer().poly([[38, 60], [34, 44], [36, 32], [46, 27], [54, 34], [56, 60]], 'teal', { part: 'neck' });
  for (const [x, y] of [[50, 21], [55, 29], [57, 39]]) l.poly([[x - 5, y + 5], [x + 4, y - 3], [x + 2, y + 9]], 'blue', { part: `spine${y}` });
  l.poly([[40, 22], [47, 8], [50, 11], [47, 25]], 'snow', { part: 'horn' })
    .poly([[8, 32], [14, 26], [26, 24], [32, 18], [44, 18], [50, 28], [46, 40], [32, 41], [28, 37], [11, 38]], 'teal', { part: 'head' })
    .poly([[13, 41], [28, 40], [38, 42], [34, 47], [16, 46]], 'teal', { part: 'jaw', tone: 3 });
  for (const x of [13, 18, 23]) l.poly([[x, 37], [x + 4, 37], [x + 2, 42]], 'snow', { part: `tooth${x}`, tone: 0 });
  return l.ellipse(36, 26, 3.4, 3, 'yellow', { part: 'eye', tone: 1 }).line([[36, 24], [36, 28]], { to: 'dark', tone: 4 }).line([[31, 21], [40, 22]], { delta: 2 }).line([[12, 31], [13, 31]], { to: 'dark', tone: 4 }).finish();
};
const frostBreath = () => layer().poly([[4, 40], [14, 41], [10, 50], [4, 54]], 'snow', { part: 'breath', tone: 0 }).ellipse(8, 47, 6, 4, 'snow', { part: 'breath', tone: 1 }).finish();

const sword = () => layer().poly([[29, 26], [35, 26], [35, 54], [29, 54]], 'stone', { part: 'blade' }).poly(box(29, 26, 3, 28), 'snow', { part: 'blade', tone: 0 })
  .poly([[19, 21], [45, 21], [47, 25], [45, 27], [19, 27], [17, 25]], 'yellow', { part: 'guard' }).poly(box(30, 11, 4, 11), 'purple', { part: 'grip' })
  .line([[30, 14], [33, 13]], { delta: 2 }).line([[30, 18], [33, 17]], { delta: 2 }).ellipse(32, 10, 3.6, 3.6, 'red', { part: 'pommel' }).finish();
const drift = () => layer().poly([[14, 56], [19, 46], [27, 43], [38, 44], [46, 48], [51, 56]], 'snow', { part: 'drift' }).finish();

const rainbow = () => bare(['red', 'orange', 'yellow', 'lime', 'blue', 'purple'].reduce((l, m, i) => l.ellipse(14, 46, 38 - i * 3, 38 - i * 3, m, flat(1)), layer()).ellipse(14, 46, 20, 20, 'teal', flat(1)));
const pot = () => {
  const l = layer();
  for (const [x, y] of [[24, 31], [40, 31], [28, 28], [36, 28], [32, 26], [32, 31]]) l.ellipse(x, y, 4.5, 4, 'yellow', { part: `coin${x}${y}` });
  return l.ellipse(32, 43, 16, 11.5, 'dark', { part: 'pot' }).poly([[16, 32], [48, 32], [49, 37], [15, 37]], 'dark', { part: 'rim', ny: -0.3 }).finish();
};

const phoenix = () => {
  const l = layer().poly([[28, 38], [36, 38], [42, 57], [35, 51], [32, 59], [29, 51], [22, 57]], 'orange', { part: 'tail' });
  both(l, [[30, 28], [24, 20], [21, 9], [16, 18], [12, 13], [11, 24], [6, 22], [10, 33], [18, 41], [30, 41]], 'red', { part: 'wing' });
  both(l, [[30, 31], [24, 26], [19, 19], [16, 26], [14, 30], [20, 37], [30, 39]], 'orange', { part: 'inner', tone: 1 });
  l.ellipse(32, 33, 6, 10, 'yellow', { part: 'body' }).ellipse(32, 20, 5, 5, 'yellow', { part: 'head' }).poly([[32, 6], [35, 13], [38, 10], [36, 18], [28, 18], [26, 10], [29, 13]], 'red', { part: 'crest' });
  return eyes(l, 2.5, 20, 1).poly([[30.5, 22], [33.5, 22], [32, 26]], 'orange', { part: 'beak', tone: 3 }).finish();
};

const bolt = () => layer().poly([[37, 12], [23, 33], [31, 33], [26, 52], [43, 27], [34, 27], [42, 12]], 'yellow', { part: 'bolt', round: 0.6 }).finish();
const cloud = (x, y, mat) => layer().ellipse(x - 10, y + 2, 9, 6, mat, { part: 'cloud' }).ellipse(x + 10, y + 2, 10, 6, mat, { part: 'cloud' }).ellipse(x, y - 2, 11, 8, mat, { part: 'cloud' }).finish();

const hall = () => {
  const l = layer().poly([[32, 8], [55, 23], [9, 23]], 'snow', { part: 'roof' }).poly([[32, 12], [45, 21], [19, 21]], 'stone', { part: 'gable', tone: 2 }).poly(box(11, 23, 42, 4), 'snow', { part: 'beam' });
  // One column for each winter.
  for (let i = 0; i < 5; i++) l.poly(box(12.5 + i * 8.5, 27, 5, 21), ['blue', 'purple', 'pine', 'magenta', 'yellow'][i], { part: `col${i}` });
  return l.poly(box(9, 48, 46, 4), 'snow', { part: 'step1' }).poly(box(6, 52, 52, 5), 'stone', { part: 'step2' }).ellipse(32, 17, 3, 3, 'yellow', { part: 'sun', tone: 1 }).finish();
};

const lake = (y, mat = 'blue') => { const l = layer().poly(box(0, y, 64, 64 - y), mat, flat(2)); for (const [x, dy, w] of [[8, 3, 8], [40, 2, 12], [20, 7, 14], [46, 9, 9], [12, 11, 10]]) l.line([[x, y + dy], [x + w, y + dy]], { delta: -1 }); return bare(l); };
const sun = (x, y, r) => layer().ellipse(x, y, r, r, 'yellow', { part: 'sun' }).finish();

/** [sky, ...layers from back to front] for each badge that is not a milestone. */
const EVENTS = {
  'ft-tour': tour(DAY, 'red'),
  'ft-fresh-start': [NIGHT, stars, burst(22, 22, 12, 'magenta'), burst(43, 18, 9, 'yellow'), burst(41, 34, 8, 'teal'), peak(18, 38, 20, 62), peak(46, 40, 20, 62, 'blue'), ground(54)],
  'ft-groomer': [DAWN, peak(14, 22, 20, 50), corduroy(), groomer()],
  'ft-shadow': [ICE, snow, ground(46), layer().ellipse(32, 52, 18, 4, 'dark', { part: 'hole', tone: 4 }).finish(), groundhog()],
  'ft-hearts': [ROSE, snow, heart(32, 28, 1.05, 'red'), ground(50)],
  'ft-lucky': [DAY, shamrock()],
  'ft-pond-skim': [SPRING, peak(12, 18, 18, 44), peak(52, 16, 18, 44), lake(42), splash(), skimmer()],
  'ft-wildflower': [DAY, sun(46, 16, 6), peak(32, 14, 30, 60, 'pine'), ground(46, 'lime', 1), flower(18, 36, 'magenta'), flower(45, 35, 'purple'), flower(31, 40, 'orange', 5)],
  'ft-leaf-peeper': [FALL, ridge(42), leaf(32, 30, 1, 'red')],

  'nr-tour': tour(NIGHT, 'lime', [stars, moon(32, 15, 7, 'yellow')], 'blue'),
  'nr-turkey': [DUSK, ground(49), turkey()],
  'nr-longest-night': [NIGHT, stars, moon(32, 25, 13, 'yellow'), pine(13, 26, 26), pine(51, 28, 24), pine(23, 36, 18), pine(41, 35, 19), ground(51)],
  'nr-disco': [NIGHT, beams(32, 31, ['magenta', 'teal', 'yellow', 'purple', 'magenta', 'teal', 'yellow', 'purple']), discoBall()],
  'nr-wolf-moon': [NIGHT, stars, moon(38, 27, 17), wolf(), ground(51)],
  'nr-leap-day': [SPRING, ground(47, 'teal', 1), frog()],
  'nr-glow': [NIGHT, stars, glow(32, 31, 24, [['purple', 3], ['purple', 2], ['magenta', 3]]), glowBoard()],
  'nr-firefly': [NIGHT, stars, dots('yellow', [[12, 34], [52, 38], [10, 44], [54, 24], [15, 22]], 1, 1.4), ground(50, 'pine', 2), jar()],
  'nr-harvest': [DUSK, moon(42, 19, 11, 'orange'), ground(48, 'pine', 2), pumpkin()],

  'wm-tour': tour(DUSK, 'orange', [hawk(32, 16, 0.4)]),
  'wm-acorn': [FALL, ground(50, 'orange', 2), acorn()],
  'wm-blue-moon': [NIGHT, stars, moon(32, 25, 15, 'blue'), peak(15, 38, 18, 60), peak(49, 36, 18, 60, 'blue'), ground(54)],
  'wm-moose': [ICE, pine(10, 20, 32), pine(54, 22, 30), ground(50), mooseSign(), moose()],
  'wm-fox': [DUSK, snow, fox()],
  'wm-hawk-watch': [DAY, sun(47, 15, 6), ridge(38), hawk(32, 25, 0.95)],
  'wm-loon-call': [DAWN, peak(14, 26, 18, 48, 'pine'), peak(50, 28, 18, 48, 'pine'), lake(46, 'teal'), loonHead(layer(), 34, 24, 1, 62).finish()],
  'wm-bear': [FOREST, bear()],
  'wm-owl': [FALL, owl('wood'), layer().poly([[0, 49], [64, 47], [64, 53], [0, 54]], 'wood', { part: 'branch', tone: 2 }).finish()],

  'rr-tour': tour(NEON, 'teal', [sun(32, 24, 11)], 'purple'),
  'rr-player-one': [NEON, joystick()],
  'rr-sweater': [ICE, snow, sweater()],
  'rr-new-decade': [NIGHT, burst(18, 17, 8, 'teal'), burst(47, 16, 7, 'magenta'), digits('30', 10, 22, 4, 'yellow')],
  'rr-high-score': [NEON, stars, cabinet()],
  'rr-podium': [DAY, snow, medal()],
  'rr-hot-dog': [SPRING, hotDog(), shades()],
  'rr-popsicle': [GOLD, popsicle()],
  'rr-flannel': [FALL, flannel()],

  'lg-tour': tour(GOLD, 'purple'),
  'lg-feast': [DUSK, feast()],
  'lg-black-cat': [NIGHT, stars, moon(32, 28, 21, 'yellow'), blackCat()],
  'lg-dragon': [ICE, snow, peak(16, 24, 22, 64), dragon(), frostBreath()],
  'lg-sword': [ROSE, peak(12, 26, 18, 56), peak(52, 26, 18, 56), beams(32, 24, ['yellow', 'magenta', 'yellow', 'magenta', 'yellow', 'magenta']), sword(), drift(), ground(54)],
  'lg-pot-of-gold': [SPRING, rainbow(), ground(48, 'lime', 2), pot()],
  'lg-phoenix': [ROSE, phoenix()],
  'lg-thunder': [STORM, peak(32, 32, 28, 64, 'stone'), bolt(), cloud(32, 15, 'stone')],
  'lg-golden': [DUSK, ground(52, 'pine', 2), beams(32, 30, ['orange', 'yellow', 'orange', 'yellow', 'orange', 'yellow', 'orange']), leaf(32, 30, 1, 'yellow')],
  'hall-of-legends': [NIGHT, stars, burst(14, 14, 7, 'yellow'), burst(50, 14, 7, 'magenta'), hall()],
};

const TIERS = ['stone', 'teal', 'yellow'];
export const art = Object.fromEntries([
  ...SEASONS.flatMap((s) => s.badges.map((b, i) => {
    const [sky, ...layers] = i < 3 ? [milestones[s.id][i][0], milestones[s.id][i][1](), pips(i + 1, TIERS[i])] : EVENTS[b.id];
    return [b.id, toArt(badge(s.frame, s.color, sky, ...layers))];
  })),
  ...LIFETIME.map((b) => [b.id, toArt(badge('square', 'yellow', ...EVENTS[b.id]))]),
]);

const q = (v) => (v == null ? 'null' : typeof v === 'number' ? v : Array.isArray(v) ? `'{${v}}'` : typeof v === 'object' ? q(JSON.stringify(v)) : `'${String(v).replaceAll("'", "''")}'`);
const list = (rows, quote) => rows.map((r) => `(${Object.values(r).map(quote).join(', ')})`).join(',\n');
const seasons = SEASONS.map((s) => ({ id: s.id, name: s.name, tagline: s.tagline, ...span(s) }));
const row = (b, s) => ({
  id: b.id, name: b.name, description: b.text, sprite: b.id, season: s?.id ?? null, starts_on: b.from ?? span(s).starts_on, ends_on: b.to ?? span(s).ends_on,
  days: b.days ?? 1, kind: b.kind ?? null, mountains: b.mountains ?? null, from_time: b.hours?.[0] ?? null, to_time: b.hours?.[1] ?? null, art: art[b.id],
});
const badges = [...SEASONS.flatMap((s) => s.badges.map((b) => row(b, s))), ...LIFETIME.map((b) => row(b))];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(new URL(MIGRATION, import.meta.url), `-- Generated by tools/make-seasons.mjs from tools/seasons.mjs.
insert into public.seasons (id, name, tagline, starts_on, ends_on) values
${list(seasons, q)}
on conflict (id) do update set name = excluded.name, tagline = excluded.tagline,
  starts_on = excluded.starts_on, ends_on = excluded.ends_on;

insert into public.badges (id, name, description, sprite, season, starts_on, ends_on, days, kind, mountains, from_time, to_time, art) values
${list(badges, q)}
on conflict (id) do update set name = excluded.name, description = excluded.description, sprite = excluded.sprite,
  season = excluded.season, starts_on = excluded.starts_on, ends_on = excluded.ends_on, days = excluded.days, kind = excluded.kind,
  mountains = excluded.mountains, from_time = excluded.from_time, to_time = excluded.to_time, art = excluded.art;
`);
  writeFileSync(new URL('../demo/seasons.json', import.meta.url), `${JSON.stringify({ seasons, badges })}\n`);
  console.log(`wrote ${seasons.length} seasons, ${badges.length} badges`);
}
