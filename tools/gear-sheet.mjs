// A picture of every piece in a pack, worn, to check the art by eye.
//   node tools/make-gear.mjs first-tracks && node tools/gear-sheet.mjs first-tracks sheet.png
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const Avatar = createRequire(import.meta.url)('../avatar/avatar.js');
const [, , name, out] = process.argv;
const { pack, gear } = JSON.parse(readFileSync(new URL(`../demo/gear/${name}.json`, import.meta.url)));

const COLUMNS = 7, SCALE = 3, GAP = 4;
const cells = [
  ...gear.map((g) => [{ gear: { [g.slot]: g.id } }, 'snowboard']),
  ...gear.filter((g) => g.slot === 'board').map((g) => [{ gear: { board: g.id } }, 'ski']),
];
const w = Avatar.W + GAP, h = Avatar.H + GAP;
const png = new PNG({ width: COLUMNS * w * SCALE, height: Math.ceil((cells.length + 1) / COLUMNS) * h * SCALE });
const fill = (x, y, width, height, hex) => {
  const color = hex.startsWith('#') ? [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) : [18, 14, 28]; // the ground shadow
  for (let j = y; j < y + height; j++) for (let i = x; i < x + width; i++) png.data.set([...color, 255], (j * png.width + i) * 4);
};
fill(0, 0, png.width, png.height, '#2e2843');
const at = (i) => ({ set fillStyle(c) { this.c = c; }, fillRect(x, y, a, b) { fill(x + (i % COLUMNS) * w * SCALE, y + Math.floor(i / COLUMNS) * h * SCALE, a, b, this.c); } });
cells.forEach(([look, rider], i) => Avatar.drawAvatar(at(i), 0, SCALE, look, rider, gear));
pack.art.rows.forEach((row, y) => [...row].forEach((c, x) => c !== '.' && Object.assign(at(cells.length), { fillStyle: pack.art.palette[c] }).fillRect(x * SCALE, y * SCALE, SCALE, SCALE)));
writeFileSync(out, PNG.sync.write(png));
console.log(`${out}: ${cells.map(([look, rider]) => `${Object.values(look.gear)[0]}${rider === 'ski' ? ' (ski)' : ''}`).join(', ')}, then the pack`);
