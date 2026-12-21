// Draws the avatar's high-detail pixel layers from simple shapes and writes them
// into avatar/avatar.js, between the <layers> markers.
//   node tools/make-avatar.mjs
// Each shape is shaded from a fake 3D normal with light from the upper left,
// then shapes in front cast a 1px shadow on shapes behind, and each layer gets
// a dark outline with a rim light inside its right edge. Detail lines (seams, folds, vents) darken or lighten pixels.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const FILE = new URL('../avatar/avatar.js', import.meta.url);
const { W, H, KEYS } = require('../avatar/avatar.js');

const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const LIGHT = unit([-0.6, -0.5, 0.65]);
const toneOf = (n) => {
  const i = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
  return i > 0.97 ? 0 : i > 0.72 ? 1 : i > 0.42 ? 2 : i > 0.16 ? 3 : 4;
};

let drawn = 0;
const order = new Map();

class Layer {
  px = new Map();
  partOf(opt) {
    const part = opt.part ?? `shape${drawn}`;
    if (!order.has(part)) order.set(part, drawn);
    drawn++;
    return part;
  }
  put(x, y, mat, tone, part) {
    if (x >= 0 && y >= 0 && x < W && y < H) this.px.set(y * W + x, { x, y, mat, tone, part });
  }
  ellipse(cx, cy, rx, ry, mat, opt = {}) {
    const part = this.partOf(opt);
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, d = dx * dx + dy * dy;
        if (d > 1) continue;
        this.put(x, y, mat, opt.tone ?? toneOf(unit([dx, dy, Math.sqrt(1 - d) + (opt.flat ?? 0)])), part);
      }
    }
    return this;
  }
  // Scanline fill. Shaded as a cylinder across each row; `ny` tilts it to face up (-) or down (+).
  poly(pts, mat, opt = {}) {
    const part = this.partOf(opt);
    const ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
      const sy = y + 0.5, xs = [];
      pts.forEach(([x0, y0], i) => {
        const [x1, y1] = pts[(i + 1) % pts.length];
        if ((y0 <= sy && y1 > sy) || (y1 <= sy && y0 > sy)) xs.push(x0 + ((sy - y0) / (y1 - y0)) * (x1 - x0));
      });
      xs.sort((a, b) => a - b);
      const left = xs[0], right = xs[xs.length - 1];
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) {
          const nx = ((x + 0.5 - left) / (right - left) * 2 - 1) * (opt.round ?? 0.92);
          this.put(x, y, mat, opt.tone ?? toneOf(unit([nx, opt.ny ?? 0, Math.sqrt(1 - nx * nx)])), part);
        }
      }
    }
    return this;
  }
  // Walks a polyline over existing pixels: darken (+) or lighten (-) by `delta`, or set `to` a material and tone.
  line(pts, { delta = 1, to, tone } = {}) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let s = 0; s <= steps; s++) {
        const p = this.px.get(Math.round(y0 + ((y1 - y0) * s) / steps) * W + Math.round(x0 + ((x1 - x0) * s) / steps));
        if (!p) continue;
        if (to) { p.mat = to; p.tone = tone ?? p.tone; } else p.tone = Math.max(0, Math.min(4, p.tone + delta));
      }
    }
    return this;
  }
  // Recolors one material to another inside rows y0..y1, keeping the shading.
  band(y0, y1, from, to) {
    for (const p of this.px.values()) if (p.y >= y0 && p.y <= y1 && p.mat === from) p.mat = to;
    return this;
  }
  finish({ outline = true } = {}) {
    const at = (x, y) => this.px.get(y * W + x);
    const near = (p) => [at(p.x - 1, p.y), at(p.x + 1, p.y), at(p.x, p.y - 1), at(p.x, p.y + 1)];
    const shadowed = [...this.px.values()].filter((p) => near(p).some((q) => q && order.get(q.part) > order.get(p.part)));
    for (const p of shadowed) p.tone = Math.min(4, p.tone + 2);
    if (outline) {
      const edge = [...this.px.values()].filter((p) => near(p).some((q) => !q));
      // Rim light: a lit line just inside the outline on the right, away from the key light.
      const rim = [...this.px.values()].filter((p) => !edge.includes(p) && edge.includes(at(p.x + 1, p.y)) && !edge.includes(at(p.x, p.y - 1)));
      for (const p of rim) p.tone = Math.max(0, Math.min(p.tone, 4) - 3);
      for (const p of edge) p.mat = 'outline';
    }
    const all = [...this.px.values()];
    const x0 = Math.min(...all.map((p) => p.x)), x1 = Math.max(...all.map((p) => p.x));
    const y0 = Math.min(...all.map((p) => p.y)), y1 = Math.max(...all.map((p) => p.y));
    const rows = [];
    for (let y = y0; y <= y1; y++) {
      let row = '';
      for (let x = x0; x <= x1; x++) {
        const p = at(x, y);
        row += !p ? '.' : p.mat === 'outline' ? 'z' : p.mat === 'shadow' ? '~' : KEYS[p.mat][p.tone];
      }
      rows.push(row);
    }
    return { x: x0, y: y0, rows };
  }
}

const shadow = new Layer().ellipse(48, 118, 33, 4, 'shadow', { tone: 0 }).finish({ outline: false });

const board = new Layer()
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

const skis = new Layer();
for (const x of [77, 87]) {
  skis.ellipse(x, 18, 4, 6, 'board', { part: `ski${x}` })
    .poly([[x - 4, 18], [x + 4, 18], [x + 4, 115], [x - 4, 115]], 'board', { part: `ski${x}` })
    .poly([[x - 4, 64], [x + 4, 64], [x + 4, 72], [x - 4, 72]], 'frame', { round: 0.6 })
    .line([[x - 2, 66], [x + 2, 66]], { delta: -2 });
}
skis.band(13, 15, 'board', 'trim').band(36, 39, 'board', 'art').band(96, 97, 'board', 'art');
const skisLayer = skis.finish();

// Both poles in the free hand; the other one holds the skis.
const poleLayer = new Layer();
for (const x of [18, 23]) {
  poleLayer.poly([[x, 62], [x + 3, 62], [x + 3, 67], [x, 67]], 'frame', { round: 0.6 })
    .poly([[x, 78], [x + 3, 78], [x + 3, 116], [x, 116]], 'trim', { round: 0.9 })
    .ellipse(x + 1.5, 110, 3, 1.6, 'frame', { flat: 0.5 });
}
const poles = poleLayer.finish();

const body = new Layer()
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

const head = new Layer()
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
