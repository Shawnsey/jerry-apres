// The first gear pack, and the worked example for the next ones.
//
// Pack: id, name, description, colors (two names from SHADES, for the wrapper),
// migration (the file to write) and starts_on: the day it takes over as the pack
// badges give. Leave starts_on out for a pack only given by badges whose pack_id names it.
//
// Piece: id (never reuse or rename one, riders own it), name, slot, rarity
// ('common', 'rare', 'epic'), and
//   draw(l, standard)  draws it on `l`, the rider's 96x123 canvas (shapes in
//                      ../pixel-layer.mjs). It replaces the standard piece, which
//                      standard.jacket(l) and so on draws if you want to build on it.
//   shell(l, standard) helmets only: what goes behind the face. draw goes in front.
//   ski(l, standard)   boards only: the pair of skis. Without it skiers carry the same board.
//   shades             its own materials, each [lit, base, shaded].
//   uses               other slots' materials it draws with, such as 'skin'.
// Materials: the slot's own name ('jacket') follows the color the rider picked, so use
// it for the main part where you can. Also 'frame' (black), 'trim' (white), 'stripe' and
// 'art' (accents that contrast with the jacket and the board). 'back' and 'neck' have none.
// Where things are: face x 35-61 y 21-40, goggles y 14-28, torso x 25-71 y 36-81,
// mittens at 25,73 and 77,67, legs y 70-106, boots y 105-117, board x 74-92.
const GOLD = ['#ffe58a', '#f2b632', '#a8691c'];
const STEEL = ['#eef2ff', '#aab4cf', '#626c8c'];
const FUR = ['#c98d5c', '#8b5434', '#54301f'];
const RED = ['#ff8a70', '#e5402f', '#8f1f2b'];

const mirror = (points) => points.map(([x, y]) => [96 - x, y]);
const both = (l, points, mat, opt = {}) => l.poly(points, mat, { ...opt, part: `${opt.part}L` }).poly(mirror(points), mat, { ...opt, part: `${opt.part}R` });
const plainJacket = (l, standard) => standard.jacket(l).band(0, 122, 'stripe', 'jacket');

const flames = (l, x0, x1, base, height) => {
  const wide = (x1 - x0) / 3;
  for (let i = 0; i < 3; i++) {
    const x = x0 + i * wide, tall = height * [0.8, 1, 0.65][i];
    l.pattern('board', (px, py) => {
      const t = (base - py) / tall, half = (wide / 2) * (1 - t);
      const sway = Math.sin(t * 5 + i) * wide * 0.18 * t;
      const off = Math.abs(px + 0.5 - (x + wide / 2 + sway));
      if (py > base) return py > base + 5 ? 'gold' : 'red';
      if (t > 1 || off > half + 0.6) return undefined;
      return off < half * 0.45 && t < 0.6 ? 'gold' : 'red';
    });
  }
  return l;
};

export default {
  id: 'first-tracks',
  name: 'First Tracks',
  description: 'The gear every crew starts with.',
  starts_on: '2026-11-15',
  colors: ['blue', 'magenta'],
  migration: '20261227100002_first_tracks_gear.sql',
  gear: [
    {
      id: 'pom-beanie', name: 'Pom Beanie', slot: 'helmet', rarity: 'common',
      shell: (l) => {
        l.ellipse(48, 5, 6, 5, 'trim', { part: 'pom' })
          .line([[45, 3], [47, 5]]).line([[50, 2], [50, 5]]).line([[46, 8], [49, 7]])
          .ellipse(48, 20, 17, 13.5, 'helmet', { part: 'knit' });
        for (let x = 34; x <= 62; x += 4) l.line([[48 + (x - 48) * 0.5, 8], [x, 18]], { delta: 1 });
      },
      draw: (l) => {
        l.poly([[31, 14], [65, 14], [66, 27], [61, 28], [60, 22], [36, 22], [35, 28], [30, 27]], 'helmet', { part: 'cuff', round: 0.8 });
        for (let x = 32; x <= 64; x += 3) l.line([[x, 14], [x, 27]], { delta: 1 });
      },
    },
    {
      id: 'moose-antlers', name: 'Moose Antlers', slot: 'helmet', rarity: 'rare', shades: { fur: FUR },
      shell: (l, standard) => {
        both(l, [[34, 13], [25, 14], [14, 16], [6, 12], [2, 3], [7, 7], [8, 1], [13, 7], [16, 1], [19, 8], [24, 3], [25, 9], [35, 8]], 'fur', { part: 'antler', round: 0.7, ny: -0.2 });
        l.line([[12, 12], [30, 11]], { delta: 1 }).line([[84, 12], [66, 11]], { delta: 1 });
        standard.shell(l);
      },
      draw: (l, standard) => standard.helmet(l),
    },
    {
      id: 'viking-helm', name: 'Viking Helm', slot: 'helmet', rarity: 'epic', shades: { steel: STEEL, gold: GOLD },
      shell: (l) => {
        both(l, [[34, 18], [22, 18], [13, 13], [9, 1], [16, 8], [24, 10], [34, 9]], 'trim', { part: 'horn', round: 0.8, ny: -0.1 });
        both(l, [[34, 8], [34, 19], [28, 19], [28, 8]], 'gold', { part: 'collar' });
        l.ellipse(48, 17, 17.5, 16, 'steel', { part: 'dome' })
          .poly([[45, 1], [51, 1], [51, 16], [45, 16]], 'gold', { part: 'ridge' })
          .line([[38, 7], [36, 12]], { delta: -1 });
      },
      draw: (l) => {
        both(l, [[29, 18], [36, 18], [37, 30], [33, 35], [29, 29]], 'steel', { part: 'cheek' });
        l.poly([[30, 11], [66, 11], [67, 17], [29, 17]], 'gold', { part: 'band', round: 0.8 });
        for (const x of [34, 41, 48, 55, 62]) l.line([[x, 13], [x, 13]], { delta: -2 }).line([[x, 14], [x, 14]], { delta: 2 });
      },
    },
    {
      id: 'shutter-shades', name: 'Shutter Shades', slot: 'goggles', rarity: 'common',
      draw: (l) => {
        l.poly([[29, 18], [67, 18], [67, 20], [29, 20]], 'frame', { part: 'arms' })
          .poly([[31, 16], [47, 16], [46, 27], [34, 27]], 'goggles', { part: 'left', round: 0.6 })
          .poly([[49, 16], [65, 16], [62, 27], [50, 27]], 'goggles', { part: 'right', round: 0.6 })
          .poly([[45, 17], [51, 17], [51, 20], [45, 20]], 'goggles', { part: 'bridge' });
        for (const y of [19, 22, 25]) l.line([[34, y], [45, y]], { to: 'frame', tone: 2 }).line([[51, y], [62, y]], { to: 'frame', tone: 2 });
      },
    },
    {
      id: 'laser-visor', name: 'Laser Visor', slot: 'goggles', rarity: 'rare', shades: { steel: STEEL, laser: RED },
      draw: (l) => l
        .poly([[29, 15], [67, 15], [67, 25], [60, 27], [36, 27], [29, 25]], 'steel', { part: 'visor', round: 0.85 })
        .poly([[33, 18], [63, 18], [63, 23], [33, 23]], 'laser', { part: 'beam', round: 0.5 })
        .line([[35, 20], [61, 20]], { delta: -1 }).line([[42, 20], [54, 20]], { delta: -1 }).line([[46, 21], [50, 21]], { delta: -2 }),
    },
    {
      id: 'lodge-flannel', name: 'Lodge Flannel', slot: 'jacket', rarity: 'common',
      draw: (l, standard) => plainJacket(l, standard)
        .pattern('jacket', (x, y) => {
          const across = x % 10 < 4, down = y % 10 < 4;
          return across && down ? 'frame' : (across || down) && (x + y) % 2 ? 'frame' : x % 10 === 7 || y % 10 === 7 ? 'trim' : undefined;
        }),
    },
    {
      id: 'marshmallow-puffer', name: 'Marshmallow Puffer', slot: 'jacket', rarity: 'common',
      draw: (l) => {
        for (const y of [73, 64, 55, 46, 37]) l.poly([[27, y - 1], [69, y - 1], [72, y + 4], [69, y + 9], [27, y + 9], [24, y + 4]], 'jacket', { part: `roll${y}`, round: 0.9 });
        for (const [y, xl, xr] of [[58, 23.5, 75], [49, 23.5, 72], [41, 26, 69]]) {
          l.ellipse(xl, y + 3, 7, 6, 'jacket', { part: `left${y}` }).ellipse(xr, y + 1, 6.5, 6, 'jacket', { part: `right${y}` });
        }
        l.line([[48, 38], [48, 81]], { to: 'trim', tone: 2 })
          .poly([[32, 31], [64, 31], [67, 37], [62, 42], [34, 42], [29, 37]], 'jacket', { part: 'collar', round: 0.85 });
      },
    },
    {
      id: 'slope-tuxedo', name: 'Slope Tuxedo', slot: 'jacket', rarity: 'epic', shades: { cloth: ['#5a5878', '#2f2c47', '#1d1a30'], bow: RED },
      draw: (l, standard) => {
        plainJacket(l, standard).band(0, 122, 'jacket', 'cloth')
          .poly([[38, 38], [58, 38], [48, 68]], 'trim', { part: 'shirt', round: 0.4 })
          .poly([[33, 37], [39, 37], [48, 66], [45, 68], [34, 48]], 'cloth', { part: 'lapelL', tone: 1 })
          .poly([[63, 37], [57, 37], [48, 66], [51, 68], [62, 48]], 'cloth', { part: 'lapelR', tone: 2 })
          .line([[48, 67], [48, 80]], { to: 'cloth', tone: 4 })
          .poly([[40, 40], [47, 43], [47, 45], [40, 48]], 'bow', { part: 'bowL' })
          .poly([[56, 40], [49, 43], [49, 45], [56, 48]], 'bow', { part: 'bowR' })
          .poly([[46, 42], [50, 42], [50, 46], [46, 46]], 'bow', { part: 'knot' });
        for (const y of [51, 56, 61]) l.line([[48, y], [48, y]], { to: 'frame', tone: 2 });
        l.line([[60, 54], [65, 54]], { to: 'bow', tone: 1 }).line([[61, 53], [64, 53]], { to: 'bow', tone: 0 });
      },
    },
    {
      id: 'jerry-jeans', name: 'Jerry Jeans', slot: 'pants', rarity: 'common', uses: ['skin'],
      shades: { denim: ['#8fb4e8', '#4a72b0', '#2c4778'], thread: ['#ffc979', '#e09a3e', '#a3662a'] },
      draw: (l, standard) => standard.pants(l).band(0, 122, 'pants', 'denim')
        .line([[36, 84], [36, 104]], { delta: -1 }).line([[58, 84], [58, 104]], { delta: -1 })
        .line([[32, 86], [32, 98]], { to: 'thread', tone: 2 }).line([[64, 86], [64, 98]], { to: 'thread', tone: 2 })
        .line([[30, 103], [46, 103]], { to: 'thread', tone: 1 }).line([[50, 103], [66, 103]], { to: 'thread', tone: 1 })
        // Ripped at both knees.
        .line([[36, 92], [43, 92]], { to: 'skin', tone: 2 }).line([[37, 93], [42, 93]], { to: 'skin', tone: 3 }).line([[36, 91], [42, 91]], { to: 'trim', tone: 1 })
        .line([[54, 95], [60, 95]], { to: 'skin', tone: 2 }).line([[53, 94], [59, 94]], { to: 'trim', tone: 1 }),
    },
    {
      id: 'camo-pants', name: 'Camo Pants', slot: 'pants', rarity: 'common',
      draw: (l, standard) => standard.pants(l).pattern('pants', (x, y) => {
        const v = Math.sin(x * 0.55 + Math.sin(y * 0.4) * 2) + Math.sin(y * 0.5 + x * 0.12 + 1);
        return v > 0.75 ? 'frame' : v < -0.95 ? 'trim' : undefined;
      }),
    },
    {
      id: 'duct-tape-mitts', name: 'Duct Tape Mitts', slot: 'mittens', rarity: 'common', shades: { tape: STEEL },
      draw: (l, standard) => standard.mittens(l).band(71, 74, 'mittens', 'tape').band(64, 66, 'mittens', 'tape')
        .line([[21, 77], [28, 75]], { to: 'tape', tone: 1 }).line([[22, 78], [28, 76]], { to: 'tape', tone: 2 }),
    },
    {
      id: 'lobster-claws', name: 'Lobster Claws', slot: 'mittens', rarity: 'rare', shades: { shell: RED },
      draw: (l) => {
        for (const [x, y, part] of [[24, 75, 'L'], [78, 68, 'R']]) {
          l.poly([[x - 4, y - 9], [x + 4, y - 9], [x + 4, y - 4], [x - 4, y - 4]], 'shell', { part: `wrist${part}` })
            .ellipse(x - 3, y + 2, 5.5, 8.5, 'shell', { part: `claw${part}` })
            .ellipse(x + 5, y + 1, 3.5, 6.5, 'shell', { part: `thumb${part}` })
            .line([[x + 1, y + 4], [x + 2, y + 9]], { delta: 3 })
            .line([[x - 6, y - 1], [x - 5, y + 3]], { delta: -2 });
        }
      },
    },
    {
      id: 'moon-boots', name: 'Moon Boots', slot: 'boots', rarity: 'common',
      draw: (l) => {
        for (const [x0, x1, part] of [[26, 46, 'L'], [50, 70, 'R']]) {
          l.poly([[x0 + 2, 98], [x1 - 1, 98], [x1, 108], [x1, 114], [x0, 114], [x0, 108]], 'boots', { part: `boot${part}` })
            .poly([[x0 - 1, 113], [x1 + 1, 113], [x1 + 1, 118], [x0 - 1, 118]], 'frame', { part: `sole${part}`, round: 0.6 });
        }
        l.band(100, 102, 'boots', 'trim').band(107, 109, 'boots', 'trim');
      },
    },
    {
      id: 'bunny-slippers', name: 'Bunny Slippers', slot: 'boots', rarity: 'rare', shades: { fluff: ['#ffffff', '#f3e9f5', '#bfa9cf'], pink: ['#ffc2dc', '#ff8dbb', '#c25a8a'] },
      draw: (l) => {
        for (const [x, part] of [[36, 'L'], [60, 'R']]) {
          l.ellipse(x - 4, 103, 2.8, 6, 'fluff', { part: `ear${part}` }).ellipse(x + 4, 103, 2.8, 6, 'fluff', { part: `ear2${part}` })
            .line([[x - 4, 100], [x - 4, 104]], { to: 'pink', tone: 1 }).line([[x + 4, 100], [x + 4, 104]], { to: 'pink', tone: 1 })
            .ellipse(x, 112, 10, 6, 'fluff', { part: `slipper${part}` })
            .line([[x - 4, 111], [x - 4, 112]], { to: 'frame', tone: 3 }).line([[x + 4, 111], [x + 4, 112]], { to: 'frame', tone: 3 })
            .line([[x - 1, 114], [x + 1, 114]], { to: 'pink', tone: 2 });
        }
      },
    },
    {
      id: 'checker-deck', name: 'Checker Deck', slot: 'board', rarity: 'common',
      draw: (l, standard) => standard.board(l).band(0, 122, 'art', 'board').band(13, 16, 'trim', 'board')
        .pattern('board', (x, y) => ((y < 28 || y > 99 || (y > 52 && y < 78)) && (Math.floor((x - 74) / 4.5) + Math.floor(y / 4.5)) % 2 ? 'frame' : undefined)),
      ski: (l, standard) => standard.skis(l).band(0, 122, 'art', 'board').band(13, 15, 'trim', 'board')
        .pattern('board', (x, y) => ((y < 40 || y > 92) && (Math.floor((x - 73) / 2.7) + Math.floor(y / 3)) % 2 ? 'frame' : undefined)),
    },
    {
      id: 'flame-deck', name: 'Flame Deck', slot: 'board', rarity: 'rare', shades: { red: RED, gold: GOLD },
      draw: (l, standard) => flames(standard.board(l).band(0, 122, 'art', 'board'), 74, 92, 104, 62),
      ski: (l, standard) => {
        standard.skis(l).band(0, 122, 'art', 'board');
        return flames(l, 73, 91, 102, 58);
      },
    },
    {
      id: 'cafeteria-tray', name: 'Cafeteria Tray', slot: 'board', rarity: 'epic',
      shades: { sauce: RED, crust: ['#ffe0a0', '#e8a94c', '#a86a2a'], cheese: ['#fff0a0', '#ffd23f', '#d08d1a'], cup: ['#ffffff', '#e6ecff', '#a8b6ea'] },
      draw: (l) => {
        l.ellipse(76, 58, 6, 6, 'board', { part: 'tray' }).ellipse(90, 58, 5, 6, 'board', { part: 'tray' })
          .ellipse(76, 102, 6, 6, 'board', { part: 'tray' }).ellipse(90, 102, 5, 6, 'board', { part: 'tray' })
          .poly([[70, 58], [95, 58], [95, 102], [70, 102]], 'board', { part: 'tray', round: 0.6 })
          .poly([[76, 52], [90, 52], [90, 108], [76, 108]], 'board', { part: 'tray', round: 0.4 })
          .line([[73, 58], [73, 102]]).line([[92, 58], [92, 102]], { delta: -1 }).line([[76, 55], [90, 55]]).line([[76, 105], [90, 105]], { delta: -1 })
          // Lunch is still stuck to it.
          .poly([[76, 78], [90, 78], [83, 97]], 'cheese', { part: 'slice', round: 0.4 })
          .poly([[75, 75], [91, 75], [91, 79], [75, 79]], 'crust', { part: 'crust', round: 0.7 })
          .ellipse(80, 83, 1.8, 1.8, 'sauce', { part: 'topping1' }).ellipse(86, 82, 1.8, 1.8, 'sauce', { part: 'topping2' }).ellipse(83, 89, 1.8, 1.8, 'sauce', { part: 'topping3' });
      },
    },
    {
      id: 'hero-cape', name: 'Hero Cape', slot: 'back', rarity: 'epic', shades: { cape: RED, gold: GOLD },
      draw: (l) => {
        l.poly([[30, 36], [66, 36], [74, 60], [79, 96], [84, 110], [74, 107], [66, 112], [56, 108], [46, 113], [36, 108], [26, 112], [18, 107], [9, 110], [16, 94], [20, 60]], 'cape', { part: 'cape', round: 0.75 });
        for (const [x, top] of [[24, 62], [40, 80], [56, 80], [72, 62]]) l.line([[48 + (x - 48) * 0.8, top], [48 + (x - 48) * 1.35, 108]]).line([[49 + (x - 48) * 0.8, top + 4], [50 + (x - 48) * 1.35, 107]], { delta: -1 });
        l.line([[10, 108], [18, 105], [26, 110], [36, 106], [46, 111], [56, 106], [66, 110], [74, 105], [82, 108]], { to: 'gold', tone: 1 });
      },
    },
    {
      id: 'powder-pack', name: 'Powder Pack', slot: 'back', rarity: 'common', uses: ['mittens'],
      shades: { canvas: ['#5fc79a', '#2c8f6d', '#17564a'], wood: FUR },
      draw: (l) => l
        // A shovel over the left shoulder, for digging out friends.
        .poly([[13, 22], [17, 21], [31, 62], [27, 63]], 'wood', { part: 'handle' })
        .poly([[5, 4], [17, 1], [21, 17], [15, 24], [9, 20]], 'frame', { part: 'blade', round: 0.8 })
        .line([[8, 6], [12, 19]], { delta: -2 }).line([[13, 5], [16, 18]], { delta: -1 })
        .poly([[22, 30], [74, 30], [78, 40], [77, 78], [19, 78], [18, 40]], 'canvas', { part: 'pack', round: 0.9 })
        .poly([[15, 50], [22, 50], [22, 74], [15, 72]], 'canvas', { part: 'pocket' })
        .line([[15, 56], [22, 56]], { delta: 2 }).line([[24, 33], [72, 33]], { to: 'trim', tone: 1 }),
    },
    {
      id: 'grandma-scarf', name: "Grandma's Scarf", slot: 'neck', rarity: 'common', shades: { wool: RED },
      draw: (l) => {
        l.poly([[33, 42], [43, 42], [42, 68], [32, 67]], 'wool', { part: 'tail', round: 0.8 })
          .poly([[31, 34], [65, 34], [68, 40], [62, 46], [34, 46], [28, 40]], 'wool', { part: 'wrap', round: 0.9 })
          .pattern('wool', (x, y) => ((y > 46 ? y % 8 < 3 : (x + (y >> 1)) % 9 < 3) ? 'trim' : undefined))
          .line([[36, 40], [48, 42], [60, 40]], { delta: 1 });
        for (const x of [33, 35, 37, 39, 41]) l.poly([[x, 67], [x + 1, 67], [x + 1, 71], [x, 71]], 'wool', { part: 'tail', tone: 1 });
      },
    },
    {
      id: 'more-cowbell', name: 'More Cowbell', slot: 'neck', rarity: 'rare', shades: { gold: GOLD, strap: RED },
      draw: (l) => l
        .poly([[34, 37], [38, 37], [49, 52], [47, 54]], 'strap', { part: 'strapL', tone: 1 })
        .poly([[62, 37], [58, 37], [47, 52], [49, 54]], 'strap', { part: 'strapR', tone: 2 })
        .ellipse(48, 69, 2.5, 2.5, 'frame', { part: 'clapper' })
        .poly([[42, 54], [54, 54], [58, 68], [38, 68]], 'gold', { part: 'bell', round: 0.9 })
        .poly([[45, 50], [51, 50], [51, 55], [45, 55]], 'gold', { part: 'loop' })
        .line([[39, 66], [57, 66]], { delta: 2 }).line([[43, 57], [41, 64]], { delta: -1 }),
    },
  ],
};
