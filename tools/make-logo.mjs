// Draws the logo mark's pixels from simple shapes and writes them into
// brand/logo.js, between the <rows> markers.
//   node tools/make-logo.mjs && node tools/make-icons.mjs
// Shapes are painted back to front. Light comes from the upper left, as on the avatar.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const FILE = new URL('../brand/logo.js', import.meta.url);
const { SIZE } = require('../brand/logo.js');

const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill('.'));
const put = (x, y, key) => { if (key && grid[y]?.[x]) grid[y][x] = key; };

/** Even-odd test at the pixel's center. */
const inside = (pts, x, y) => pts.reduce((hit, [x0, y0], i) => {
  const [x1, y1] = pts[(i + 1) % pts.length];
  return (y0 > y + 0.5) !== (y1 > y + 0.5) && x + 0.5 < x0 + ((y + 0.5 - y0) / (y1 - y0)) * (x1 - x0) ? !hit : hit;
}, false);

/** Fills a polygon with a key, or with `fill(x, y)`; `outline` rings it with that many pixels of ink. */
function poly(pts, fill, outline = 0) {
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (inside(pts, x, y)) put(x, y, typeof fill === 'function' ? fill(x, y) : fill);
      else if (outline && [...Array(outline)].some((_, i) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inside(pts, x + dx * (i + 1), y + dy * (i + 1))))) put(x, y, 'K');
    }
  }
}

function line(pts, key) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let s = 0; s <= steps; s++) put(Math.round(x0 + ((x1 - x0) * s) / steps), Math.round(y0 + ((y1 - y0) * s) / steps), key);
  }
}

// Sunset: bands from pink to pale yellow, with cloud streaks where they meet.
const BANDS = [[13, 'h'], [27, 'M'], [36, 'r'], [45, 'O'], [54, 'A'], [64, 'Y'], [72, 'y']];
const bandAt = (y) => BANDS.find(([end]) => y < end)?.[1];
for (let y = 4; y < 72; y++) {
  const half = y < 48 ? Math.sqrt(44 ** 2 - (y + 0.5 - 48) ** 2) : 44;
  for (let x = Math.round(48 - half); x < Math.round(48 + half); x++) put(x, y, bandAt(y));
}
const streak = (x, y, w, key) => { for (let i = 0; i < w; i++) if (grid[y][x + i] !== '.') put(x + i, y, key); };
for (const [x, y, w, key] of [
  [30, 14, 14, 'h'], [54, 13, 13, 'h'], [22, 16, 9, 'h'], [60, 15, 6, 'h'], [36, 11, 9, 'M'], [58, 11, 12, 'M'],
  [12, 24, 13, 'r'], [66, 25, 16, 'r'], [18, 22, 6, 'r'], [30, 25, 8, 'r'], [60, 23, 8, 'r'], [8, 28, 11, 'M'], [70, 28, 9, 'M'], [58, 29, 6, 'M'],
  [6, 34, 15, 'O'], [72, 34, 11, 'O'], [26, 33, 7, 'O'], [62, 32, 9, 'O'], [78, 37, 12, 'r'], [10, 37, 9, 'r'], [28, 38, 5, 'r'],
  [4, 43, 9, 'A'], [78, 43, 14, 'A'], [30, 42, 6, 'A'], [60, 43, 6, 'A'], [84, 46, 9, 'O'], [4, 47, 7, 'O'],
  [3, 52, 8, 'Y'], [82, 52, 11, 'Y'], [88, 55, 5, 'A'], [3, 56, 6, 'A'], [3, 62, 5, 'y'], [88, 61, 5, 'y'],
]) streak(x, y, w, key);

// A peak: lit side left of the ridge, shaded side right, then snow with ragged ends over both.
// `rock` is [light, base, dark] for the lit side, then the same for the shaded side.
function peak({ shape, ridge, rock, snowLeft, snowRight }) {
  const ridgeX = (y) => {
    const i = Math.max(0, ridge.findIndex(([, ry]) => ry > y) - 1);
    const [x0, y0] = ridge[i], [x1, y1] = ridge[i + 1];
    return x0 + ((y - y0) / (y1 - y0)) * (x1 - x0);
  };
  const lit = (x, y) => x < ridgeX(y);
  poly(shape, (x, y) => rock[lit(x, y) ? 1 : 4], 1);
  // Rock facets: slanted strata, lighter toward the light.
  poly(shape, (x, y) => {
    const d = ridgeX(y) - x;
    const cut = (x * 2 + y + (y % 7 < 3 ? 2 : 0)) % 23;
    const cutR = (x * 2 - y + (y % 7 < 3 ? 2 : 0) + 230) % 23;
    if (d > 0) return cut < 5 ? rock[0] : cut > 18 && y % 5 ? rock[2] : null;
    return cutR < 5 ? rock[3] : cutR > 17 && y % 5 ? rock[5] : null;
  });
  poly(snowLeft, (x, y) => (inside(shape, x, y) && lit(x, y) ? (ridgeX(y) - x < 2 ? 'H' : 'W') : null));
  poly(snowRight, (x, y) => (!inside(shape, x, y) || lit(x, y) ? null : x - ridgeX(y) > 5 + (y % 6 < 3 ? 1 : 0) ? 's' : 'w'));
}

peak({
  shape: [[48, 14], [51, 18], [54, 24], [58, 29], [61, 35], [66, 42], [70, 48], [96, 89], [0, 89], [26, 48], [31, 41], [35, 35], [38, 28], [42, 23], [45, 17]],
  rock: ['b', 'B', 'n', 'q', 'P', 'v'],
  ridge: [[48, 0], [48, 18], [50, 24], [47, 30], [50, 37], [47, 44], [49, 52], [48, 96]],
  snowLeft: [[40, 10], [56, 10], [52, 24], [52, 40], [47, 49], [45, 42], [42, 38], [39, 47], [37, 41], [32, 50], [30, 46], [24, 50], [30, 40]],
  snowRight: [[46, 10], [56, 10], [74, 46], [66, 44], [64, 49], [60, 40], [57, 46], [54, 37], [51, 44], [46, 36]],
});
peak({
  shape: [[22, 41], [25, 46], [29, 50], [33, 57], [48, 78], [48, 89], [0, 89], [5, 79], [8, 71], [12, 63], [14, 56], [18, 50], [20, 44]],
  rock: ['b', 'B', 'n', 'B', 'n', 'n'],
  ridge: [[22, 0], [22, 45], [24, 50], [21, 57], [24, 64], [20, 72], [22, 96]],
  snowLeft: [[14, 38], [28, 38], [26, 50], [25, 60], [21, 66], [19, 59], [16, 68], [14, 62], [9, 72], [7, 70], [17, 48]],
  snowRight: [[20, 38], [28, 38], [34, 58], [30, 57], [28, 62], [26, 56], [23, 61], [20, 55]],
});
peak({
  shape: [[74, 41], [76, 44], [78, 50], [82, 56], [84, 63], [88, 71], [91, 79], [96, 89], [48, 89], [48, 78], [63, 57], [67, 50], [71, 46]],
  rock: ['q', 'P', 'v', 'P', 'v', 'v'],
  ridge: [[74, 0], [74, 45], [76, 51], [73, 58], [76, 65], [74, 72], [75, 96]],
  snowLeft: [[64, 38], [80, 38], [78, 51], [76, 62], [73, 66], [71, 57], [68, 62], [66, 56], [61, 60], [70, 46]],
  snowRight: [[72, 38], [80, 38], [90, 74], [87, 72], [85, 75], [83, 65], [80, 70], [78, 60], [76, 66], [72, 57]],
});
line([[0, 89], [95, 89]], 'K');

// Goggles: strap ends, frame, then a lens fading from teal to purple.
const mirror = (pts) => [...pts, ...pts.map(([x, y]) => [SIZE - x, y]).reverse()];
const strap = [[14, 58], [20, 58], [20, 73], [14, 71]];
poly(strap, (x, y) => (y < 61 ? 'h' : y > 69 ? 'm' : 'M'), 1);
poly(strap.map(([x, y]) => [SIZE - x, y]), (x, y) => (y < 61 ? 'M' : 'm'), 1);
const frame = mirror([[48, 51], [24, 51], [20, 54], [18, 58], [18, 73], [21, 79], [26, 82], [37, 82], [41, 79], [44, 75], [48, 74]]);
poly(frame, (x, y) => (y < 53 ? 'O' : y > 78 || x > 75 ? 'm' : x < 20 || y < 54 ? 'h' : 'M'), 2);
const lens = mirror([[48, 57], [27, 57], [24, 60], [24, 72], [27, 76], [35, 76], [38, 73], [42, 69], [48, 68]]);
poly(lens, (x, y) => {
  const d = x + (y - 57) * 0.7;
  return y < 58 ? 'g' : d < 31 ? 'l' : d < 50 ? 'T' : d < 60 ? 'N' : d < 68 ? 'B' : d < 76 ? 'n' : 'P';
}, 1);
for (const [x, w] of [[36, 3], [41, 1], [64, 2]]) {
  for (let i = 0; i < w; i++) line([[x + i, 60], [x + i - 7, 70]], x > 50 ? 'b' : i === 0 && w > 1 ? 'H' : 'l');
}

const text = grid.map((row) => `    '${row.join('')}',`).join('\n');
const src = readFileSync(FILE, 'utf8');
writeFileSync(FILE, src.replace(/(\/\/ <rows>\r?\n)[\s\S]*?([ ]*\/\/ <\/rows>)/, `$1${text}\n$2`));
