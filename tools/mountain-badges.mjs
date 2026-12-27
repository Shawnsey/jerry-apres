// The badge art of the mountains in tools/mountains.mjs: three each, with a local of its own.
//   Camelback a camel, Elk an elk, Mountain Creek a black bear, Attitash a moose and blueberries
//   (its name is said to mean them), Killington "The Beast of the East", Hunter Rip Van Winkle.
import { badge, cable, DAWN, DAY, DUSK, flat, layer, mug, peak, pine, snowfield } from './make-badges.mjs';

const NIGHT = [['night', 3], ['night', 2], ['night', 1], ['purple', 2], ['purple', 1]];
const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const bare = (l) => l.finish({ outline: false });

const table = bare(layer().poly(box(0, 53, 64, 11), 'wood', flat(2)).line([[0, 54], [63, 54]], { delta: -1 }).line([[0, 57], [63, 57]]));
const stars = bare([[14, 14], [22, 9], [31, 13], [43, 8], [50, 15], [9, 24], [55, 26], [37, 19]].reduce((l, [x, y]) => l.poly(box(x, y, 1, 1), 'snow', flat(0)), layer()));
const planks = (mat) => { const l = layer().poly(box(0, 0, 64, 64), mat, flat(3)); for (let y = 8; y < 56; y += 7) l.line([[0, y], [63, y]]); return bare(l); };

/** Draws around a head's center; `dir` 1 faces left, -1 right. */
const pose = (l, cx, cy, dir) => ({
  poly: (pts, mat, opt) => l.poly(pts.map(([x, y]) => [cx + x * dir, cy + y]), mat, opt),
  ellipse: (x, y, rx, ry, mat, opt) => l.ellipse(cx + x * dir, cy + y, rx, ry, mat, opt),
  line: (pts, opt) => l.line(pts.map(([x, y]) => [cx + x * dir, cy + y]), opt),
  /** A tapering limb through the points. */
  limb: (pts, w0, w1, mat, part) => {
    const total = pts.length - 1;
    for (let i = 0; i < total; i++) for (let s = 0; s < 8; s++) {
      const t = s / 8, r = w0 + ((w1 - w0) * (i + t)) / total;
      l.ellipse(cx + (pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t) * dir, cy + pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, r, r, mat, { part });
    }
  },
});
const eye = (p, x, y) => { p.ellipse(x, y, 1.7, 1.7, 'dark', { part: 'eye', tone: 4 }); p.line([[x - 1, y - 1], [x - 1, y - 1]], { to: 'snow', tone: 0 }); };

function camel(cx, cy, dir, neckTo) {
  const l = layer(), p = pose(l, cx, cy, dir), end = neckTo - cy;
  p.poly([[0, 0], [8, -2], [10, 8], [13, end], [-6, end], [-1, 12]], 'sand', { part: 'neck' });
  p.poly([[3, -5], [7, -12], [9, -5]], 'sand', { part: 'ear' });
  p.ellipse(1, -1, 8, 6, 'sand', { part: 'head' });
  p.ellipse(-8, 2.5, 6.5, 5, 'sand', { part: 'head' });
  p.line([[-13, 5], [-6, 5], [-4, 4]], { delta: 2 });
  p.line([[-12, 1], [-11, 1]], { delta: 3 });
  p.ellipse(3, -7, 4.5, 2.8, 'wood', { part: 'tuft' });
  // Goggles, of course.
  p.poly([[-6, -5], [3, -5], [3, 1], [-5, 1]], 'magenta', { part: 'goggles' });
  p.poly([[-5, -4], [1, -4], [1, 0], [-4, 0]], 'teal', { part: 'lens', tone: 1 });
  p.line([[-3, -4], [-4, -3]], { to: 'snow', tone: 0 });
  p.poly([[-3, 10], [11, 8], [12, 13], [-3, 15]], 'magenta', { part: 'scarf' });
  return l.finish();
}

function elk(cx, cy, dir, neckTo) {
  const l = layer(), p = pose(l, cx, cy, dir), end = neckTo - cy;
  for (const [side, part] of [[7, 'antlerB'], [0, 'antlerA']]) {
    p.limb([[side + 1, -4], [side + 6, -10], [side + 7, -17], [side + 3, -24]], 1.8, 1, 'sand', part);
    p.limb([[side + 2, -6], [side - 4, -9], [side - 7, -13]], 1.4, 0.8, 'sand', part);
    p.limb([[side + 6, -12], [side, -14], [side - 3, -19]], 1.4, 0.8, 'sand', part);
  }
  p.poly([[-2, 0], [8, -3], [14, 10], [17, end], [-7, end], [-3, 12]], 'fur', { part: 'mane' });
  for (const x of [-1, 3, 7, 11]) p.line([[x, 9], [x - 1, 15], [x, 21]], { delta: 1 });
  p.poly([[5, -3], [13, -6], [10, 1]], 'wood', { part: 'ear' });
  p.poly([[4, -6], [8, 0], [4, 6], [-10, 9], [-14, 7], [-14, 3], [-5, -4]], 'wood', { part: 'head' });
  p.poly([[-15, 3], [-11, 2], [-10, 9], [-14, 8]], 'dark', { part: 'nose' });
  eye(p, 0, -1);
  return l.finish();
}

function moose(cx, cy, dir, neckTo) {
  const l = layer(), p = pose(l, cx, cy, dir), end = neckTo - cy;
  p.poly([[2, -5], [6, -13], [3, -19], [7, -18], [9, -22], [12, -18], [16, -21], [17, -16], [21, -16], [18, -9], [10, -4]], 'sand', { part: 'antlerB', tone: 2 });
  p.poly([[0, 0], [9, -3], [16, 8], [18, end], [-4, end], [0, 12]], 'fur', { part: 'neck' });
  p.poly([[-1, 8], [4, 8], [2, 18], [0, 18]], 'fur', { part: 'bell', tone: 3 });
  p.poly([[5, -4], [13, -5], [9, 1]], 'fur', { part: 'ear' });
  p.poly([[5, -6], [8, 1], [3, 7], [-6, 8], [-7, -1], [-2, -5]], 'fur', { part: 'head' });
  p.ellipse(-9, 6, 6.5, 6, 'fur', { part: 'muzzle' });
  p.line([[-13, 4], [-12, 5]], { delta: 3 });
  p.line([[-14, 9], [-8, 9], [-5, 7]], { delta: 2 });
  p.poly([[-1, -5], [-5, -11], [-13, -12], [-11, -15], [-16, -18], [-10, -19], [-11, -24], [-5, -21], [-2, -25], [0, -19], [3, -13], [3, -5]], 'sand', { part: 'antlerA' });
  eye(p, 0, -1);
  return l.finish();
}

function bear(cx, cy, neckTo) {
  const l = layer(), p = pose(l, cx, cy, 1), end = neckTo - cy;
  p.poly([[-9, 5], [9, 5], [15, 14], [16, end], [-16, end], [-15, 14]], 'dark', { part: 'body' });
  for (const s of [-1, 1]) { p.ellipse(s * 9, -8, 4.2, 4.2, 'dark', { part: `ear${s}` }); p.ellipse(s * 9, -7.5, 2, 2, 'fur', { part: `ear${s}`, tone: 1 }); }
  p.ellipse(0, 0, 12, 10.5, 'dark', { part: 'head' });
  p.ellipse(0, 4, 6, 4.8, 'sand', { part: 'snout' });
  p.poly([[-3, 0], [3, 0], [1, 3], [-1, 3]], 'dark', { part: 'nose', tone: 4 });
  p.line([[0, 3], [0, 6]], { delta: 3 });
  p.line([[-3, 6], [2, 6]], { delta: 2 });
  for (const x of [-5, 4]) { p.ellipse(x + 0.5, -2.5, 1.7, 1.7, 'yellow', { part: 'eye', tone: 1 }); p.line([[x, -3], [x, -2]], { to: 'dark', tone: 4 }); }
  return l.finish();
}

/** The Beast of the East: horns, fangs, and hair in its eyes. */
function beast(cx, cy, neckTo) {
  const l = layer(), p = pose(l, cx, cy, 1), end = neckTo - cy;
  for (const s of [-1, 1]) p.limb([[s * 8, -7], [s * 15, -9], [s * 18, -15], [s * 15, -21]], 3.4, 0.9, 'sand', `horn${s}`);
  p.poly([[-10, 4], [10, 4], [19, 15], [20, end], [-20, end], [-19, 15]], 'purple', { part: 'body' });
  p.ellipse(0, 0, 14, 12.5, 'purple', { part: 'head' });
  for (let i = -3; i <= 3; i++) p.poly([[i * 4 - 3, -8], [i * 4 + 3, -8], [i * 4 + (i % 2 ? 1 : -1), -14 + Math.abs(i)]], 'purple', { part: `tuft${i}`, tone: 1 });
  p.poly([[-9, 2], [9, 2], [7, 9], [-7, 9]], 'dark', { part: 'mouth', tone: 4 });
  for (const x of [-8, -4, 0, 4]) p.poly([[x, 2], [x + 4, 2], [x + 2, 6]], 'snow', { part: 'teeth', tone: 0 });
  for (const x of [-6, 2]) p.poly([[x, 9], [x + 4, 9], [x + 2, 5]], 'snow', { part: 'teeth', tone: 1 });
  for (const s of [-1, 1]) {
    p.ellipse(s * 5, -3, 3.4, 3, 'yellow', { part: `eye${s}`, tone: 1 });
    p.line([[s * 5 - 1, -4], [s * 5 - 1, -2]], { to: 'dark', tone: 4 });
    p.poly([[s * 10, -8], [s * 1, -4], [s * 1, -6], [s * 9, -10]], 'purple', { part: `brow${s}`, tone: 4 });
  }
  return l.finish();
}

/** Rip Van Winkle, twenty years into his nap; `awake` for après. */
function rip(cx, cy, neckTo, awake) {
  const l = layer(), p = pose(l, cx, cy, 1), end = neckTo - cy;
  p.poly([[-10, 8], [10, 8], [17, 16], [18, end], [-18, end], [-17, 16]], 'pine', { part: 'coat' });
  p.ellipse(0, 0, 9, 9, 'sand', { part: 'face', tone: 1 });
  p.poly([[-10, 1], [-5, 4], [5, 4], [10, 1], [10, 13], [5, 24], [0, 30], [-5, 24], [-10, 13]], 'snow', { part: 'beard' });
  for (const x of [-6, -2, 2, 6]) p.line([[x, 7], [x * 0.8, 16], [x * 0.5, 23]], { delta: 1 });
  p.ellipse(-3.5, 4.5, 4.5, 2.2, 'snow', { part: 'tacheL', tone: 0 });
  p.ellipse(3.5, 4.5, 4.5, 2.2, 'snow', { part: 'tacheR', tone: 0 });
  p.ellipse(0, 2, 2.4, 2.4, 'orange', { part: 'nose', tone: 1 });
  for (const s of [-1, 1]) {
    if (awake) eye(p, s * 4, -1);
    else p.line([[s * 2, -1], [s * 4, 0], [s * 6, -1]], { delta: 3 });
    p.poly([[s * 2, -4], [s * 7, -4], [s * 7, -2], [s * 2, -3]], 'snow', { part: `brow${s}`, tone: 1 });
  }
  p.poly([[-7, -6], [-4, -17], [6, -18], [8, -6]], 'wood', { part: 'hat' });
  p.poly([[-14, -7], [14, -7], [11, -4], [-11, -4]], 'wood', { part: 'brim', ny: -0.3 });
  p.poly([[-7, -10], [8, -10], [8, -7], [-7, -7]], 'yellow', { part: 'band' });
  return l.finish();
}

/** Two rounded summits, like the camel the mountain is named for. */
const humps = (y, mat = 'purple') => layer()
  .ellipse(20, y + 26, 18, 26, mat, { part: 'h1', tone: 3 }).ellipse(45, y + 28, 18, 24, mat, { part: 'h2', tone: 3 })
  .ellipse(18, y + 10, 10, 9, 'snow', { part: 'h1', tone: 1 }).ellipse(43, y + 13, 10, 8, 'snow', { part: 'h2', tone: 1 })
  .finish();

/** The same camel out for a walk along the ridge. */
function camelWalk() {
  const l = layer();
  for (const [x, part] of [[24, 'far1'], [41, 'far2']]) l.poly([[x, 36], [x + 4, 36], [x + 3, 53], [x, 53]], 'sand', { part, tone: 3 });
  l.poly([[12, 26], [16, 25], [21, 34], [22, 42], [16, 40], [12, 32]], 'sand', { part: 'neck' })
    .ellipse(32, 36, 15, 8, 'sand', { part: 'body' })
    .ellipse(27, 28, 5.5, 7.5, 'sand', { part: 'hump1' }).ellipse(39, 28, 5.5, 7.5, 'sand', { part: 'hump2' })
    .ellipse(27, 23, 4, 3, 'wood', { part: 'hump1' }).ellipse(39, 23, 4, 3, 'wood', { part: 'hump2' });
  for (const [x, part] of [[19, 'near1'], [38, 'near2']]) l.poly([[x, 38], [x + 5, 38], [x + 4, 55], [x + 1, 55]], 'sand', { part });
  l.ellipse(11, 24, 6, 4, 'sand', { part: 'head' }).poly([[13, 22], [15, 17], [17, 22]], 'sand', { part: 'ear' })
    .poly([[7, 21], [13, 21], [13, 25], [8, 25]], 'magenta', { part: 'goggles' }).poly([[8, 22], [11, 22], [11, 24], [8, 24]], 'teal', { part: 'goggles', tone: 1 })
    .poly([[13, 29], [19, 28], [20, 32], [14, 33]], 'magenta', { part: 'scarf' })
    .poly([[46, 33], [50, 38], [50, 43], [48, 43], [47, 38]], 'wood', { part: 'tail' });
  const art = l.finish();
  return { ...art, x: art.x + 3 };
}

/** A bull elk calling from the top. */
function elkCall() {
  const l = layer(), p = pose(l, 24, 22, 1);
  for (const [side, part] of [[4, 'antlerB'], [0, 'antlerA']]) {
    p.limb([[side + 1, -2], [side + 8, -4], [side + 14, -9], [side + 15, -14]], 1.5, 0.8, 'sand', part);
    p.limb([[side + 7, -4], [side + 5, -10]], 1.1, 0.7, 'sand', part);
    p.limb([[side + 12, -7], [side + 10, -13]], 1.1, 0.7, 'sand', part);
  }
  for (const [x, part] of [[31, 'far1'], [46, 'far2']]) l.poly([[x, 38], [x + 3, 38], [x + 3, 51], [x, 51]], 'fur', { part, tone: 3 });
  l.poly([[28, 32], [47, 31], [52, 35], [50, 42], [30, 43], [26, 38]], 'wood', { part: 'body' })
    .poly([[49, 31], [53, 33], [51, 38]], 'sand', { part: 'rump' });
  for (const [x, part] of [[28, 'near1'], [44, 'near2']]) l.poly([[x, 39], [x + 4, 39], [x + 3, 53], [x, 53]], 'fur', { part });
  p.poly([[-1, 0], [4, 1], [12, 11], [8, 20], [2, 16], [0, 8]], 'fur', { part: 'mane' });
  p.poly([[4, 0], [2, 4], [-3, 1], [-8, -4], [-6, -6], [0, -3]], 'wood', { part: 'head' });
  p.line([[1, -1], [1, -1]], { to: 'dark', tone: 4 });
  return l.finish();
}

/** A bear fishing in the creek. */
function creek() {
  const l = layer().poly([[24, 40], [40, 40], [58, 64], [2, 64]], 'blue', flat(2)).poly([[28, 40], [33, 40], [28, 64], [14, 64]], 'teal', flat(1));
  for (const [x, y, w] of [[20, 58, 9], [34, 50, 8], [40, 58, 9], [27, 45, 5]]) l.line([[x, y], [x + w, y]], { to: 'snow', tone: 1 });
  return bare(l);
}
const fish = () => layer().ellipse(32, 41, 8, 3.4, 'magenta', { part: 'fish' }).poly([[38, 41], [45, 36], [45, 46]], 'magenta', { part: 'fin' })
  .line([[27, 40], [27, 40]], { to: 'dark', tone: 4 }).line([[31, 42], [36, 42]], { to: 'snow', tone: 1 }).finish();

/** The Cabriolet: a round cabin with no windows, ridden standing up. */
function cabriolet() {
  const top = layer().poly(box(30, 9, 4, 12), 'stone', { part: 'arm' }).poly(box(25, 7, 14, 4), 'stone', { part: 'grip' })
    .poly([[22, 16], [42, 16], [50, 22], [14, 22]], 'lime', { part: 'roof', ny: -0.2 })
    .poly(box(15, 22, 3, 20), 'stone', { part: 'postL' }).poly(box(46, 22, 3, 20), 'stone', { part: 'postR' }).finish();
  const tub = layer().poly([[13, 40], [51, 40], [48, 53], [16, 53]], 'lime', { part: 'tub' }).poly(box(13, 39, 38, 3), 'lime', { part: 'rail', ny: -0.4 })
    .line([[15, 46], [49, 46]], { to: 'snow', tone: 1 }).line([[15, 47], [49, 47]], { to: 'snow', tone: 2 }).finish();
  return [top, bear(32, 30, 44), tub];
}

/** Blueberries on a sprig. */
function berries(spots, r = 5) {
  const l = layer();
  for (const [x, y] of spots) l.poly([[x - r - 4, y - r], [x - 1, y - r - 3], [x + 1, y - r + 2]], 'lime', { part: `leaf${x}`, tone: 2 });
  for (const [x, y] of spots) {
    l.ellipse(x, y, r, r, 'blue', { part: `berry${x}` });
    l.line([[x - 2, y - 2], [x, y - 3], [x + 2, y - 2]], { delta: 2 }).line([[x, y - 1], [x, y - 1]], { delta: 3 });
  }
  return l.finish();
}

/** Killington Peak with the Beast climbing over the back, and the gondola it is after. */
function beastPeak() {
  const claws = layer();
  for (const x of [13, 45]) for (let i = 0; i < 3; i++) claws.poly([[x + i * 3, 36], [x + i * 3 + 3, 36], [x + i * 3 + 1, 43]], 'snow', { part: `claw${x}${i}`, tone: 0 });
  const paws = layer().ellipse(17, 35, 6.5, 5, 'purple', { part: 'pawL' }).ellipse(49, 35, 6.5, 5, 'purple', { part: 'pawR' }).finish();
  const ledge = layer().poly([[0, 41], [9, 36], [22, 37], [32, 33], [43, 37], [55, 35], [64, 41], [64, 64], [0, 64]], 'snow', flat(1))
    .poly([[0, 50], [14, 44], [26, 50], [38, 43], [52, 49], [64, 45], [64, 64], [0, 64]], 'stone', flat(3)).finish();
  const cabin = layer().poly(box(31, 44, 2, 4), 'stone', { part: 'arm' }).poly([[25, 47], [39, 47], [41, 50], [41, 56], [23, 56], [23, 50]], 'red', { part: 'cabin' })
    .poly(box(25, 49, 6, 4), 'teal', { part: 'w1', tone: 1 }).poly(box(33, 49, 6, 4), 'teal', { part: 'w2', tone: 1 }).finish();
  return [beast(32, 25, 48), ledge, paws, claws.finish(), cable(45, 41), cabin];
}

/** The Colonel's Chair, the ridge the lifts climb: here a stone armchair in the snow. */
function chair() {
  const l = layer().poly([[21, 14], [32, 10], [43, 14], [43, 36], [21, 36]], 'stone', { part: 'back' });
  l.poly([[25, 18], [32, 15], [39, 18], [39, 33], [25, 33]], 'red', { part: 'pad' }).line([[32, 17], [32, 32]], { delta: 1 });
  for (const [x, y] of [[28, 22], [36, 22], [28, 28], [36, 28]]) l.line([[x, y], [x, y]], { to: 'yellow', tone: 1 });
  l.poly(box(18, 34, 28, 7), 'red', { part: 'seat', ny: -0.4 }).poly(box(18, 40, 28, 8), 'stone', { part: 'front' });
  for (const [x, part] of [[13, 'armL'], [44, 'armR']]) l.poly(box(x, 28, 7, 20), 'stone', { part }).ellipse(x + 3.5, 28, 4.5, 3.5, 'stone', { part: `${part}top` });
  return l.ellipse(32, 11, 8, 2.4, 'snow', { part: 'cap', tone: 1 }).ellipse(16.5, 26, 4, 1.8, 'snow', { part: 'capL', tone: 1 }).ellipse(47.5, 26, 4, 1.8, 'snow', { part: 'capR', tone: 1 }).finish();
}
const snores = () => { const l = layer(); for (const [x, y, s] of [[44, 24, 3], [49, 16, 4]]) l.poly(box(x, y, s + 1, 1), 'snow', flat(0)).poly(box(x, y + s, s + 1, 1), 'snow', flat(0)).poly([[x + s, y + 1], [x + s + 1, y + 1], [x + 1, y + s], [x, y + s]], 'snow', flat(0)); return bare(l); };

export const art = {
  'camelback-base': badge('humps', 'orange', DAWN, humps(28), snowfield(50), camel(35, 28, 1, 62)),
  'camelback-summit': badge('humps', 'orange', DUSK, peak(12, 34, 18, 62), peak(53, 32, 18, 62), snowfield(50), camelWalk()),
  'camelback-apres': badge('humps', 'orange', [['orange', 4]], planks('orange'), table, mug(32, 27), camel(18, 27, -1, 53)),
  'elk-base': badge('keystone', 'pine', DAY, peak(14, 22, 20, 50), pine(10, 26, 26), pine(55, 24, 28), snowfield(50), elk(29, 33, 1, 62)),
  'elk-summit': badge('keystone', 'pine', DUSK, peak(16, 40, 22, 66), peak(52, 36, 20, 66, 'blue'), snowfield(50), elkCall()),
  'elk-apres': badge('keystone', 'pine', [['pine', 4]], planks('pine'), table, mug(33, 27), elk(19, 32, -1, 53)),
  'creek-base': badge('arch', 'lime', DAY, peak(32, 14, 26, 44), pine(10, 22, 24), pine(54, 22, 24), snowfield(42), creek(), bear(32, 32, 52), fish()),
  'creek-summit': badge('arch', 'lime', NIGHT, stars, peak(12, 30, 22, 64), peak(53, 28, 22, 64), cable(10, 8), ...cabriolet()),
  'creek-apres': badge('arch', 'lime', [['wood', 4]], planks('wood'), table, mug(34, 27), bear(19, 32, 53)),
  'attitash-base': badge('pentagon', 'blue', DAWN, peak(16, 26, 18, 52), peak(49, 28, 18, 52), snowfield(48), moose(31, 33, 1, 62), berries([[16, 53], [47, 54]], 4.5)),
  'attitash-summit': badge('pentagon', 'blue', DAY, peak(18, 26, 22, 62), peak(46, 21, 24, 62), snowfield(56), berries([[22, 47], [42, 47], [32, 38], [32, 53]], 6.5)),
  'attitash-apres': badge('pentagon', 'blue', [['blue', 4]], planks('blue'), table, mug(33, 27), moose(20, 33, -1, 53)),
  'killington-base': badge('claw', 'red', NIGHT, stars, peak(10, 28, 18, 62, 'blue'), peak(54, 28, 18, 62, 'blue'), snowfield(54), beast(32, 32, 64)),
  'killington-summit': badge('claw', 'red', DUSK, ...beastPeak()),
  'killington-apres': badge('claw', 'red', [['red', 4]], planks('red'), table, mug(36, 27), beast(21, 32, 53)),
  'hunter-base': badge('plaque', 'wood', NIGHT, stars, peak(50, 28, 20, 60, 'blue'), pine(12, 16, 40), pine(55, 30, 24), snowfield(52), rip(30, 28, 64), snores()),
  'hunter-summit': badge('plaque', 'wood', DUSK, peak(10, 32, 16, 60), peak(54, 30, 16, 60), snowfield(45), chair()),
  'hunter-apres': badge('plaque', 'wood', [['stone', 4]], planks('stone'), table, mug(36, 27), rip(20, 27, 53, true)),
};
