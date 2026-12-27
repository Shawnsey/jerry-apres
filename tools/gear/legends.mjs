// Season 5 (2030-31): knights, wizards and dragons. See first-tracks.mjs for the format.
const GOLD = ['#ffe58a', '#f2b632', '#a8691c'];
const STEEL = ['#eef2ff', '#aab4cf', '#626c8c'];
const RUBY = ['#ff8a9a', '#e0244a', '#8a1238'];
const ROYAL = ['#b48aff', '#6d3fd0', '#3d2188'];
const DRAGON = ['#8ff0d0', '#1fa888', '#0f5f5c'];
const ERMINE = ['#ffffff', '#f0ecf8', '#b8aed0'];

const mirror = (points) => points.map(([x, y]) => [96 - x, y]);
const both = (l, points, mat, opt = {}) => l.poly(points, mat, { ...opt, part: `${opt.part}L` }).poly(mirror(points), mat, { ...opt, part: `${opt.part}R` });
const scales = (l, mat) => l.pattern(mat, () => undefined) && [...l.px.values()].forEach((p) => {
  if (p.mat === mat && (p.y % 4 === 0 ? (p.x + (Math.floor(p.y / 4) % 2) * 3) % 6 > 1 : p.y % 4 === 3 && (p.x + (Math.floor(p.y / 4) % 2) * 3) % 6 < 2)) p.tone = Math.min(4, p.tone + 1);
}) || l;

export default {
  id: 'legends',
  name: 'Legends',
  description: 'Armor, magic and one very warm dragon.',
  starts_on: '2030-11-15',
  colors: ['yellow', 'purple'],
  migration: '20261227200006_legends_gear.sql',
  gear: [
    {
      id: 'knight-helm', name: 'Knight Helm', slot: 'helmet', rarity: 'rare', shades: { steel: STEEL, plume: RUBY },
      shell: (l) => {
        l.poly([[48, 5], [56, 0], [70, 1], [79, 9], [80, 20], [74, 15], [66, 10], [54, 9]], 'plume', { part: 'plume' })
          .ellipse(48, 18, 18, 16.5, 'steel', { part: 'dome' }).poly([[46, 2], [50, 2], [50, 16], [46, 16]], 'steel', { part: 'ridge', tone: 1 });
        for (const x of [36, 60]) l.line([[x, 11], [x, 11]], { delta: 2 });
      },
      draw: (l) => {
        both(l, [[29, 16], [35, 16], [36, 29], [42, 38], [39, 43], [30, 36]], 'steel', { part: 'guard' });
        for (const y of [30, 33, 36]) l.line([[33, y], [36, y]], { delta: 2 }).line([[60, y], [63, y]], { delta: 2 });
      },
    },
    {
      id: 'wizard-hat', name: 'Wizard Hat', slot: 'helmet', rarity: 'rare', shades: { felt: ROYAL, gold: GOLD },
      shell: (l) => {
        l.poly([[31, 16], [38, 7], [45, 1], [58, 0], [64, 4], [57, 5], [61, 10], [65, 16]], 'felt', { part: 'cone', round: 0.8 })
          .poly([[30, 11], [66, 11], [67, 16], [29, 16]], 'gold', { part: 'band', round: 0.8 });
        for (const [x, y] of [[42, 6], [51, 3], [55, 8], [47, 9]]) l.line([[x - 1, y], [x + 1, y]], { to: 'gold', tone: 0 }).line([[x, y - 1], [x, y + 1]], { to: 'gold', tone: 0 });
        l.ellipse(48, 17, 28, 4.5, 'felt', { part: 'brim' }).ellipse(48, 25, 17, 9, 'felt', { part: 'under', tone: 4 });
      },
      draw: (l) => both(l, [[30, 20], [34, 20], [35, 30], [31, 30]], 'felt', { part: 'side', tone: 3 }),
    },
    {
      id: 'mountain-crown', name: 'Mountain Crown', slot: 'helmet', rarity: 'epic', shades: { gold: GOLD, ruby: RUBY, sky: DRAGON },
      shell: (l, standard) => {
        standard.shell(l).poly([[29, 1], [35, 8], [39, 0], [44, 7], [48, 0], [52, 7], [57, 0], [61, 8], [67, 1], [65, 15], [31, 15]], 'gold', { part: 'crown', round: 0.85 });
        l.line([[32, 13], [64, 13]], { delta: 2 });
        for (const [x, m] of [[37, 'sky'], [48, 'ruby'], [59, 'sky']]) l.ellipse(x, 10, 2.3, 2.3, m, { part: `gem${x}` });
      },
      draw: (l, standard) => standard.helmet(l),
    },
    {
      id: 'dragon-eyes', name: 'Dragon Eyes', slot: 'goggles', rarity: 'common',
      draw: (l) => {
        l.poly([[29, 17], [67, 17], [67, 22], [29, 22]], 'frame', { part: 'strap' });
        both(l, [[30, 14], [38, 17], [47, 22], [45, 27], [36, 27], [30, 23]], 'goggles', { part: 'eye' });
        for (const x of [39, 57]) l.poly([[x - 1, 19], [x + 1, 19], [x + 1, 26], [x - 1, 26]], 'frame', { part: `slit${x}`, tone: 4 });
        l.line([[30, 14], [38, 17], [47, 22]], { delta: -2 });
      },
    },
    {
      id: 'chainmail', name: 'Chainmail', slot: 'jacket', rarity: 'common', shades: { steel: STEEL },
      draw: (l, standard) => {
        standard.jacket(l).band(0, 122, 'stripe', 'jacket').band(0, 122, 'jacket', 'steel').band(0, 122, 'trim', 'steel');
        for (const p of l.px.values()) if (p.mat === 'steel' && (p.x + (p.y % 4 < 2 ? 0 : 2)) % 4 < 2 && p.y % 2) p.tone = Math.min(4, p.tone + 2);
        // The tabard keeps your color, with a mountain on it.
        return l.poly([[36, 40], [60, 40], [61, 81], [35, 81]], 'jacket', { part: 'tabard', round: 0.6 }).poly([[48, 49], [57, 65], [39, 65]], 'trim', { part: 'mount' })
          .line([[36, 70], [60, 70]], { to: 'frame', tone: 2 }).line([[36, 71], [60, 71]], { to: 'frame', tone: 3 });
      },
    },
    {
      id: 'steel-greaves', name: 'Steel Greaves', slot: 'pants', rarity: 'common', shades: { steel: STEEL, gold: GOLD },
      draw: (l, standard) => {
        standard.pants(l);
        for (const [x, part] of [[38, 'L'], [58, 'R']]) l.poly([[x - 7, 93], [x + 7, 93], [x + 6, 106], [x - 6, 106]], 'steel', { part: `shin${part}` }).line([[x, 95], [x, 105]], { delta: -1 }).ellipse(x, 91, 6.5, 5, 'steel', { part: `knee${part}` }).ellipse(x, 91, 1.8, 1.8, 'gold', { part: `rivet${part}` });
        return l;
      },
    },
    {
      id: 'gauntlets', name: 'Gauntlets', slot: 'mittens', rarity: 'common', shades: { steel: STEEL, gold: GOLD },
      draw: (l, standard) => {
        standard.mittens(l).band(0, 122, 'mittens', 'steel');
        for (const [x, y, part] of [[25, 65, 'L'], [77, 59, 'R']]) l.poly([[x - 8, y - 6], [x + 8, y - 6], [x + 5, y + 5], [x - 5, y + 5]], 'steel', { part: `cuff${part}` }).line([[x - 7, y - 5], [x + 7, y - 5]], { to: 'gold', tone: 1 }).line([[x - 4, y + 8], [x + 4, y + 8]], { delta: 2 });
        return l;
      },
    },
    {
      id: 'dragon-feet', name: 'Dragon Feet', slot: 'boots', rarity: 'rare', shades: { scale: DRAGON, claw: ERMINE },
      draw: (l) => {
        for (const [x, part] of [[36, 'L'], [60, 'R']]) {
          l.poly([[x - 8, 100], [x + 8, 100], [x + 11, 116], [x - 11, 116]], 'scale', { part: `foot${part}` });
          for (const dx of [-8, 0, 8]) l.poly([[x + dx - 3, 112], [x + dx + 3, 112], [x + dx, 119]], 'claw', { part: `claw${part}${dx}` });
        }
        return scales(l, 'scale');
      },
    },
    {
      id: 'excalibrrr', name: 'Excalibrrr', slot: 'board', rarity: 'rare', shades: { steel: STEEL, gold: GOLD, ruby: RUBY },
      draw: (l) => l.poly([[83, 12], [92, 26], [91, 84], [75, 84], [74, 26]], 'steel', { part: 'blade' }).poly([[81, 24], [85, 24], [85, 82], [81, 82]], 'steel', { part: 'groove', tone: 3 })
        .poly([[79, 88], [87, 88], [87, 108], [79, 108]], 'board', { part: 'grip' }).line([[79, 93], [87, 91]], { delta: 2 }).line([[79, 98], [87, 96]], { delta: 2 }).line([[79, 103], [87, 101]], { delta: 2 })
        .poly([[71, 82], [95, 82], [95, 89], [71, 89]], 'gold', { part: 'guard' }).ellipse(83, 85.5, 2.6, 2.6, 'ruby', { part: 'gem' }).ellipse(83, 111, 5, 5, 'gold', { part: 'pommel' }),
      ski: (l) => {
        for (const x of [77, 87]) l.poly([[x, 11], [x + 4, 22], [x + 4, 92], [x - 4, 92], [x - 4, 22]], 'steel', { part: `blade${x}` }).line([[x, 20], [x, 88]], { delta: 2 })
          .poly([[x - 2.5, 94], [x + 2.5, 94], [x + 2.5, 112], [x - 2.5, 112]], 'board', { part: `grip${x}` }).poly([[x - 5, 90], [x + 5, 90], [x + 5, 95], [x - 5, 95]], 'gold', { part: `guard${x}` }).ellipse(x, 114, 3.4, 3.4, 'gold', { part: `pommel${x}` });
      },
    },
    {
      id: 'dragon-wings', name: 'Dragon Wings', slot: 'back', rarity: 'epic', shades: { wing: DRAGON, bone: GOLD },
      draw: (l) => {
        both(l, [[40, 46], [26, 28], [12, 4], [5, 14], [1, 34], [0, 58], [8, 52], [10, 72], [19, 62], [24, 82], [32, 68], [40, 74]], 'wing', { part: 'wing', round: 0.75 });
        for (const end of [[1, 55], [10, 69], [24, 79]]) l.line([[12, 6], [15, 28], end], { delta: 2 }).line(mirror([[12, 6], [15, 28], end]), { delta: 2 });
        both(l, [[40, 48], [24, 30], [11, 8], [10, 1], [15, 6], [28, 26], [40, 42]], 'bone', { part: 'arm' });
      },
    },
    {
      id: 'royal-robe', name: 'Royal Robe', slot: 'back', rarity: 'epic', shades: { velvet: RUBY, ermine: ERMINE },
      draw: (l) => {
        l.poly([[28, 34], [68, 34], [80, 62], [88, 112], [8, 112], [16, 62]], 'velvet', { part: 'robe', round: 0.8 })
          .poly([[8, 106], [88, 106], [90, 116], [6, 116]], 'ermine', { part: 'hem', round: 0.6 });
        both(l, [[26, 34], [34, 34], [24, 62], [16, 106], [8, 106], [15, 62]], 'ermine', { part: 'edge', round: 0.6 });
        for (const [x, y] of [[10, 110], [22, 112], [34, 110], [46, 112], [58, 110], [70, 112], [82, 110], [17, 70], [14, 84], [12, 98], [79, 70], [82, 84], [84, 98]]) l.line([[x, y], [x, y + 1]], { to: 'frame', tone: 3 });
      },
    },
    {
      id: 'summit-medallion', name: 'Summit Medallion', slot: 'neck', rarity: 'common', shades: { gold: GOLD, ribbon: ROYAL },
      draw: (l) => l.poly([[32, 38], [38, 38], [50, 56], [46, 58]], 'ribbon', { part: 'ribbonL' }).poly([[64, 38], [58, 38], [46, 56], [50, 58]], 'ribbon', { part: 'ribbonR' })
        .ellipse(48, 64, 8.5, 8.5, 'gold', { part: 'coin' }).ellipse(48, 64, 6, 6, 'gold', { part: 'face', tone: 3 }).poly([[48, 59], [53, 68], [43, 68]], 'gold', { part: 'mount', tone: 1 }).line([[48, 60], [48, 61]], { to: 'trim', tone: 0 }),
    },
  ],
};
