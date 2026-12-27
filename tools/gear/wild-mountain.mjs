// Season 3 (2028-29): dress like the locals. See first-tracks.mjs for the format.
const FUR = ['#c98d5c', '#8b5434', '#54301f'];
const FOX = ['#ffb066', '#f0702a', '#a83f1f'];
const SNOW = ['#ffffff', '#e6ecff', '#a8b6ea'];
const ICE = ['#8fc4ff', '#4a86e8', '#2a4fa8'];
const GREY = ['#c9c3d9', '#8f88a8', '#5f5878'];

const mirror = (points) => points.map(([x, y]) => [96 - x, y]);
const both = (l, points, mat, opt = {}) => l.poly(points, mat, { ...opt, part: `${opt.part}L` }).poly(mirror(points), mat, { ...opt, part: `${opt.part}R` });
/** Short tufts, so it reads as fur. */
const shag = (l, mat, x0, y0, x1, y1) => {
  for (let y = y0; y < y1; y += 5) for (let x = x0 + (y % 2) * 3; x < x1; x += 6) {
    const p = l.px.get(y * l.W + x);
    if (p?.mat === mat) l.line([[x, y], [x + 1, y + 2]], { delta: 1 }).line([[x + 2, y], [x + 2, y + 1]], { delta: -1 });
  }
  return l;
};

export default {
  id: 'wild-mountain',
  name: 'Wild Mountain',
  description: 'Blend in with the locals.',
  starts_on: '2028-11-15',
  colors: ['teal', 'yellow'],
  migration: '20261227200004_wild_mountain_gear.sql',
  gear: [
    {
      id: 'raccoon-cap', name: 'Raccoon Cap', slot: 'helmet', rarity: 'common', shades: { fur: GREY },
      shell: (l) => {
        l.poly([[64, 14], [73, 18], [77, 30], [75, 42], [69, 44], [66, 32]], 'fur', { part: 'tail', round: 0.8 })
          .pattern('fur', (x, y) => (y % 9 < 4 ? 'frame' : undefined)).ellipse(48, 16, 18, 15, 'fur', { part: 'dome' });
        shag(l, 'fur', 32, 3, 65, 14);
      },
      draw: (l) => shag(l.poly([[30, 13], [66, 13], [67, 24], [61, 25], [59, 20], [37, 20], [35, 25], [29, 24]], 'fur', { part: 'cuff', round: 0.8 }), 'fur', 30, 14, 67, 24),
    },
    {
      id: 'fox-hood', name: 'Fox Hood', slot: 'helmet', rarity: 'rare', shades: { fox: FOX, white: SNOW },
      shell: (l) => {
        both(l, [[28, 16], [26, 0], [43, 6]], 'fox', { part: 'ear' });
        both(l, [[31, 12], [29, 4], [37, 8]], 'frame', { part: 'inner', tone: 2 });
        l.ellipse(48, 19, 19.5, 17, 'fox', { part: 'hood' }).poly([[42, 3], [54, 3], [48, 13]], 'white', { part: 'blaze', tone: 1 });
      },
      draw: (l) => {
        both(l, [[28, 18], [35, 18], [36, 30], [42, 39], [37, 42], [29, 34]], 'fox', { part: 'cheek' });
        both(l, [[33, 29], [36, 30], [42, 39], [38, 41], [32, 35]], 'white', { part: 'ruff' });
      },
    },
    {
      id: 'owl-eyes', name: 'Owl Eyes', slot: 'goggles', rarity: 'common',
      draw: (l) => {
        l.poly([[29, 18], [67, 18], [67, 21], [29, 21]], 'frame', { part: 'strap' });
        for (const x of [39, 57]) l.ellipse(x, 21, 8.5, 8, 'trim', { part: `rim${x}` }).ellipse(x, 21, 6.5, 6, 'goggles', { part: `iris${x}` }).ellipse(x, 21, 3, 3, 'frame', { part: `pupil${x}`, tone: 4 }).line([[x - 2, 19], [x - 1, 19]], { to: 'trim', tone: 0 });
        l.poly([[45.5, 22], [50.5, 22], [48, 28]], 'goggles', { part: 'beak', tone: 3 });
      },
    },
    {
      id: 'yeti-coat', name: 'Yeti Coat', slot: 'jacket', rarity: 'epic', shades: { fluff: SNOW, ice: ICE },
      draw: (l, standard) => {
        standard.jacket(l).band(0, 122, 'stripe', 'jacket').band(0, 122, 'trim', 'jacket').band(0, 122, 'jacket', 'fluff')
          .poly([[36, 47], [47, 45], [49, 45], [60, 47], [58, 57], [54, 74], [42, 74], [38, 57]], 'ice', { part: 'belly', tone: 1 });
        l.line([[37, 55], [42, 57], [48, 55], [54, 57], [59, 55]], { delta: 2 }).line([[48, 46], [48, 73]], { delta: 1 }).line([[42, 62], [54, 62]], { delta: 1 }).line([[42, 68], [54, 68]], { delta: 1 });
        shag(l, 'fluff', 19, 40, 80, 80);
        return l.poly([[32, 31], [64, 31], [68, 37], [61, 43], [35, 43], [28, 37]], 'fluff', { part: 'collar', round: 0.85 });
      },
    },
    {
      id: 'leopard-leggings', name: 'Leopard Leggings', slot: 'pants', rarity: 'common', shades: { gold: ['#ffe09a', '#e8b04a', '#a8742a'] },
      draw: (l, standard) => standard.pants(l).band(0, 122, 'pants', 'gold').pattern('gold', (x, y) => {
        const row = Math.floor(y / 6), dx = ((x + (row % 2) * 4) % 8) - 3.5, dy = (y % 6) - 2.5, d = dx * dx + dy * dy;
        return d < 7 && d > 1.5 && (x + row) % 5 ? 'frame' : undefined;
      }),
    },
    {
      id: 'bear-paws', name: 'Bear Paws', slot: 'mittens', rarity: 'rare', shades: { fur: FUR, pad: ['#ffc2a8', '#e08a78', '#9c5050'] },
      draw: (l) => {
        for (const [x, y, part] of [[24, 74, 'L'], [78, 68, 'R']]) {
          for (const dx of [-5, 0, 5]) l.poly([[x + dx - 1.5, y + 6], [x + dx + 1.5, y + 6], [x + dx, y + 12]], 'trim', { part: `claw${part}${dx}`, tone: 1 });
          l.ellipse(x, y, 8, 8, 'fur', { part: `paw${part}` }).ellipse(x, y + 1, 3.6, 3, 'pad', { part: `pad${part}` });
          for (const dx of [-4, 0, 4]) l.ellipse(x + dx, y - 3.5 + Math.abs(dx) / 3, 1.5, 1.5, 'pad', { part: `toe${part}${dx}` });
        }
      },
    },
    {
      id: 'yeti-feet', name: 'Yeti Feet', slot: 'boots', rarity: 'rare', shades: { fluff: SNOW, ice: ICE },
      draw: (l) => {
        for (const [x, part] of [[36, 'L'], [60, 'R']]) {
          l.poly([[x - 9, 100], [x + 9, 100], [x + 10, 112], [x - 10, 112]], 'fluff', { part: `cuff${part}` });
          for (const dx of [-7.5, -2.5, 2.5, 7.5]) l.ellipse(x + dx, 114, 3.4, 4, 'ice', { part: `toe${part}${dx}` });
        }
        return shag(l, 'fluff', 26, 101, 71, 111);
      },
    },
    {
      id: 'log-rider', name: 'Log Rider', slot: 'board', rarity: 'common', shades: { bark: FUR, wood: ['#ffe0b0', '#e0a868', '#a06a3c'] },
      draw: (l, standard) => {
        standard.board(l).band(0, 122, 'art', 'board').band(0, 122, 'trim', 'board').band(0, 122, 'board', 'bark');
        l.pattern('bark', (x, y) => (x > 76 && x < 90 && Math.abs(Math.sin(x * 1.1 + Math.sin(y * 0.16) * 1.6)) > 0.25 ? 'wood' : undefined));
        for (const [x, y] of [[82, 62], [86, 78]]) l.ellipse(x, y, 3, 4, 'bark', { part: `knot${y}`, tone: 2 }).ellipse(x, y, 1.3, 2, 'bark', { part: `knot${y}`, tone: 4 });
        return l;
      },
      ski: (l, standard) => standard.skis(l).band(0, 122, 'art', 'board').band(0, 122, 'trim', 'board').band(0, 122, 'board', 'bark')
        .pattern('bark', (x, y) => ((x === 76 || x === 77 || x === 86 || x === 87) && y % 11 > 1 ? 'wood' : undefined)),
    },
    {
      id: 'fox-tail', name: 'Fox Tail', slot: 'back', rarity: 'common', shades: { fox: FOX, white: SNOW },
      draw: (l) => shag(l.poly([[40, 76], [30, 88], [18, 92], [8, 84], [5, 70], [9, 58], [2, 64], [0, 80], [5, 96], [18, 104], [34, 100], [46, 86]], 'fox', { part: 'tail', round: 0.8 })
        .poly([[9, 58], [2, 64], [1, 74], [5, 72], [9, 75], [12, 70], [8, 66]], 'white', { part: 'tip' }), 'fox', 2, 74, 42, 102),
    },
    {
      id: 'hawk-wings', name: 'Hawk Wings', slot: 'back', rarity: 'epic', shades: { feather: FUR, pale: ['#fff2dc', '#e8cda8', '#a88a68'] },
      draw: (l) => {
        for (let i = 6; i >= 0; i--) {
          const x = 3 + i * 4.4, y = 14 + i * 3, end = 72 + i * 3 - (i < 2 ? (2 - i) * 9 : 0);
          both(l, [[x + 1, y + 8], [x + 8, y + 10], [x + 7, end - 3], [x + 3, end], [x, end - 5]], i % 2 ? 'feather' : 'pale', { part: `feather${i}`, round: 0.8 });
        }
        both(l, [[6, 12], [14, 14], [40, 38], [40, 54], [24, 48], [8, 32], [3, 20]], 'feather', { part: 'arm' });
      },
    },
    {
      id: 'acorn-necklace', name: 'Acorn Necklace', slot: 'neck', rarity: 'common', shades: { cap: FUR, nut: ['#ffc979', '#d98a3a', '#96522a'] },
      draw: (l) => {
        l.poly([[34, 38], [36, 38], [49, 53], [47, 54]], 'frame', { part: 'cordL' }).poly([[62, 38], [60, 38], [47, 53], [49, 54]], 'frame', { part: 'cordR' });
        for (const [x, y, s] of [[39, 49, 0.7], [57, 49, 0.7], [48, 58, 1]]) l.poly([[x - 5 * s, y], [x + 5 * s, y], [x + 3 * s, y + 7 * s], [x, y + 10 * s], [x - 3 * s, y + 7 * s]], 'nut', { part: `nut${x}` }).ellipse(x, y - 1, 6 * s, 3.2 * s, 'cap', { part: `cap${x}` });
      },
    },
  ],
};
