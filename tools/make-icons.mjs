// App icons and splash from the logo mark in brand/logo.js.
//   node tools/make-icons.mjs
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const require = createRequire(import.meta.url);
const Logo = require('../brand/logo.js');
const C = require('../brand/colors.js');
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function icon(path, size, scale, background, tint, rows = Logo.ROWS) {
  const png = new PNG({ width: size, height: size });
  const off = (size - rows.length * scale) >> 1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const ch = rows[Math.floor((y - off) / scale)]?.[Math.floor((x - off) / scale)];
      const color = Logo.PALETTE[ch] ? tint ?? Logo.PALETTE[ch] : background;
      png.data.set(color ? [...rgb(color), 255] : [0, 0, 0, 0], (y * size + x) * 4);
    }
  }
  writeFileSync(path, PNG.sync.write(png));
}

icon('assets/icon.png', 1024, 9, C.ink);
icon('assets/android-icon-foreground.png', 1024, 6);
// Without its ink outlines, so the peaks and goggles still read in one color.
icon('assets/android-icon-monochrome.png', 1024, 6, null, '#ffffff', Logo.ROWS.map((row) => row.replaceAll('K', '.')));
icon('assets/splash-icon.png', 512, 5);
// Status-bar icons are one flat color at 24dp, too small for the logo's detail, so
// they get their own 24x24 goggles: the left half, mirrored.
const GOGGLES = [
  '...#########',
  '..##########',
  '.###........',
  '#.#..#######',
  '#.#.########',
  '#.#.########',
  '#.#.########',
  '#.#.#######.',
  '#.#..####...',
  '..##.....###',
  '...#########',
  '....#####...',
].map((half) => (half + [...half].reverse().join('')).replaceAll('#', 'W'));
const blank = Array(6).fill('.'.repeat(24));
icon('assets/notification-icon.png', 96, 4, null, '#ffffff', [...blank, ...GOGGLES, ...blank]);
