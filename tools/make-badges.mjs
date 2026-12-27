// Draws the badges as detailed pixel art and writes the migration
// that stores it in badges.art.
//   node tools/make-badges.mjs
// Once that migration is merged, point MIGRATION at a new file name so it applies again.
// Each mountain has its own frame and bird: Blue Mountain a hexagon and a red-tailed
// hawk (its ridge is a hawk migration route), Loon an octagon (like its Octagon
// Lodge) and a loon. Badges for any mountain have a rounded square.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { Layer } from './pixel-layer.mjs';

const require = createRequire(import.meta.url);
const { SHADES, PALETTE: AVATAR, tones } = require('../avatar/avatar.js');

const MIGRATION = '../supabase/migrations/20261226000002_badge_art.sql';
const SIZE = 64;
const MATERIALS = {
  magenta: SHADES.magenta, teal: SHADES.teal, purple: SHADES.purple, yellow: SHADES.yellow, blue: SHADES.blue,
  snow: ['#ffffff', '#e6ecff', '#a8b6ea'],
  dark: ['#46506f', '#262b45', '#17182a'],
  wood: ['#b97a4e', '#8b5434', '#5f3524'],
  stone: ['#c9c3d9', '#8f88a8', '#5f5878'],
  orange: ['#ffb066', '#ff8a3d', '#c9552a'],
  pine: ['#3fae7e', '#1f7a5c', '#12503f'],
  night: ['#5a55a8', '#38327a', '#241f55'],
  // Season badges only.
  red: ['#ff7a6b', '#e0364a', '#96203f'],
  lime: ['#d4ff6a', '#86dc3a', '#3f9a3a'],
  // Fur and antlers (tools/mountain-badges.mjs).
  sand: ['#f7d9a4', '#dba965', '#9c6a3c'],
  fur: ['#94705c', '#654539', '#3b282d'],
};
const LETTERS = 'abcdefghijklmnopqrstuvwxyABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!#$%&()*+,-/:;<=>?@';
const KEYS = {};
const palette = { z: AVATAR.z };
Object.entries(MATERIALS).forEach(([name, shades], i) => {
  KEYS[name] = LETTERS.slice(i * 5, i * 5 + 5);
  tones(shades).forEach((c, t) => { palette[KEYS[name][t]] = c; });
});

// Unearned badges: the same art in dim purple greys.
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const dim = (hex) => {
  const [r, g, b] = rgb(hex);
  const light = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
  const from = rgb(AVATAR.z), to = rgb('#8d88a6');
  return '#' + from.map((c, i) => Math.round(c + (to[i] - c) * light).toString(16).padStart(2, '0')).join('');
};
const locked = Object.fromEntries(Object.entries(palette).map(([k, c]) => [k, dim(c)]));

const layer = () => new Layer({ W: SIZE, H: SIZE, KEYS });
const flat = (tone) => ({ tone });

// Distance from the center, measured so each frame's edge is at 32.
const FRAMES = {
  square: (x, y) => Math.max(x, y, (x + y) * 0.55),
  octagon: (x, y) => Math.max(x, y, (x + y) * 0.7071),
  hexagon: (x, y) => Math.max(x * 1.06, x * 0.42 + y),
  // One per season (tools/seasons.mjs). `sy` is y with its sign, for frames that differ top and bottom.
  circle: (x, y) => Math.hypot(x, y),
  moon: (x, y) => Math.hypot(x, y) * (1.045 - 0.045 * Math.cos(12 * Math.atan2(y, x))),
  shield: (x, y, sy) => Math.max(x * 1.08, y, sy > 0 ? x * 0.62 + sy * 0.98 : 0),
  ticket: (x, y) => Math.max(x, y * 1.12, 64 - Math.hypot(32 - x, y * 1.4) * 5.2, 64 - Math.hypot(33 - x, 29 - y) * 5),
  gem: (x, y, sy) => Math.max(x, y, sy < 0 ? (x + y) * 0.72 : x * 0.72 + sy * 0.86),
  // One per mountain (tools/mountain-badges.mjs).
  humps: (x, y, sy) => Math.max(x, y + (sy < 0 ? (x < 16 ? 9 : 11) * ((x - 16) / 16) ** 2 : 0), sy > 0 ? (x + y) * 0.6 : 0), // a camel's back
  keystone: (x, y, sy) => Math.max(y, sy < -14 ? x : x * 1.1 + (sy + 14) * 0.16), // Pennsylvania's sign
  arch: (x, y, sy) => (sy < 0 ? Math.hypot(x, y) : Math.max(x, y, (x + y) * 0.58)),
  pentagon: (x, y, sy) => Math.max(sy, x * 0.72 - sy * 0.82 + 5.5, x * 0.98 + sy * 0.25),
  claw: (x, y, sy) => Math.hypot(x, y) * (1.09 - 0.09 * Math.abs(1 - 2 * ((((Math.atan2(x, sy) / Math.PI) * 5) % 1 + 1) % 1))), // a burst
  plaque: (x, y) => Math.max(x, y, Math.min(x, y) + 8), // a trail sign with cut corners
};

/** A framed scene: sky bands from top to bottom, then layers from back to front. */
function badge(frame, mat, sky, ...layers) {
  const canvas = Array.from({ length: SIZE }, () => Array(SIZE).fill('.'));
  const dist = (x, y) => FRAMES[frame](Math.abs(x - 31.5), Math.abs(y - 31.5), y - 31.5);
  const each = (fn) => canvas.forEach((row, y) => row.forEach((_, x) => fn(x, y, dist(x, y))));
  each((x, y, d) => {
    if (d > 27) return;
    const at = ((y - 5) / 54) * sky.length;
    // Checkered rows blend one band into the next.
    const i = Math.floor(at) + (at % 1 > 0.72 && (x + y) % 2 ? 1 : 0);
    const [m, tone] = sky[Math.max(0, Math.min(sky.length - 1, i))];
    canvas[y][x] = KEYS[m][tone];
  });
  for (const l of layers) {
    l.rows.forEach((row, ry) => [...row].forEach((c, rx) => {
      if (c !== '.' && dist(l.x + rx, l.y + ry) <= 27) canvas[l.y + ry][l.x + rx] = c;
    }));
  }
  each((x, y, d) => {
    if (d > 32 || d <= 26) return;
    const lit = x + y < 50, low = x + y > 78;
    const tone = d > 30 ? (lit ? 0 : low ? 3 : 1) : d > 28 ? (lit ? 1 : low ? 3 : 2) : lit ? 3 : 4;
    canvas[y][x] = d > 31 || d <= 27 ? 'z' : KEYS[mat][tone];
  });
  return canvas.map((row) => row.join(''));
}

const DUSK = [['purple', 3], ['purple', 2], ['magenta', 3], ['magenta', 2], ['orange', 2], ['orange', 1], ['yellow', 1]];
const DAY = [['blue', 2], ['blue', 2], ['blue', 1], ['teal', 1], ['teal', 0], ['teal', 0]];
const DAWN = [['night', 2], ['purple', 2], ['magenta', 2], ['orange', 2], ['yellow', 2], ['yellow', 1]];

/** A snowy peak: lit left face, shaded right face, rock below a ragged snow line. */
function peak(x, top, half, base, rock = 'purple') {
  const l = layer(), drop = base - top, snow = top + drop * 0.45, w = half * 0.45;
  l.poly([[x, top], [x + half, base], [x - half, base]], rock, { part: 'peak', tone: 2 });
  l.poly([[x, top], [x + half, base], [x + half * 0.2, base], [x + 2, top + drop * 0.5]], rock, { part: 'peak', tone: 3 });
  l.poly([[x, top], [x + w, snow], [x + w * 0.6, snow - 2], [x + w * 0.3, snow + 4], [x, snow - 1],
    [x - w * 0.4, snow + 4], [x - w * 0.7, snow - 1], [x - w, snow]], 'snow', { part: 'peak', tone: 1 });
  l.poly([[x, top], [x + w, snow], [x + w * 0.6, snow - 2], [x + w * 0.3, snow + 4], [x + 1, snow - 4]], 'snow', { part: 'peak', tone: 3 });
  return l.finish();
}

/** Blue Mountain's long, level ridge, one fold behind the other, with its cut trails. */
const ridge = (y) => layer()
  .poly([[0, y + 3], [10, y], [28, y + 1], [44, y - 1], [64, y + 2], [64, 64], [0, 64]], 'blue', flat(2))
  .poly([[0, y + 9], [14, y + 6], [34, y + 8], [52, y + 5], [64, y + 7], [64, 64], [0, 64]], 'blue', flat(3))
  .poly([[0, y + 16], [20, y + 13], [40, y + 15], [64, y + 12], [64, 64], [0, 64]], 'blue', flat(4))
  .poly([[17, y + 1], [20, y + 1], [17, y + 9], [21, y + 18], [15, y + 18], [13, y + 9]], 'snow', flat(1))
  .poly([[30, y + 1], [33, y + 1], [36, y + 9], [33, y + 18], [27, y + 18], [31, y + 9]], 'snow', flat(1))
  .poly([[45, y], [48, y], [47, y + 9], [53, y + 18], [47, y + 18], [43, y + 9]], 'snow', flat(1))
  .finish({ outline: false });

const snowfield = (y) => layer()
  .poly([[0, y + 2], [18, y], [40, y + 1], [64, y - 1], [64, 64], [0, 64]], 'snow', flat(1))
  .poly([[0, y + 8], [24, y + 5], [64, y + 7], [64, 64], [0, 64]], 'snow', flat(2))
  .finish({ outline: false });

function pine(x, top, h) {
  const l = layer().poly([[x - 1, top + h - 3], [x + 2, top + h - 3], [x + 2, top + h], [x - 1, top + h]], 'wood');
  for (let i = 2; i >= 0; i--) {
    const y = top + (i * (h - 3)) / 4, w = h * (0.17 + i * 0.08);
    l.poly([[x + 0.5, y], [x + 0.5 + w, y + h * 0.42], [x + 0.5 - w, y + h * 0.42]], 'pine')
      .line([[x, y + 1], [x - w * 0.5, y + h * 0.22]], { to: 'snow', tone: 1 });
  }
  return l.finish();
}

// Birds are drawn facing left around the head's center; `dir` -1 faces them right.
const flip = (cx, dir) => (pts) => pts.map(([x, y]) => [cx + x * dir, y]);

/** Loon head and neck: black, dagger bill, red eye, striped white collar. */
function loonHead(l, cx, cy, dir, neckTo) {
  const at = flip(cx, dir), p = (pts) => at(pts.map(([x, y]) => [x, cy + y]));
  l.poly(p([[-4, 2], [6, 0], [8, 10], [9, neckTo - cy], [-6, neckTo - cy], [-3, 10]]), 'dark', { part: 'loon' })
    .poly(p([[-5, -3], [-16, 1], [-16, 2], [-5, 3]]), 'stone', { part: 'bill', ny: -0.2 })
    .line(p([[-6, 1], [-15, 1]]), { delta: 2 })
    .ellipse(cx, cy, 7.5, 6, 'dark', { part: 'loon' });
  for (let x = -3; x <= 7; x += 2) l.line(p([[x, 9], [x, 12]]), { to: 'snow', tone: 1 });
  const [[ex, ey]] = p([[-3, -1]]);
  return l.ellipse(ex, ey, 1.6, 1.6, 'magenta', { part: 'eye', tone: 2 }).line([[ex, ey - 1], [ex, ey - 1]], { delta: -2 });
}

/** Red-tailed hawk head: brown cap, pale cheek, hooked yellow beak. */
function hawkHead(l, cx, cy, dir, neckTo) {
  const at = flip(cx, dir), p = (pts) => at(pts.map(([x, y]) => [x, cy + y]));
  l.poly(p([[-5, 2], [7, 0], [11, neckTo - cy], [-8, neckTo - cy]]), 'wood', { part: 'hawk' })
    .poly(p([[-6, 5], [1, 6], [2, neckTo - cy], [-8, neckTo - cy]]), 'snow', { part: 'hawk' })
    .poly(p([[-5, -3], [-10, -2], [-13, 1], [-13, 5], [-10, 3], [-5, 3]]), 'yellow', { part: 'bill' })
    .line(p([[-12, 3], [-12, 4]]), { to: 'dark', tone: 2 })
    .ellipse(cx, cy, 8, 7, 'wood', { part: 'hawk' });
  for (let y = 9; y < neckTo - cy; y += 4) l.line(p([[-5, y], [-5, y + 1]]), { to: 'wood', tone: 2 }).line(p([[-2, y + 2], [-2, y + 3]]), { to: 'wood', tone: 2 });
  const [[ex, ey]] = p([[-3, -1]]);
  return l.ellipse(ex, ey, 1.8, 1.8, 'yellow', { part: 'eye', tone: 1 })
    .line([[ex, ey], [ex, ey]], { to: 'dark', tone: 4 })
    .line(p([[-6, -4], [0, -3]]), { delta: 2 });
}

/** A full mug with foam spilling over. */
function mug(x, y) {
  const hx = x + 18;
  const l = layer()
    .ellipse(hx, y + 13, 6.5, 8, 'snow', { part: 'handle' });
  for (const [k, q] of l.px) if (((q.x + 0.5 - hx) / 3.2) ** 2 + ((q.y + 0.5 - y - 13) / 4.6) ** 2 < 1) l.px.delete(k);
  l.poly([[x, y + 2], [x + 18, y + 2], [x + 18, y + 26], [x, y + 26]], 'yellow', { part: 'mug' });
  for (const gx of [x + 5, x + 9, x + 13]) l.line([[gx, y + 8], [gx, y + 22]], { delta: 1 });
  return l.poly([[x - 1, y + 23], [x + 19, y + 23], [x + 19, y + 27], [x - 1, y + 27]], 'orange', { part: 'foot' })
    .ellipse(x + 3, y + 2, 4.5, 4, 'snow', { part: 'foam' })
    .ellipse(x + 15, y + 2, 4.5, 4, 'snow', { part: 'foam' })
    .ellipse(x + 9, y, 6, 5, 'snow', { part: 'foam' })
    .poly([[x + 1, y + 3], [x + 5, y + 3], [x + 5, y + 10], [x + 1, y + 10]], 'snow', { part: 'foam' })
    .finish();
}

const table = layer().poly([[0, 53], [64, 53], [64, 64], [0, 64]], 'wood', flat(2))
  .line([[0, 54], [63, 54]], { delta: -1 }).line([[0, 57], [63, 57]]).finish({ outline: false });

const cable = (y0, y1) => layer().poly([[0, y0], [64, y1], [64, y1 + 2], [0, y0 + 2]], 'dark', flat(3)).finish({ outline: false });

function loonOnLake() {
  const body = layer()
    .poly([[14, 38], [30, 36], [46, 36], [56, 40], [50, 49], [18, 49], [13, 44]], 'dark', { part: 'body', ny: -0.35 })
    .poly([[13, 40], [21, 42], [30, 46], [44, 49], [18, 49], [13, 45]], 'snow', { part: 'body', tone: 1 });
  // The checkered back.
  for (let y = 38; y <= 44; y += 2) for (let x = 27 + (y % 4); x <= 51; x += 4) body.line([[x, y], [x + 1, y]], { to: 'snow', tone: 1 });
  loonHead(body, 23, 23, 1, 41);
  const lake = layer().poly([[0, 41], [64, 41], [64, 64], [0, 64]], 'blue', flat(3));
  for (const [x, y, w] of [[8, 44, 5], [48, 43, 10], [10, 55, 12], [30, 57, 16], [46, 53, 9], [24, 54, 8]]) lake.line([[x, y], [x + w, y]], { delta: -2 });
  const wake = layer().poly([[10, 48], [56, 48], [52, 51], [14, 51]], 'teal', flat(1)).line([[18, 50], [46, 50]], { delta: 1 }).finish({ outline: false });
  return [peak(47, 17, 24, 43), peak(16, 26, 18, 43), lake.finish({ outline: false }), body.finish(), wake];
}

function gondola() {
  const cabin = layer()
    .poly([[30, 12], [34, 12], [34, 24], [30, 24]], 'stone', { part: 'arm' })
    .poly([[25, 9], [39, 9], [39, 13], [25, 13]], 'stone', { part: 'grip' })
    .poly([[19, 22], [45, 22], [49, 27], [49, 47], [45, 52], [19, 52], [15, 47], [15, 27]], 'magenta', { part: 'cabin' })
    .poly([[18, 27], [46, 27], [46, 41], [18, 41]], 'dark', { part: 'glass', tone: 4 })
    .poly([[19, 28], [45, 28], [45, 41], [19, 41]], 'teal', { part: 'glass', tone: 1 })
    .line([[16, 45], [48, 45]], { to: 'snow', tone: 1 }).line([[16, 46], [48, 46]], { to: 'snow', tone: 2 });
  const rider = loonHead(layer(), 34, 33, 1, 41).finish();
  const shine = layer().poly([[24, 28], [27, 28], [21, 34], [19, 34]], 'snow', flat(0)).finish({ outline: false });
  const sill = layer().poly([[15, 41], [49, 41], [49, 44], [15, 44]], 'magenta').finish();
  return [peak(18, 25, 22, 62), peak(48, 20, 24, 62), cable(13, 9), cabin.finish(), rider, shine, sill];
}

function hearth() {
  const l = layer();
  // Stone chimney with a fire behind the bar.
  for (let y = 6; y < 54; y += 6) for (let x = (y % 12) - 6; x < 64; x += 12) l.poly([[x, y], [x + 11, y], [x + 11, y + 5], [x, y + 5]], 'stone', flat(3)).line([[x, y], [x + 9, y]], { delta: -1 });
  l.finish({ outline: false });
  const wall = l.finish({ outline: false });
  const fire = layer().ellipse(32, 38, 17, 17, 'dark', { tone: 4 })
    .poly([[18, 53], [20, 38], [25, 44], [29, 27], [35, 40], [40, 31], [46, 53]], 'orange', flat(2))
    .poly([[22, 53], [25, 45], [28, 48], [31, 36], [36, 47], [39, 42], [42, 53]], 'yellow', flat(1)).finish();
  return [wall, fire];
}

function lodge() {
  const l = layer()
    .poly([[43, 26], [48, 26], [48, 36], [43, 36]], 'stone', { part: 'chimney' })
    .poly([[14, 38], [51, 38], [51, 54], [14, 54]], 'wood', { part: 'wall', round: 0.6 });
  for (let y = 41; y < 54; y += 3) l.line([[14, y], [50, y]]);
  l.poly([[32, 25], [56, 41], [53, 43], [32, 31], [11, 43], [8, 41]], 'snow', { part: 'roof', ny: -0.4 })
    .poly([[32, 31], [47, 40], [17, 40]], 'wood', { part: 'gable', tone: 1 })
    .poly([[28, 44], [37, 44], [37, 54], [28, 54]], 'dark', { part: 'door' })
    .line([[32, 45], [32, 53]], { delta: 1 });
  for (const x of [18, 41]) l.poly([[x, 43], [x + 6, 43], [x + 6, 49], [x, 49]], 'yellow', { part: `win${x}`, tone: 1 }).line([[x + 3, 43], [x + 3, 48]], { delta: 2 }).line([[x, 46], [x + 5, 46]], { delta: 2 });
  return l.poly([[29, 33], [36, 33], [36, 38], [29, 38]], 'yellow', { part: 'loft', tone: 1 }).finish();
}

/** A hawk soaring toward us; `s` is the scale, 1 is about 48 pixels across. */
function hawk(cx, cy, s) {
  const l = layer(), both = (pts) => [1, -1].map((d) => pts.map(([x, y]) => [cx + x * s * d, cy + y * s]));
  const part = (i) => (i ? 'wingR' : 'wingL');
  // Tail fan first, then wings with fingered tips, then the body.
  l.poly([[-2, 5], [2, 5], [8, 13], [4, 15.5], [-4, 15.5], [-8, 13]].map(([x, y]) => [cx + x * s, cy + y * s]), 'orange', { part: 'tail', round: 0.5 });
  l.line([[cx - 7 * s, cy + 13 * s], [cx + 7 * s, cy + 13 * s]], { to: 'wood', tone: 3 });
  for (const x of [-4, 0, 4]) l.line([[cx + x * 0.4 * s, cy + 8 * s], [cx + x * s, cy + 15 * s]], { delta: 1 });
  both([[2, -3], [10, -8], [19, -8], [24, -3], [21, -3], [24, 1], [20, 0], [22, 4], [17, 3], [12, 6], [3, 6]]).forEach((w, i) => l.poly(w, 'wood', { part: part(i), ny: -0.2 }));
  both([[4, 0], [11, -3], [18, -3], [19, 1], [16, 1], [12, 4], [4, 4]]).forEach((w, i) => l.poly(w, 'snow', { part: part(i), tone: 2 }));
  for (const x of [7, 11, 15]) both([[x, 0], [x - 1, 4]]).forEach((w) => l.line(w, { to: 'wood', tone: 2 }));
  l.ellipse(cx, cy + 2 * s, 4.5 * s, 7 * s, 'snow', { part: 'chest' })
    .line([[cx - 3 * s, cy + 4 * s], [cx + 3 * s, cy + 4 * s]], { to: 'wood', tone: 2 })
    .ellipse(cx, cy - 5 * s, 3.8 * s, 3.8 * s, 'wood', { part: 'head' });
  if (s > 0.7) {
    l.poly([[cx - 1.5, cy - 5], [cx + 1.5, cy - 5], [cx, cy - 1]], 'yellow', { part: 'beak', tone: 1 });
    for (const x of [cx - 3, cx + 2]) l.line([[x, cy - 6], [x, cy - 6]], { to: 'yellow', tone: 1 });
  }
  return l.finish();
}

function window() {
  const l = layer();
  for (const x of [5, 30, 55]) l.poly([[x, 5], [x + 4, 5], [x + 4, 54], [x, 54]], 'wood', { part: `post${x}` });
  return l.poly([[4, 18], [60, 18], [60, 21], [4, 21]], 'wood', { part: 'rail', ny: -0.2 }).finish();
}

function chairlift() {
  const l = layer()
    .poly([[30, 9], [34, 9], [34, 24], [30, 24]], 'stone', { part: 'arm' })
    .poly([[27, 7], [37, 7], [37, 11], [27, 11]], 'stone', { part: 'grip' })
    .poly([[14, 22], [50, 22], [50, 25], [14, 25]], 'stone', { part: 'bar', ny: -0.3 })
    .poly([[14, 22], [17, 22], [17, 44], [14, 44]], 'stone', { part: 'side' })
    .poly([[47, 22], [50, 22], [50, 44], [47, 44]], 'stone', { part: 'side2' })
    .poly([[17, 30], [47, 30], [47, 41], [17, 41]], 'purple', { part: 'back' })
    .poly([[14, 41], [50, 41], [50, 45], [14, 45]], 'magenta', { part: 'seat', ny: -0.3 })
    // The rider: the default avatar's colors.
    .poly([[25, 44], [32, 44], [32, 51], [25, 51]], 'purple', { part: 'legL' })
    .poly([[32, 44], [39, 44], [39, 51], [32, 51]], 'purple', { part: 'legR' })
    .poly([[25, 31], [39, 31], [40, 44], [24, 44]], 'blue', { part: 'coat' })
    .line([[25, 37], [39, 37]], { to: 'teal', tone: 1 }).line([[25, 38], [39, 38]], { to: 'teal', tone: 2 })
    .line([[32, 32], [32, 43]], { delta: 1 })
    .ellipse(32, 28.5, 5, 5, 'wood', { part: 'face', tone: 0 })
    .ellipse(32, 24.5, 7, 6, 'magenta', { part: 'helmet' })
    .poly([[25, 24], [39, 24], [39, 28], [25, 28]], 'teal', { part: 'lens' })
    .poly([[16, 50], [48, 50], [51, 52], [48, 54], [16, 54], [13, 52]], 'yellow', { part: 'board', ny: -0.2 });
  return [peak(14, 28, 20, 64), peak(50, 24, 24, 64), snowfield(54), cable(10, 8), l.finish()];
}

function sunrise() {
  const rays = layer();
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1 + i / 8), b = 0.09;
    rays.poly([[32, 40], [32 + 40 * Math.cos(a - b), 40 + 40 * Math.sin(a - b)], [32 + 40 * Math.cos(a + b), 40 + 40 * Math.sin(a + b)]], 'yellow', flat(1));
  }
  const slope = layer().poly([[0, 48], [22, 45], [64, 47], [64, 64], [0, 64]], 'snow', flat(1));
  // Fresh corduroy, fanning out toward the viewer.
  for (let x = -40; x <= 104; x += 6) slope.line([[32 + (x - 32) * 0.4, 45], [x, 63]], { delta: 2 });
  return [rays.finish({ outline: false }), layer().ellipse(32, 40, 15, 15, 'yellow').finish(),
    peak(8, 32, 20, 52), peak(56, 30, 22, 52), slope.finish({ outline: false })];
}

function star() {
  const l = layer(), pt = (r, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; return [32 + r * Math.cos(a), 30 + r * Math.sin(a)]; };
  // Ten facets, lit from the upper left like cut metal.
  for (let i = 0; i < 10; i++) {
    const tip = i % 2 === 0;
    l.poly([[32, 30], pt(tip ? 21 : 9.5, i), pt(tip ? 9.5 : 21, i + 1)], 'yellow', { part: 'star', tone: [2, 3, 3, 4, 2, 4, 3, 1, 1, 0][i] });
  }
  // One pip for each of the five days.
  const pips = layer();
  for (let i = 0; i < 5; i++) pips.ellipse(16.5 + i * 7.75, 52, 2.8, 2.8, 'magenta', { part: `pip${i}` });
  return [l.finish(), pips.finish()];
}

const art = {
  chair: badge('square', 'magenta', DAY, ...chairlift()),
  sun: badge('square', 'orange', DAWN, ...sunrise()),
  star: badge('square', 'purple', [['night', 3], ['night', 2], ['purple', 3], ['purple', 2]], ...star()),
  pine: badge('square', 'yellow', DUSK, peak(12, 24, 20, 50, 'blue'), peak(52, 24, 20, 50), pine(31, 8, 42), snowfield(47),
    hawkHead(layer(), 17, 36, -1, 64).finish(), loonHead(layer(), 48, 36, 1, 64).finish()),
  'blue-base': badge('hexagon', 'blue', DAY, ridge(24), hawk(32, 15, 0.45), pine(12, 28, 24), pine(53, 30, 22), snowfield(52), lodge()),
  'blue-summit': badge('hexagon', 'blue', DUSK, ridge(40), hawk(32, 26, 1), snowfield(56)),
  'blue-apres': badge('hexagon', 'blue', DUSK, ridge(30), window(), table, mug(32, 27), hawkHead(layer(), 18, 30, -1, 53).finish()),
  'loon-base': badge('octagon', 'teal', DUSK, ...loonOnLake()),
  'loon-summit': badge('octagon', 'teal', DAY, ...gondola()),
  'loon-apres': badge('octagon', 'teal', [['stone', 4]], ...hearth(), table, mug(32, 27), loonHead(layer(), 18, 28, -1, 53).finish()),
};

// Each badge carries its own colors, so new art can use new ones without an app build.
const used = (colors, rows) => Object.fromEntries(Object.entries(colors).filter(([k]) => rows.some((r) => r.includes(k))));
/** The badges.art column for one badge. */
export const toArt = (rows) => ({ rows, palette: used(palette, rows), locked: used(locked, rows) });
export { badge, cable, DAWN, DAY, DUSK, flat, hawk, hawkHead, layer, loonHead, mug, peak, pine, ridge, snowfield };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const stored = Object.fromEntries(Object.entries(art).map(([sprite, rows]) => [sprite, toArt(rows)]));
  writeFileSync(new URL('../demo/badges.json', import.meta.url), `${JSON.stringify(stored)}\n`); // the browser demo has no database
  const values = Object.entries(stored).map(([sprite, badge]) => `('${sprite}', '${JSON.stringify(badge)}'::jsonb)`);
  writeFileSync(new URL(MIGRATION, import.meta.url), `-- Generated by tools/make-badges.mjs.
update public.badges b set art = v.art from (values
${values.join(',\n')}
) as v(sprite, art) where b.sprite = v.sprite;
`);
  console.log('wrote', Object.keys(art).join(', '));
}
