// The rider's shapes, one function per slot, and how to cut a drawn rider into one
// pixel map per slot. Used by make-avatar.mjs (the standard outfit) and make-gear.mjs.
import { createRequire } from 'node:module';

import { Layer } from './pixel-layer.mjs';

const { W, H, KEYS } = createRequire(import.meta.url)('../avatar/avatar.js');

/** The standard outfit. Each draws on the layer it is given. */
export const STANDARD = {
  pants: (l) => l
    // Pants: waist, then two legs with a gap, cuffs over the boots.
    .poly([[30, 70], [66, 70], [66, 86], [30, 86]], 'pants', { part: 'pants' })
    .poly([[30, 84], [47, 84], [46, 104], [31, 104]], 'pants', { part: 'pants' })
    .poly([[49, 84], [66, 84], [65, 104], [50, 104]], 'pants', { part: 'legR' })
    .poly([[29, 98], [47, 98], [47, 106], [29, 106]], 'pants', { part: 'cuffL' })
    .poly([[49, 98], [67, 98], [67, 106], [49, 106]], 'pants', { part: 'cuffR' })
    .line([[33, 91], [37, 93], [40, 92]]).line([[41, 94], [44, 92]])
    .line([[53, 92], [57, 94], [60, 93]]).line([[61, 95], [63, 93]])
    .line([[34, 87], [34, 96]], { delta: -1 }).line([[52, 87], [52, 96]], { delta: -1 }),
  boots: (l) => l
    // Boots, with a strap and laces.
    .poly([[29, 105], [46, 105], [47, 112], [46, 117], [27, 117], [27, 111]], 'boots')
    .poly([[50, 105], [67, 105], [69, 111], [69, 117], [50, 117], [49, 112]], 'boots')
    .line([[28, 115], [46, 115]], { to: 'frame', tone: 2 }).line([[50, 115], [68, 115]], { to: 'frame', tone: 2 })
    .line([[29, 109], [46, 109]], { delta: 2 }).line([[50, 109], [67, 109]], { delta: 2 })
    .line([[35, 106], [40, 106]], { to: 'trim', tone: 1 }).line([[56, 106], [61, 106]], { to: 'trim', tone: 1 }),
  jacket: (l) => l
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
    .line([[36, 34], [60, 34]], { delta: -1 }),
  mittens: (l) => l
    // Mittens: left hangs, right grips the board.
    .ellipse(25, 73, 6.5, 6.5, 'mittens', { part: 'mittL' })
    .ellipse(30.5, 70.5, 2.5, 3.5, 'mittens', { part: 'thumbL' })
    .line([[20, 70], [30, 69]], { delta: 1 })
    .ellipse(77, 67, 6.5, 6.5, 'mittens', { part: 'mittR' })
    .line([[73, 69], [81, 69]], { delta: 1 }).line([[73, 72], [80, 72]], { delta: 1 }),
  // Behind the face, then the ear pads in front of it.
  shell: (l) => l
    .ellipse(48, 17, 17.5, 16, 'helmet', { part: 'helmet' })
    .line([[42, 5], [42, 9]], { delta: 2 }).line([[48, 3], [48, 8]], { delta: 2 }).line([[54, 5], [54, 9]], { delta: 2 })
    .line([[36, 10], [40, 6]], { delta: -2 }),
  face: (l) => l
    .ellipse(48, 30.5, 12.5, 9.5, 'skin', { part: 'face' })
    // Nose, mouth and cheeks, below the goggles.
    .line([[49, 29], [49, 31]], { delta: 1 }).line([[46, 32], [49, 32]], { delta: 1 })
    .line([[45, 35], [51, 35]], { delta: 2 })
    .line([[40, 36], [42, 38]], { delta: 1 }).line([[56, 36], [54, 38]], { delta: 1 }).line([[46, 38], [50, 38]], { delta: 1 }),
  helmet: (l) => l
    .ellipse(33, 26, 4, 7, 'helmet', { part: 'earL' })
    .ellipse(63, 26, 4, 7, 'helmet', { part: 'earR' }),
  goggles: (l) => l
    .poly([[29, 17], [67, 17], [67, 23], [29, 23]], 'frame', { part: 'strap', round: 0.5 })
    .poly([[33, 14], [63, 14], [66, 17], [66, 25], [59, 28], [53, 27], [48, 25], [43, 27], [37, 28], [30, 25], [30, 17]],
      'frame', { part: 'goggles', round: 0.7 })
    .poly([[35, 16], [61, 16], [64, 18], [64, 24], [58, 26], [53, 25], [48, 23], [43, 25], [38, 26], [32, 24], [32, 18]],
      'goggles', { part: 'lens', round: 0.8 })
    .line([[36, 23], [41, 17]], { delta: -2 }).line([[38, 24], [43, 18]], { delta: -2 }).line([[53, 23], [57, 18]], { delta: -1 })
    .line([[36, 17], [60, 17]], { delta: 1 }),
  board: (l) => l
    .ellipse(83, 20, 9, 8, 'board', { part: 'board' })
    .ellipse(83, 110, 9, 8, 'board', { part: 'board' })
    .poly([[74, 20], [92, 20], [92, 110], [74, 110]], 'board', { part: 'board' })
    .band(13, 16, 'board', 'trim')
    .band(40, 43, 'board', 'art').band(46, 47, 'board', 'art')
    .band(84, 85, 'board', 'art').band(88, 91, 'board', 'art')
    .poly([[75, 28], [91, 28], [91, 34], [75, 34]], 'frame', { round: 0.7 })
    .poly([[75, 94], [91, 94], [91, 100], [75, 100]], 'frame', { round: 0.7 })
    .line([[77, 31], [89, 31]], { delta: -2 }).line([[77, 97], [89, 97]], { delta: -2 })
    .line([[77, 18], [77, 60]], { delta: -1 }).line([[90, 24], [90, 108]], { delta: 1 }),
  skis: (l) => {
    for (const x of [77, 87]) {
      l.ellipse(x, 18, 4, 6, 'board', { part: `ski${x}` })
        .poly([[x - 4, 18], [x + 4, 18], [x + 4, 115], [x - 4, 115]], 'board', { part: `ski${x}` })
        .poly([[x - 4, 64], [x + 4, 64], [x + 4, 72], [x - 4, 72]], 'frame', { round: 0.6 })
        .line([[x - 2, 66], [x + 2, 66]], { delta: -2 });
    }
    return l.band(13, 15, 'board', 'trim').band(36, 39, 'board', 'art').band(96, 97, 'board', 'art');
  },
};

// Who is drawn over whom. The helmet's shell goes behind the face.
const BODY = ['pants', 'boots', 'jacket', 'mittens'];
const HEAD = ['shell', 'face', 'helmet', 'goggles'];

/** A blank drawing the size of the rider, with its own part order. */
export const blank = (keys = KEYS) => new Layer({ W, H, KEYS: keys }, { drawn: 0, order: new Map() });

function scene(steps, outfit, keys, only) {
  const l = blank(keys);
  for (const step of steps) {
    l.slot = step === 'shell' ? 'helmet' : step;
    if (!only || l.slot === only) outfit[step]?.(l);
  }
  return l;
}

/**
 * One slot's pixels, cut from the whole drawn rider so shadows fall as they
 * should. It keeps what a later slot covers, in case a smaller piece is worn there.
 */
export function cut(slot, outfit = STANDARD, keys = KEYS) {
  const steps = BODY.includes(slot) ? BODY : HEAD;
  const whole = scene(steps, outfit, keys).shade();
  const alone = scene(steps, outfit, keys, slot).shade();
  const later = steps.slice(steps.lastIndexOf(slot) + 1);
  const out = blank(keys);
  for (const [at, p] of alone.px) {
    const top = whole.px.get(at);
    if (top.slot === slot) out.px.set(at, top);
    else if (later.includes(top.slot)) out.px.set(at, p);
  }
  return out;
}
