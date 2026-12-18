// Layered 16-bit snowboarder avatar. Each layer is a pixel map drawn at (x, y);
// the idle animation only moves layers, so swapping a layer's colors or rows
// (helmet, jacket, board...) animates for free.
(function (root) {
  const W = 32, H = 41;

  // Sweetie 16 palette by GrafxKid (free to use), plus darker/lighter ramps
  // so every material has a lit left side and a shaded right side.
  const PALETTE = {
    K: '#140c1c', // outline
    X: 'rgba(0,0,0,0.4)', // ground shadow
    H: '#b13e53', h: '#ef7d57', d: '#73172d', // helmet
    G: '#333c57', L: '#41a6f6', l: '#73eff7', N: '#29366f', // goggles
    S: '#f4b494', s: '#c97c5d', c: '#a05b47', // skin, shade, stubble
    J: '#3b5dc9', i: '#5b7fe0', j: '#29366f', Z: '#94b0c2', T: '#38b764', t: '#257179', // jacket
    M: '#b13e53', m: '#73172d', // mittens
    P: '#566c86', Q: '#7a90aa', p: '#333c57', // pants
    B: '#5d275d', b: '#29366f', // boots
    W: '#ffcd75', v: '#fff2c2', y: '#d9a04e', w: '#a7f070', D: '#333c57', // board
  };

  const boardRows = [];
  for (let r = 0; r < 34; r++) {
    if (r === 0 || r === 33) boardRows.push('.KKKK.');
    else if (r === 6 || r === 27) boardRows.push('KwwwyK');
    else if (r === 11 || r === 13 || r === 20 || r === 22) boardRows.push('KDDDDK');
    else if (r === 12 || r === 21) boardRows.push('KDvWDK');
    else boardRows.push(r === 1 ? 'KvvWyK' : 'KvWWyK');
  }

  const torso = 'KiJjiJJJJZJJJjjjjK';
  const LAYERS = {
    shadow: { x: 5, y: 38, rows: [
      '..XXXXXXXXXXXXXXXXXXXX..',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
      '..XXXXXXXXXXXXXXXXXXXX..',
    ] },
    board: { x: 24, y: 6, rows: boardRows },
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

  // Idle: head nods down 2px and back, one offset per frame.
  const IDLE = { fps: 6, frames: [{ head: 0 }, { head: 1 }, { head: 2 }, { head: 1 }] };

  function drawAvatar(ctx, frameIndex, scale) {
    const frame = IDLE.frames[frameIndex % IDLE.frames.length];
    for (const name of ORDER) {
      const layer = LAYERS[name];
      const dy = frame[name] || 0;
      layer.rows.forEach((row, ry) => {
        for (let rx = 0; rx < row.length; rx++) {
          const color = PALETTE[row[rx]];
          if (!color) continue;
          ctx.fillStyle = color;
          ctx.fillRect((layer.x + rx) * scale, (layer.y + ry + dy) * scale, scale, scale);
        }
      });
    }
  }

  const api = { W, H, PALETTE, LAYERS, ORDER, IDLE, drawAvatar };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Avatar = api;
})(this);
