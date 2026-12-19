// The logo mark (goggles over a sunset peak) as a 32x32 pixel map.
// Load after colors.js in the browser.
(function (root) {
  const C = typeof require === 'function' ? require('./colors.js') : root.BrandColors;
  const SIZE = 32;
  const PALETTE = {
    K: C.ink, // outline
    M: C.magenta, m: '#b8146a', O: '#ff8a4c', Y: C.yellow, // sunset and goggle frame
    T: C.teal, l: '#a8fff2', N: '#009b8a', // lens
    W: C.offWhite, w: '#c9d6f2', B: C.blue, P: C.purple, // snow and rock
  };
  const ROWS = [
    '................................',
    '................................',
    '.............MMMMMM.............',
    '..........MMMMMMMMMMMM..........',
    '........MMMMMMMMMMMMMMMM........',
    '.......MMMMMMMMKKMMMMMMMM.......',
    '.....MMMMMMMMMKWWKMMMMMMMMM.....',
    '....MMMMMMMMMMKWWKMMMMMMMMMM....',
    '....MMMMMMMMMKWWWwKMMMMMMMMM....',
    '...OOOOOOOOOOKWWWwKOOOOOOOOOO...',
    '..MMMMMMMMMMKWWWWwwKMMMMMMMMMM..',
    '..OOOOOOOOOKWWWWWwwwKOOOOOOOOO..',
    '..OOOOOOOOOKWWWWWwwwKOOOOOOOOO..',
    '.OOOOKOOOOKWBWWBWwPwwKOOOOKOOOO.',
    '.YYYKWKYYKWBBWBBWPPwPPKYYKWKYYY.',
    '.OOKWWwKOKBBBBBBBPPPPPKOKWWwKOO.',
    '.YKWWWwwKBBBBBBBBPPPPPPKWWWwwKY.',
    '.KWWWWwwKKKKKKKKKKKKKKKKWWWwwwK.',
    '.KWBWWKKMMMMMMMMMMMMMMMMKKWPwwK.',
    'KWBBWKMMKKKKKKKKKKKKKKKKMMKPwPPK',
    'BBBBBKMKTlTTTTTTTTTTTTNKKMKPPPPP',
    'BBBBBKMKlTTTTTTTTTTTTNNNKMKPPPPP',
    'BBBBKKMKTTTTlTTTTTTTNNNNKMKKPPPP',
    'BBBBKKMKTTTlTTTTTTTNNNNNKMKKPPPP',
    'BBBKBKmmKTTTTTKKKKTNNNNKmmKPKPPP',
    'BBBKBBKKmKKKKKmmmmKKKKKmKKPPKPPP',
    'BBKBBBBBKKKKKKKBBKKKKKKKPPPPPKPP',
    'BKBBBBBBBBBBBBBBBPPPPPPPPPPPPPKP',
    'BKBBBBBBBBBBBBBBBPPPPPPPPPPPPPKP',
    'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK',
    '................................',
    '................................',
  ];

  function drawLogo(ctx, scale) {
    ROWS.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = PALETTE[row[x]];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    });
  }

  const api = { SIZE, PALETTE, ROWS, drawLogo };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Logo = api;
})(this);
