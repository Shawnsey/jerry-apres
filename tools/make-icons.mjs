// App icons and splash from the logo mark in brand/logo.js.
//   node tools/make-icons.mjs
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const require = createRequire(import.meta.url);
const Logo = require('../brand/logo.js');
const C = require('../brand/colors.js');
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function icon(path, size, scale, background, tint, keep = () => true) {
  const png = new PNG({ width: size, height: size });
  const off = (size - Logo.SIZE * scale) >> 1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const ch = Logo.ROWS[Math.floor((y - off) / scale)]?.[Math.floor((x - off) / scale)];
      const color = Logo.PALETTE[ch] && keep(ch, Math.floor((y - off) / scale)) ? tint ?? Logo.PALETTE[ch] : background;
      png.data.set(color ? [...rgb(color), 255] : [0, 0, 0, 0], (y * size + x) * 4);
    }
  }
  writeFileSync(path, PNG.sync.write(png));
}

icon('assets/icon.png', 1024, 28, C.ink);
icon('assets/android-icon-foreground.png', 1024, 20);
icon('assets/android-icon-monochrome.png', 1024, 20, null, '#ffffff');
icon('assets/splash-icon.png', 512, 16);
// Status-bar icons are one flat color, so use only the goggles: frame and lens.
icon('assets/notification-icon.png', 96, 4, null, '#ffffff', (ch, row) => 'MTlN'.includes(ch) && row >= 18);
