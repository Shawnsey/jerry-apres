// Season 4 (2029-30): loud, proud and rewound. See first-tracks.mjs for the format.
const GOLD = ['#ffe58a', '#f2b632', '#a8691c'];
const STEEL = ['#eef2ff', '#aab4cf', '#626c8c'];
const LEATHER = ['#6a6788', '#322f4a', '#1a1828'];
const PINK = ['#ffb0dc', '#ff4fa8', '#b0287a'];
const CYAN = ['#b8fff4', '#2ee6d6', '#1a8f9c'];
const HAIR = ['#c98d5c', '#7a4428', '#452418'];

const mirror = (points) => points.map(([x, y]) => [96 - x, y]);
const both = (l, points, mat, opt = {}) => l.poly(points, mat, { ...opt, part: `${opt.part}L` }).poly(mirror(points), mat, { ...opt, part: `${opt.part}R` });
const zigzag = (x, period, height) => Math.abs((x % period) - period / 2) * (height / (period / 2));

export default {
  id: 'retro-rewind',
  name: 'Retro Rewind',
  description: 'Loud colors, straight from the attic.',
  starts_on: '2029-11-15',
  colors: ['magenta', 'teal'],
  migration: '20261227200005_retro_rewind_gear.sql',
  gear: [
    {
      id: 'mullet-and-band', name: 'Mullet & Sweatband', slot: 'helmet', rarity: 'common', shades: { hair: HAIR },
      shell: (l) => {
        l.poly([[29, 14], [67, 14], [71, 34], [67, 43], [60, 38], [36, 38], [29, 43], [25, 34]], 'hair', { part: 'back' }).ellipse(48, 15, 18, 13.5, 'hair', { part: 'top' });
        for (const [x, d] of [[34, -3], [40, -2], [46, -1], [52, 1], [58, 2]]) l.line([[x + 1, 3], [x + d, 11]], { delta: 1 });
        for (const x of [28, 33, 63, 68]) l.line([[x, 24], [x, 38]], { delta: 1 });
        l.poly([[30, 9], [66, 9], [67, 15], [29, 15]], 'helmet', { part: 'band', round: 0.85 }).line([[31, 12], [65, 12]], { to: 'trim', tone: 1 });
      },
      draw: (l) => both(l, [[29, 20], [34, 20], [35, 31], [30, 32]], 'hair', { part: 'burn' }),
    },
    {
      id: 'mohawk-lid', name: 'Mohawk Lid', slot: 'helmet', rarity: 'rare', shades: { hawk: ['#eaff9a', '#a8f03c', '#4fa83a'] },
      shell: (l) => {
        l.ellipse(48, 21, 17.5, 13, 'helmet', { part: 'dome' });
        for (const [x, h] of [[41, 5], [55, 5], [44, 2], [52, 2], [48, 0]]) l.poly([[x - 3, 13], [x - 1.5, h], [x + 1.5, h], [x + 3, 13]], 'hawk', { part: `spike${x}` });
      },
      draw: (l, standard) => standard.helmet(l),
    },
    {
      id: '3d-glasses', name: '3-D Glasses', slot: 'goggles', rarity: 'common', shades: { red: ['#ff9a8a', '#ff3b4e', '#b01f45'], blue: ['#9adfff', '#2e9cf0', '#1a5cb0'] },
      draw: (l) => l.poly([[29, 15], [67, 15], [67, 27], [51, 27], [48, 23], [45, 27], [29, 27]], 'trim', { part: 'card', round: 0.4 })
        .poly([[33, 18], [45, 18], [44, 24], [33, 24]], 'red', { part: 'left', round: 0.5 }).poly([[51, 18], [63, 18], [63, 24], [52, 24]], 'blue', { part: 'right', round: 0.5 })
        .line([[35, 22], [38, 19]], { delta: -2 }).line([[54, 22], [57, 19]], { delta: -2 }),
    },
    {
      id: 'neon-windbreaker', name: 'Neon Windbreaker', slot: 'jacket', rarity: 'common', shades: { pink: PINK, cyan: CYAN },
      draw: (l, standard) => standard.jacket(l).band(0, 122, 'stripe', 'jacket').pattern('jacket', (x, y) => {
        const d = y - zigzag(x, 12, 6);
        return d < 46 ? 'pink' : d < 50 ? 'trim' : d < 57 ? 'cyan' : d < 59 ? 'frame' : undefined;
      }),
    },
    {
      id: 'arcade-leather', name: 'Arcade Leather', slot: 'jacket', rarity: 'epic', shades: { leather: LEATHER, steel: STEEL, pink: PINK },
      draw: (l, standard) => {
        standard.jacket(l).band(0, 122, 'stripe', 'jacket').band(0, 122, 'jacket', 'leather').band(0, 122, 'trim', 'steel');
        both(l, [[33, 38], [42, 38], [47, 52], [40, 55], [33, 46]], 'leather', { part: 'lapel', tone: 1 });
        for (const [x, y] of [[36, 45], [39, 50], [60, 45], [57, 50], [27, 43], [29, 46], [69, 43], [67, 46]]) l.ellipse(x, y, 1, 1, 'steel', { part: `stud${x}`, tone: 0 });
        // One life left.
        ['.##.##..', '#######.', '#######.', '.#####..', '..###...', '...#....'].forEach((row, j) => [...row].forEach((c, i) => c === '#' && l.line([[53 + i, 60 + j], [53 + i, 60 + j]], { to: 'pink', tone: 1 })));
        return l.line([[30, 68], [38, 64]], { to: 'steel', tone: 1 });
      },
    },
    {
      id: 'acid-wash', name: 'Acid Wash Jeans', slot: 'pants', rarity: 'common', shades: { denim: ['#a8d0f0', '#5a8ac8', '#345488'], pale: ['#ffffff', '#cfe4f8', '#8fb0d8'] },
      draw: (l, standard) => standard.pants(l).band(0, 122, 'pants', 'denim')
        .pattern('denim', (x, y) => (Math.sin(x * 0.9 + y * 0.35) + Math.sin(y * 0.8 - x * 0.3) + Math.sin((x + y) * 1.7) > 0.9 ? 'pale' : undefined)),
    },
    {
      id: 'wrist-arcade', name: 'Wrist Arcade', slot: 'mittens', rarity: 'rare', shades: { shell: STEEL, red: ['#ff9a8a', '#ff3b4e', '#b01f45'], glow: ['#eaff9a', '#a8f03c', '#4fa83a'] },
      draw: (l, standard) => {
        standard.mittens(l).band(0, 122, 'mittens', 'frame');
        for (const [x, y, part] of [[25, 68, 'L'], [77, 61, 'R']]) {
          l.poly([[x - 6, y - 6], [x + 6, y - 6], [x + 6, y + 6], [x - 6, y + 6]], 'shell', { part: `pad${part}`, round: 0.6 })
            .poly([[x - 4, y - 4], [x + 4, y - 4], [x + 4, y], [x - 4, y]], 'frame', { part: `screen${part}`, tone: 3 }).line([[x - 3, y - 2], [x + 1, y - 2]], { to: 'glow', tone: 0 })
            .line([[x - 3, y + 3], [x - 2, y + 3]], { to: 'red', tone: 1 }).line([[x + 2, y + 3], [x + 3, y + 3]], { to: 'glow', tone: 1 });
        }
        return l;
      },
    },
    {
      id: 'roller-skates', name: 'Roller Skates', slot: 'boots', rarity: 'rare', shades: { wheel: ['#ffc979', '#ff8a3d', '#c9552a'], steel: STEEL },
      draw: (l) => {
        for (const [x0, x1, part] of [[28, 46, 'L'], [50, 68, 'R']]) {
          l.poly([[x0 + 2, 99], [x1 - 1, 99], [x1, 106], [x1 + 1, 112], [x0 - 1, 112], [x0, 106]], 'boots', { part: `boot${part}` })
            .poly([[x0 - 1, 111], [x1 + 1, 111], [x1 + 1, 114], [x0 - 1, 114]], 'steel', { part: `plate${part}` });
          for (const x of [x0 + 3, x1 - 3]) l.ellipse(x, 115.5, 3.4, 3.4, 'wheel', { part: `wheel${part}${x}` }).line([[x, 115], [x, 115]], { to: 'steel', tone: 1 });
          for (const y of [102, 105, 108]) l.line([[x0 + 6, y], [x1 - 6, y]], { to: 'trim', tone: 0 });
        }
      },
    },
    {
      id: 'mixtape-deck', name: 'Mixtape Deck', slot: 'board', rarity: 'rare', shades: { pink: PINK, cyan: CYAN, shell: LEATHER },
      draw: (l, standard) => standard.board(l).band(0, 122, 'art', 'board').pattern('board', (x, y) => {
        const d = y - zigzag(x - 74, 9, 7);
        return d > 100 || d < 24 ? undefined : Math.floor(d / 5) % 4 === 0 ? 'pink' : Math.floor(d / 5) % 4 === 2 ? 'cyan' : undefined;
      }).poly([[75, 52], [91, 52], [91, 78], [75, 78]], 'shell', { part: 'tape', round: 0.5 }).poly([[77, 54], [86, 54], [86, 76], [77, 76]], 'trim', { part: 'label', round: 0.3 })
        .ellipse(82, 60, 2.4, 2.4, 'shell', { part: 'reel1', tone: 2 }).ellipse(82, 70, 2.4, 2.4, 'shell', { part: 'reel2', tone: 2 }),
      ski: (l, standard) => standard.skis(l).band(0, 122, 'art', 'board').pattern('board', (x, y) => {
        const d = Math.floor((y - zigzag(x - 73, 5, 4)) / 5) % 4;
        return y < 24 || y > 108 ? undefined : d === 0 ? 'pink' : d === 2 ? 'cyan' : undefined;
      }),
    },
    {
      id: 'shoulder-boombox', name: 'Shoulder Boombox', slot: 'back', rarity: 'epic', shades: { shell: STEEL, pink: PINK, dark: LEATHER },
      draw: (l) => {
        l.poly([[4, 10], [30, 10], [30, 13], [4, 13]], 'dark', { part: 'handle' }).poly([[4, 10], [7, 10], [7, 18], [4, 18]], 'dark', { part: 'handleL' })
          .poly([[0, 16], [38, 16], [38, 39], [0, 39]], 'shell', { part: 'box', round: 0.6 });
        for (const x of [7, 26]) l.ellipse(x, 29, 6.5, 7, 'dark', { part: `speaker${x}` }).ellipse(x, 29, 3, 3, 'pink', { part: `cone${x}` });
        l.poly([[12.5, 25], [20.5, 25], [20.5, 33], [12.5, 33]], 'pink', { part: 'deck', round: 0.4 }).line([[14, 29], [18, 29]], { to: 'dark', tone: 2 });
        for (const x of [3, 7, 11, 15, 19, 23]) l.line([[x, 19], [x + 1, 19]], { to: x % 8 === 3 ? 'pink' : 'dark', tone: 1 });
      },
    },
    {
      id: 'big-gold-chain', name: 'Big Gold Chain', slot: 'neck', rarity: 'common', shades: { gold: GOLD },
      draw: (l) => {
        [[34, 40], [35, 46], [38, 51], [42, 55], [54, 55], [58, 51], [61, 46], [62, 40]].forEach(([x, y], i) => l.ellipse(x, y, 3, 3.2, 'gold', { part: `link${i}` }).line([[x, y], [x, y]], { delta: 3 }));
        return l.poly([[42, 55], [54, 55], [57, 61], [48, 71], [39, 61]], 'gold', { part: 'pendant' }).line([[44, 60], [48, 57], [52, 60], [48, 66], [44, 60]], { delta: 2 });
      },
    },
  ],
};
