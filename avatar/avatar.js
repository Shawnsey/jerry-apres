// Layered 16-bit snowboarder avatar. Each layer is a pixel map drawn at (x, y);
// the idle animation only moves layers, so swapping a layer's colors or rows
// (helmet, jacket, board...) animates for free.
(function (root) {
  const W = 32, H = 41;

  const C = typeof require === 'function' ? require('../brand/colors.js') : root.BrandColors;

  // What a rider can choose, as [lit, base, shaded]. profiles.avatar stores the names.
  const SHADES = {
    magenta: ['#ff74b8', C.magenta, '#b8146a'],
    blue: ['#6aa6ff', C.blue, '#1a56c4'],
    purple: ['#9260f2', C.purple, '#48199f'],
    teal: ['#a8fff2', C.teal, '#009b8a'],
    yellow: ['#ffee80', C.yellow, '#e0a800'],
    offWhite: ['#ffffff', C.offWhite, '#d8c8a8'],
  };
  const SKINS = {
    light: ['#f4b494', '#c97c5d', '#a05b47'],
    tan: ['#dc9a6c', '#b0714a', '#8a5236'],
    brown: ['#a86b45', '#84502f', '#643a22'],
    deep: ['#7a4a30', '#5c3421', '#452617'],
  };
  const DEFAULT_LOOK = { helmet: 'magenta', goggles: 'teal', jacket: 'blue', pants: 'purple',
    mittens: 'magenta', boots: 'teal', board: 'yellow', skin: 'light' };

  // A look can come from another user's row, so anything unknown falls back.
  function normalizeLook(look) {
    const out = {};
    for (const key of Object.keys(DEFAULT_LOOK)) {
      const table = key === 'skin' ? SKINS : SHADES;
      const value = look && look[key];
      out[key] = typeof value === 'string' && Object.prototype.hasOwnProperty.call(table, value)
        ? value : DEFAULT_LOOK[key];
    }
    return out;
  }

  // The default look is the original art, including its hand-picked shades.
  function paletteFor(look) {
    const l = normalizeLook(look);
    const changed = (key) => l[key] !== DEFAULT_LOOK[key];
    const out = Object.assign({}, PALETTE);
    const paint = (key, chars, shades) => {
      if (changed(key)) chars.forEach((ch, i) => { if (ch) out[ch] = shades[i]; });
    };
    paint('helmet', ['h', 'H', 'd'], SHADES[l.helmet]);
    paint('goggles', ['l', 'L', 'N'], SHADES[l.goggles]);
    paint('jacket', ['i', 'J', 'j'], SHADES[l.jacket]);
    paint('pants', ['Q', 'P', 'p'], SHADES[l.pants]);
    paint('mittens', [null, 'M', 'm'], SHADES[l.mittens]);
    paint('boots', [null, 'B', 'b'], SHADES[l.boots]);
    paint('board', ['v', 'W', 'y'], SHADES[l.board]);
    paint('skin', ['S', 's', 'c'], SKINS[l.skin]);
    // The chest stripe has to stand out from a teal jacket.
    if (l.jacket === 'teal') [out.T, out.t] = [C.yellow, SHADES.yellow[2]];
    return out;
  }

  // Brand colors plus lighter/darker shades, so every material has a lit left
  // side and a shaded right side. Outline and skin are sprite-only colors.
  const PALETTE = {
    K: '#140c1c', // outline
    X: 'rgba(0,0,0,0.4)', // ground shadow
    H: C.magenta, h: '#ff74b8', d: '#b8146a', // helmet
    G: C.ink, L: C.teal, l: '#a8fff2', N: '#009b8a', // goggles
    S: '#f4b494', s: '#c97c5d', c: '#a05b47', // skin, shade, stubble
    J: C.blue, i: '#6aa6ff', j: '#1a56c4', Z: C.offWhite, T: C.teal, t: '#009b8a', // jacket
    M: C.magenta, m: '#b8146a', // mittens
    P: C.purple, Q: '#9260f2', p: '#48199f', // pants
    B: C.teal, b: '#009b8a', // boots
    W: C.yellow, v: C.offWhite, y: '#e0a800', w: C.teal, D: C.magenta, // board
  };

  const boardRows = [];
  for (let r = 0; r < 34; r++) {
    if (r === 0 || r === 33) boardRows.push('.KKKK.');
    else if (r === 6 || r === 27) boardRows.push('KwwwyK');
    else if (r === 11 || r === 13 || r === 20 || r === 22) boardRows.push('KDDDDK');
    else if (r === 12 || r === 21) boardRows.push('KDvWDK');
    else boardRows.push(r === 1 ? 'KvvWyK' : 'KvWWyK');
  }

  const skiRows = [];
  for (let r = 0; r < 33; r++) {
    if (r === 0) skiRows.push('.K...K.');
    else if (r === 32) skiRows.push('KKK.KKK');
    else if (r === 1) skiRows.push('KvK.KvK');
    else if (r === 16 || r === 17) skiRows.push('KKKKKKK'); // binding strap
    else if (r === 8 || r === 9 || r === 26) skiRows.push('KDK.KDK');
    else skiRows.push('KWK.KWK');
  }
  // Light shaft, so the pole shows against the dark background.
  const poleRows = ['KKK', ...Array(11).fill('.Z.'), 'KKK', '.Z.'];

  const torso = 'KiJjiJJJJZJJJjjjjK';
  const LAYERS = {
    shadow: { x: 5, y: 38, rows: [
      '..XXXXXXXXXXXXXXXXXXXX..',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
      '..XXXXXXXXXXXXXXXXXXXX..',
    ] },
    board: { x: 24, y: 6, rows: boardRows },
    skis: { x: 24, y: 6, rows: skiRows },
    poles: { x: 5, y: 25, rows: poleRows },
    body: { x: 7, y: 12, rows: [
      '..KKKKKKKKKKKKKK..',
      '.KiiiiiiiZiiiJJjK.',
      torso, torso, torso,
      'KiJjTTTTTZTTTtjjjK',
      torso, torso, torso, torso, torso, torso,
      'KMmjJJJJJZJJJjjmMM',
      'KMmjjjjjjjjjjjjmmM',
      '.KKKQPPPPPPPPpKKK.',
      '...KQPPPPPPPPpK...',
      '...KQPPPPPPPPpK...',
      '...KQPPpKKQPPpK...',
      '...KQPPpKKQPPpK...',
      '...KQPPpKKQPPpK...',
      '...KQPPpKKQPPpK...',
      '...KQPPpKKQPPpK...',
      '...KQPPpKKQPPpK...',
      '...KQPPpKKQPPpK...',
      '...KBBBbKKBBBbK...',
      '..KBBBBbKKBBBBbK..',
      '..KbbbbbKKbbbbbK..',
      '..KKKKKKKKKKKKKK..',
    ] },
    head: { x: 10, y: 0, rows: [
      '...KKKKKK...',
      '..KhhHHHdK..',
      '.KhHHHHHHdK.',
      '.KHHHHHHddK.',
      'KdGGGGGGGGdK',
      'KGlLLLLLLNGK',
      'KGLlLLLLNNGK',
      'KdGGGGGGGGdK',
      '.KSSSSSSSsK.',
      '.KSSSSSSSsK.',
      '.KSSSKKSSsK.',
      '..KccSSccK..',
      '...KKKKKK...',
    ] },
  };

  // Draw order back to front. The head is last so the nod overlaps the collar.
  const ORDER = ['shadow', 'board', 'body', 'head'];

  const orderFor = (riderType) =>
    riderType === 'ski' ? ['shadow', 'skis', 'body', 'poles', 'head'] : ORDER;

  // Idle: head nods down 2px and back, one offset per frame.
  const IDLE = { fps: 6, frames: [{ head: 0 }, { head: 1 }, { head: 2 }, { head: 1 }] };

  function drawAvatar(ctx, frameIndex, scale, look, riderType) {
    const frame = IDLE.frames[frameIndex % IDLE.frames.length];
    const palette = paletteFor(look);
    for (const name of orderFor(riderType)) {
      const layer = LAYERS[name];
      const dy = frame[name] || 0;
      layer.rows.forEach((row, ry) => {
        for (let rx = 0; rx < row.length; rx++) {
          const color = palette[row[rx]];
          if (!color) continue;
          ctx.fillStyle = color;
          ctx.fillRect((layer.x + rx) * scale, (layer.y + ry + dy) * scale, scale, scale);
        }
      });
    }
  }

  const api = { W, H, PALETTE, LAYERS, ORDER, IDLE, SHADES, SKINS, DEFAULT_LOOK,
    normalizeLook, paletteFor, orderFor, drawAvatar };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Avatar = api;
})(this);
