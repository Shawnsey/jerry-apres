// Season 2 (2027-28): glow and moonlight. See first-tracks.mjs for the format.
const NIGHT = ['#5a55a8', '#38327a', '#241f55'];
const GLOW = ['#eaff9a', '#a8f03c', '#4fa83a'];
const MOON = ['#fffbe0', '#ffe58a', '#d9a63e'];
const FEATHER = ['#c98d5c', '#8b5434', '#54301f'];
const STEEL = ['#eef2ff', '#aab4cf', '#626c8c'];

const mirror = (points) => points.map(([x, y]) => [96 - x, y]);
const both = (l, points, mat, opt = {}) => l.poly(points, mat, { ...opt, part: `${opt.part}L` }).poly(mirror(points), mat, { ...opt, part: `${opt.part}R` });
/** A few stars, scattered the same way every time. */
const starry = (l, from, to) => l.pattern(from, (x, y) => ((x * 37 + y * 91) % 113 === 0 ? to : undefined));

export default {
  id: 'night-riders',
  name: 'Night Riders',
  description: 'For laps under the lights.',
  starts_on: '2027-11-15',
  colors: ['purple', 'yellow'],
  migration: '20261227200003_night_riders_gear.sql',
  gear: [
    {
      id: 'headlamp-lid', name: 'Headlamp Lid', slot: 'helmet', rarity: 'common', shades: { light: MOON, steel: STEEL },
      shell: (l, standard) => standard.shell(l)
        .poly([[31, 10], [65, 10], [66, 14], [30, 14]], 'frame', { part: 'strap', round: 0.8 })
        .ellipse(48, 9, 6.5, 6, 'steel', { part: 'lamp' }).ellipse(48, 9, 4, 3.8, 'light', { part: 'bulb', tone: 0 }),
      draw: (l, standard) => standard.helmet(l),
    },
    {
      id: 'night-owl-hat', name: 'Night Owl Hat', slot: 'helmet', rarity: 'rare', shades: { feather: FEATHER, moon: MOON, beak: ['#ffc979', '#ff8a3d', '#c9552a'] },
      shell: (l) => {
        both(l, [[31, 12], [29, 0], [42, 5]], 'feather', { part: 'tuft' });
        l.ellipse(48, 18, 18.5, 16, 'feather', { part: 'dome' });
        for (const x of [40, 56]) l.ellipse(x, 9, 6, 5.5, 'moon', { part: `eye${x}` }).ellipse(x, 9, 2.4, 2.4, 'frame', { part: `pupil${x}`, tone: 4 });
        l.poly([[45.5, 10], [50.5, 10], [48, 15]], 'beak', { part: 'beak' });
      },
      draw: (l) => {
        both(l, [[29, 18], [35, 18], [37, 32], [33, 36], [28, 30]], 'feather', { part: 'flap' });
        for (const y of [22, 27]) l.line([[30, y], [32, y + 1], [34, y]], { delta: 1 }).line([[62, y], [64, y + 1], [66, y]], { delta: 1 });
      },
    },
    {
      id: 'moon-specs', name: 'Moon Specs', slot: 'goggles', rarity: 'common',
      draw: (l) => {
        l.poly([[29, 18], [67, 18], [67, 20], [29, 20]], 'frame', { part: 'arms' });
        for (const x of [40, 56]) l.ellipse(x, 21, 8, 7.5, 'frame', { part: `rim${x}` }).ellipse(x, 21, 6, 5.5, 'goggles', { part: `lens${x}` }).line([[x - 3, 22], [x + 1, 17]], { delta: -2 });
      },
    },
    {
      id: 'starry-night-jacket', name: 'Starry Night Jacket', slot: 'jacket', rarity: 'epic', shades: { night: NIGHT, moon: MOON },
      draw: (l, standard) => starry(standard.jacket(l).band(0, 122, 'stripe', 'jacket').band(0, 122, 'jacket', 'night'), 'night', 'moon')
        .ellipse(59, 54, 7, 7, 'moon', { part: 'moon', tone: 1 }).ellipse(56, 52.5, 6, 6, 'night', { part: 'moon', tone: 2 }),
    },
    {
      id: 'reflector-pants', name: 'Reflector Pants', slot: 'pants', rarity: 'common', shades: { shine: STEEL, glow: GLOW },
      draw: (l, standard) => standard.pants(l).band(86, 87, 'pants', 'glow').band(88, 90, 'pants', 'shine').band(91, 92, 'pants', 'glow').band(100, 102, 'pants', 'shine'),
    },
    {
      id: 'glow-mitts', name: 'Glow Mitts', slot: 'mittens', rarity: 'common', shades: { glow: GLOW },
      draw: (l, standard) => standard.mittens(l).band(0, 122, 'mittens', 'glow').line([[20, 70], [30, 69]], { to: 'frame', tone: 2 }).line([[73, 62], [81, 62]], { to: 'frame', tone: 2 }),
    },
    {
      id: 'light-up-boots', name: 'Light-Up Boots', slot: 'boots', rarity: 'rare', shades: { red: ['#ff9a8a', '#ff3b4e', '#b01f45'], glow: GLOW },
      draw: (l, standard) => {
        standard.boots(l);
        for (const [x0, x1, part] of [[26, 47, 'L'], [49, 70, 'R']]) l.poly([[x0, 113], [x1, 113], [x1, 118], [x0, 118]], 'trim', { part: `sole${part}`, round: 0.6 });
        return l.pattern('trim', (x, y) => (y > 113 && x % 6 < 3 ? (Math.floor(x / 6) % 2 ? 'red' : 'glow') : undefined));
      },
    },
    {
      id: 'moonrise-deck', name: 'Moonrise Deck', slot: 'board', rarity: 'rare', shades: { night: NIGHT, moon: MOON },
      draw: (l, standard) => starry(standard.board(l).band(0, 122, 'art', 'board').band(0, 82, 'board', 'night'), 'night', 'trim')
        .ellipse(83, 56, 7, 7, 'moon', { part: 'moon' }).ellipse(81, 54, 1.8, 1.8, 'moon', { part: 'crater', tone: 3 }).ellipse(85, 59, 1.4, 1.4, 'moon', { part: 'crater2', tone: 3 })
        .pattern('night', (x, y) => (y > 72 + Math.abs(((x - 74) % 9) - 4.5) ? 'board' : undefined)),
      ski: (l, standard) => starry(standard.skis(l).band(0, 122, 'art', 'board').band(0, 82, 'board', 'night'), 'night', 'trim')
        .ellipse(77, 54, 3, 3, 'moon', { part: 'moonL' }).ellipse(87, 54, 3, 3, 'moon', { part: 'moonR' }),
    },
    {
      id: 'bat-wings', name: 'Bat Wings', slot: 'back', rarity: 'epic', shades: { wing: ['#8a6bd8', '#4d3a94', '#2a1f58'], bone: ['#5a5878', '#2f2c47', '#1d1a30'] },
      draw: (l) => {
        both(l, [[40, 44], [24, 34], [10, 14], [3, 26], [1, 44], [2, 66], [9, 58], [14, 72], [21, 62], [28, 74], [40, 66]], 'wing', { part: 'wing', round: 0.7 });
        for (const end of [[2, 62], [14, 69], [28, 71]]) l.line([[10, 16], [14, 34], end], { to: 'bone', tone: 1 }).line(mirror([[10, 16], [14, 34], end]), { to: 'bone', tone: 2 });
        l.line([[10, 15], [24, 35], [40, 45]], { to: 'bone', tone: 1 }).line(mirror([[10, 15], [24, 35], [40, 45]]), { to: 'bone', tone: 2 });
      },
    },
    {
      id: 'glow-necklace', name: 'Glow Necklace', slot: 'neck', rarity: 'common', shades: { glow: GLOW, pink: ['#ffb0dc', '#ff4fa8', '#b0287a'] },
      draw: (l) => {
        [[34, 41], [36, 46], [40, 50], [45, 52.5], [51, 52.5], [56, 50], [60, 46], [62, 41]].forEach(([x, y], i) => l.ellipse(x, y, 2.8, 2.8, i % 2 ? 'pink' : 'glow', { part: `bead${i}` }));
      },
    },
  ],
};
