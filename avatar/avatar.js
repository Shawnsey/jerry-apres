// Layered 16-bit snowboarder avatar. Each layer is a pixel map drawn at (x, y);
// the idle animation only moves layers, so swapping a layer's colors or rows
// (helmet, jacket, board...) animates for free.
(function (root) {
  const W = 32, H = 40;

  // Sweetie 16 palette by GrafxKid (free to use).
  const PALETTE = {
    K: '#1a1c2c', // outline
    H: '#b13e53', h: '#ef7d57', // helmet, highlight
    G: '#333c57', L: '#41a6f6', l: '#73eff7', // goggle frame, lens, shine
    S: '#f4b494', s: '#c97c5d', // skin, shade/stubble
    J: '#3b5dc9', j: '#29366f', Z: '#94b0c2', T: '#38b764', // jacket, shade, zipper, stripe
    M: '#b13e53', // mittens
    P: '#566c86', p: '#333c57', // pants
    B: '#5d275d', b: '#29366f', // boots
    W: '#ffcd75', w: '#a7f070', D: '#333c57', // board, stripe, bindings
  };

  const boardRows = [];
  for (let r = 0; r < 34; r++) {
    if (r === 0 || r === 33) boardRows.push('.KKKK.');
    else if (r === 6 || r === 27) boardRows.push('KwwwwK');
    else if (r === 11 || r === 13 || r === 20 || r === 22) boardRows.push('KDDDDK');
    else if (r === 12 || r === 21) boardRows.push('KDWWDK');
    else boardRows.push('KWWWWK');
  }

  const torso = 'KJJjJJJJJZJJJJjJJK';
  const LAYERS = {
    board: { x: 24, y: 6, rows: boardRows },
    body: { x: 7, y: 12, rows: [
      '..KKKKKKKKKKKKKK..',
      '.KJJJJJJJZJJJJJJK.',
      torso, torso, torso,
      'KJJjTTTTTZTTTTjJJK',
      torso, torso, torso, torso, torso, torso,
      'KMMjJJJJJZJJJJjMMM',
      'KMMjjjjjjjjjjjjMMM',
      '.KKKPPPPPPPPPPKKK.',
      '...KPPPPPPPPPPK...',
      '...KPPPPPPPPPPK...',
      '...KPPPPKKPPPPK...',
      '...KPPPpKKPPPpK...',
      '...KPPPpKKPPPpK...',
      '...KPPPpKKPPPpK...',
      '...KPPPpKKPPPpK...',
      '...KPPPpKKPPPpK...',
      '...KPPPpKKPPPpK...',
      '...KBBBBKKBBBBK...',
      '..KBBBBBKKBBBBBK..',
      '..KbbbbbKKbbbbbK..',
      '..KKKKKKKKKKKKKK..',
    ] },
    head: { x: 10, y: 0, rows: [
      '...KKKKKK...',
      '..KHHHHhhK..',
      '.KHHHHHHhhK.',
      '.KHHHHHHHHK.',
      'KHGGGGGGGGHK',
      'KGLLLLLLLlGK',
      'KGLlLLLLLLGK',
      'KHGGGGGGGGHK',
      '.KSSSSSSSSK.',
      '.KSSSSSSSSK.',
      '.KSSSKKSSSK.',
      '..KsSSSSsK..',
      '...KKKKKK...',
    ] },
  };

  // Draw order back to front. The head is last so the nod overlaps the collar.
  const ORDER = ['board', 'body', 'head'];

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
