// The logo mark (goggles over a sunset peak) as a 96x96 pixel map, one key per pixel.
// The rows are generated: change the shapes in tools/make-logo.mjs and rerun it.
// Load after colors.js in the browser.
(function (root) {
  const C = typeof require === 'function' ? require('./colors.js') : root.BrandColors;
  const SIZE = 96;
  const PALETTE = {
    K: C.ink, // outline
    h: '#ff74b5', M: C.magenta, m: '#b8146a', // sky and goggle frame
    r: '#ff5c70', O: '#ff8a4c', A: '#ffb02e', Y: C.yellow, y: '#ffee7a', // sunset, top to bottom
    H: '#ffffff', W: C.offWhite, w: '#c9d6f2', s: '#9fb0e0', // snow
    b: '#6ba4ff', B: C.blue, n: '#1b56c4', // lit rock
    q: '#9360f2', P: C.purple, v: '#48189c', // shaded rock
    l: '#a8fff2', T: C.teal, N: '#009b8a', g: '#0f4f5c', // lens
  };
  const ROWS = [
    // <rows>
    '................................................................................................',
    '................................................................................................',
    '................................................................................................',
    '................................................................................................',
    '.........................................hhhhhhhhhhhhhh.........................................',
    '.....................................hhhhhhhhhhhhhhhhhhhhhh.....................................',
    '.................................hhhhhhhhhhhhhhhhhhhhhhhhhhhhhh.................................',
    '...............................hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh...............................',
    '.............................hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh.............................',
    '...........................hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh...........................',
    '.........................hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh.........................',
    '.......................hhhhhhhhhhhhhMMMMMMMMMhhhhhhhhhhhhhMMMMMMMMMMMMhhh.......................',
    '......................hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh......................',
    '.....................MMMMMMMMMMMMMMMMMMMMMMMMMMKMMMMMMhhhhhhhhhhhhhMMMMMMMM.....................',
    '...................MMMMMMMMMMMhhhhhhhhhhhhhhMMKHKMMMMMMMMMMMMMMMMMMMMMMMMMMMM...................',
    '..................MMMMMMMMMMMMMMMMMMMMMMMMMMMKWHwKMMMMMMMMMMhhhhhhMMMMMMMMMMMM..................',
    '.................MMMMMhhhhhhhhhMMMMMMMMMMMMMKWWHwwKMMMMMMMMMMMMMMMMMMMMMMMMMMMM.................',
    '................MMMMMMMMMMMMMMMMMMMMMMMMMMMMKWWHwwwKMMMMMMMMMMMMMMMMMMMMMMMMMMMM................',
    '...............MMMMMMMMMMMMMMMMMMMMMMMMMMMMKWWWHwwwKMMMMMMMMMMMMMMMMMMMMMMMMMMMMM...............',
    '..............MMMMMMMMMMMMMMMMMMMMMMMMMMMMMKWWWHHwwwKMMMMMMMMMMMMMMMMMMMMMMMMMMMMM..............',
    '..............MMMMMMMMMMMMMMMMMMMMMMMMMMMMKWWWWHHwwwKMMMMMMMMMMMMMMMMMMMMMMMMMMMMM..............',
    '.............MMMMMMMMMMMMMMMMMMMMMMMMMMMMMKWWWWWHwwwwKMMMMMMMMMMMMMMMMMMMMMMMMMMMMM.............',
    '............MMMMMMrrrrrrMMMMMMMMMMMMMMMMMKWWWWWWHHwwwKMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM............',
    '...........MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMKWWWWWWHHwwwwKMMMMMrrrrrrrrMMMMMMMMMMMMMMMMM...........',
    '...........MrrrrrrrrrrrrrMMMMMMMMMMMMMMMKWWWWWWWWHwwwwKMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM...........',
    '..........MMMMMMMMMMMMMMMMMMMMrrrrrrrrMKWWWWWWWWHHwwwwwKMMMMMMMMMMrrrrrrrrrrrrrrrrMMMM..........',
    '..........MMMMMMMMMMMMMMMMMMMMMMMMMMMMKWWWWWWWWWHwwwwwwwKMMMMMMMMMMMMMMMMMMMMMMMMMMMMM..........',
    '.........rrrrrrrrrrrrrrrrrrrrrrrrrrrrKWWWWWWWWWHHwwwwwsssKrrrrrrrrrrrrrrrrrrrrrrrrrrrrr.........',
    '.........MMMMMMMMMMrrrrrrrrrrrrrrrrrrKWWWWWWWWWHwwwwwwssssKrrrrrrrrrrrMMMMMMMMMrrrrrrrr.........',
    '........rrrrrrrrrrrrrrrrrrrrrrrrrrrrKWWWWWWWWWHHwwwwwsssssKMMMMMrrrrrrrrrrrrrrrrrrrrrrrr........',
    '........rrrrrrrrrrrrrrrrrrrrrrrrrrrrKWWWWWWWWWHwwwwwwwsssssKrrrrrrrrrrrrrrrrrrrrrrrrrrrr........',
    '.......rrrrrrrrrrrrrrrrrrrrrrrrrrrrKWWWWWWWWWWHHwwwwwwsssssKrrrrrrrrrrrrrrrrrrrrrrrrrrrrr.......',
    '.......rrrrrrrrrrrrrrrrrrrrrrrrrrrrKWWWWWWWWWWHHwwwwwwssssssKrOOOOOOOOOrrrrrrrrrrrrrrrrrr.......',
    '......rrrrrrrrrrrrrrrrrrrrOOOOOOOrrKWWWWWWWWWWWHHwwwwwssssssKrrrrrrrrrrrrrrrrrrrrrrrrrrrrr......',
    '......OOOOOOOOOOOOOOOrrrrrrrrrrrrrKWWWWWWWWWWWWHHwwwwwsssssssKrrrrrrrrrrOOOOOOOOOOOrrrrrrr......',
    '......rrrrrrrrrrrrrrrrrrrrrrrrrrrrKWWWWWWWWWWWWWHHwwwwwssssssKrrrrrrrrrrrrrrrrrrrrrrrrrrrr......',
    '......OOOOOOOOOOOOOOOOOOOOOOOOOOOKWWWWWWWWWWWWWWHHwwwwwwssssssKOOOOOOOOOOOOOOOOOOOOOOOOOOO......',
    '.....OOOOOrrrrrrrrrOOOOOOOOOOOOOKWWWWWWWWWWWWWWWWHwwwwwwwssssssKOOOOOOOOOOOOOOrrrrrrrrrrrrO.....',
    '.....OOOOOOOOOOOOOOOOOOOOOOOrrrrKWWWWWWWWWWWWWWWHHwwwvwwsssssssKOOOOOOOOOOOOOOOOOOOOOOOOOOO.....',
    '.....OOOOOOOOOOOOOOOOOOOOOOOOOOKWWWWWWWWWBBWWWWWHHwwwvqsssssssssKOOOOOOOOOOOOOOOOOOOOOOOOOO.....',
    '.....OOOOOOOOOOOOOOOOOOOOOOOOOKWWWWWWWWWWBBBWWWHHwwwPPPssssssssssKOOOOOOOOOOOOOOOOOOOOOOOOO.....',
    '....OOOOOOOOOOOOOOOOOKKOOOOOOOKWWWWWWWWWWBBBBWWHHwwwPvvssssPPsssssKOOOOOOKKOOOOOOOOOOOOOOOOO....',
    '....OOOOOOOOOOOOOOOOKHwKOOOOOKWWWWWWbWWWBBBBBWHHPPwwvvvqsssPPsssssKOOOOOKHwKOOOOOOOOOOOOOOOO....',
    '....AAAAAAAAAOOOOOOKWHwKOOOOKWWWWWWWbbWWBBBBBWHHPPPPPvvqssPPPPsssssKOOOKWHwwKOAAAAAAAAAAAAAA....',
    '....OOOOOOOOOOOOOOOKWHwwKOOKWWWWWWWbbBWWBBBBnnHPPPPPPvvvssPPPPssssvqKOOKWHwwKOOOOOOOOOOOOOOO....',
    '....AAAAAAAAAAAAAAKWWHwwwKAKWWWWWWBbbbWBBBBBBBHHPPPPPPPPPqqqPPsssPPPKAKWWHwwKAAAAAAAAAAAAAAA....',
    '....AAAAAAAAAAAAAAKWWHHwwKKWWBWWWWnbbBBBBBBBnnHHqPPPPPPvvvqqPPPssPPvvKWWWHHwwKAAAAAAOOOOOOOO....',
    '....OOOOOOOAAAAAAAKWWHHwwwKWBBBWWnbbbBBBBBBBnnbHqPPPPPPPvvqqqPPssPPvKWWWWHHwwKAAAAAAAAAAAAAA....',
    '....AAAAAAAAAAAAAKWWWWHHwwwKBBBWWnbbBBBBBBBnnbbbqqPPPPPPvvvqqPPPPPPKWWWWWWHwwKAAAAAAAAAAAAAA....',
    '....AAAAAAAAAAAAAKWWWWHKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKWHHwwKAAAAAAAAAAAAA....',
    '....AAAAAAAAAAAAAKWWWWKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKHHwwKAAAAAAAAAAAAA....',
    '....AAAAAAAAAAAAKWWWWKKOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOKKHwwwKAAAAAAAAAAAA....',
    '....YYYYYYYAAAAKWWWWKKOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOKKwwwwKAYYYYYYYYYY....',
    '....AAAAAAAAAAAKWWWKKhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhKKwwwKAAAAAAAAAAA....',
    '....YYYYYYYYYYKWWWKKMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMKKwwwKYYYYYYYYYY....',
    '....YYYYYYYYYKWWWKKhMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMmKKwwsKYYYYYAAAA....',
    '....AAAAAYYYYKWWWKKhMMMMMMKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKMMMMMMMmKKwssKYYYYYYYYY....',
    '....YYYYYYYYYKKKKKhhMMMMMKgggggggggggggggggggggggggggggggggggggggggggKMMMMMMmmKKKKKYYYYYYYYY....',
    '....YYYYYYYYKKhhKKhhMMMMKllllllTTTTTTTTTTTTTTTTTTTNNNNNNNNNNBBBBBBBBnnKMMMMMmmKKMMKKYYYYYYYY....',
    '....YYYYYYYYKKhhKKhhMMMKllllllTTTTTTTTTTTTTTTTTTTNNNNNNNNNNBBBBBBBBnnnnKMMMMmmKKMMKKYYYYYYYY....',
    '....YYYYYYYYKKhhKKhhMMMKlllllTTTTTTTHllTTlTTTTTTNNNNNNNNNNBBBBBBbbnnnnnnKMMMmmKKMMKKYYYYYYYY....',
    '....YYYYYYYKWKMMKKhhMMMKlllllTTTTTTHllTTlTTTTTTTNNNNNNNNNNBBBBBbbBnnnnnnKMMMmmKKmmKsKYYYyyyy....',
    '....yyyyYYYKWKMMKKhhMMMKllllTTTTTTTHllTTlTTTTTTNNNNNNNNNNBBBBBBbbnnnnnnnKMMMmmKKmmKsKYYYYYYY....',
    '....YYYYYYYKWKMMKKhhMMMKlllTTTTTTTHllTTlTTTTTTNNNNNNNNNNBBBBBBbbnnnnnnnnKMMMmmKKmmKsKYYYYYYY....',
    '....yyyyyyKWWKMMKKhhMMMKlllTTTTTTHllTTlTTTTTTTNNNNNNNNNNBBBBBbbBnnnnnnnnKMMMmmKKmmKssKyyyyyy....',
    '....yyyyyyKWBKMMKKhhMMMKllTTTTTTTHllTTlTTTTTTNNNNNNNNNNBBBBBBbbnnnnnnnnPKMMMmmKKmmKssKyyyyyy....',
    '....yyyyyKWWnKMMKKhhMMMKlTTTTTTTHllTTlTTTTTTNNNNNNNNNNBBBBBBbbnnnnnnnnPPKMMMmmKKmmKsssKyyyyy....',
    '....yyyyyKWnnKMMKKhhMMMKTTTTTTTHllTTlTTTTTTNNNNNNNNNNBBBBBBbbnnnnnnnnPPPKMMMmmKKmmKsssKyyyyy....',
    '....yyyyKWWnbKMMKKhhMMMKTTTTTTHllTTlTTTTTTTNNKKKKKKNNBBBBBbbBnnnnnnnnPPPKMMMmmKKmmKvsssKyyyy....',
    '....yyyyKWnnbKMMKKhhMMMKTTTTTTHllTTlTTTTTKKKKMMMMMMKKKBBBBbbnnnnnnnnPPPPKMMMmmKKmmKvsssKyyyy....',
    '....yyyKWWbbbKmmKKhhMMMKTTTTTHllTTlTTTTTKMMMMMMMMMMMMMKBBbbnnnnnnnnPPPPPKMMMmmKKmmKvssssKyyy....',
    '....yyyKWnbbBBKmKKhhMMMKTTTTTTTTTTTTTTTKMMMMMMMMMMMMMMMKBBBnnnnnnnnPPPPPKMMMmmKKKKPvssssKyyy....',
    '......KnnbbbBBBKKKhhMMMKTTTTTTTTTTTTTTKMMMMMMMMMMMMMMMMMKBnnnnnnnnPPPPPPKMMMmmKKvPPPsssvsK......',
    '......KBnnbbBBBBKKhhMMMMKTTTTTTTTTTTTKMMMMMMMMMMMMMMMMMMMKnnnnnnnPPPPPPKMMMMmmKKvvvPPsvvvK......',
    '......KnnbbbBBBBBKKhMMMMMKTTTTTTTTTTKMMMMMMMMMKKKKMMMMMMMMKnnnnnnPPPPPKMMMMMmKKvvvvPPPvvvK......',
    '.....KBBBbbBBBBBBKKhMMMMMMKTTTTTTTTKMMMMMMMMKKKKKKKKMMMMMMMKnnnnPPPPPKMMMMMMmKKvvvvvPPvvvvK.....',
    '.....KnnbbbBBBBBBBKKMMMMMMMKKKKKKKKMMMMMMMMKKKnKKPKKKMMMMMMMKKKKKKKKKMMMMMMMKKvvvvvvPPPvvvK.....',
    '.....KnbbBBBBBBBnnKKMMMMMMMMMMMMMMMMMMMMMMKKnnnKPPPvKKMMMMMMMMMMMMMMMMMMMMMMKKvvvvvvPPvvvvK.....',
    '....KnbbbBBBBBBBnnbKKMMMMMMMMMMMMMMMMMMMMKKnnnnKPPvvqKKMMMMMMMMMMMMMMMMMMMMKKvvvvvvvPPPvvvvK....',
    '....KnbbBBBBBBBnnbbbKKmmmmmmmmmmmmmmmmmmKKnnnnnKPPvvqqKKmmmmmmmmmmmmmmmmmmKKvvvvvvvvvPPvvvvK....',
    '...KBBbbbBBBBBBBBBbbBKKmmmmmmmmmmmmmmmmKKBBnnnnKPPPPqqqKKmmmmmmmmmmmmmmmKKKPPvvvvvvvvvPPPvvvK...',
    '...KnnbbBBBBBBBnnbbbBnKKKmmmmmmmmmmmmmKKnBBnnnnKPPvvqqPPKKmmmmmmmmmmmmmKKKvPPPvvvvvvvvvPPvvvK...',
    '..KnnbbbBBBBBBBnnbbBBnnKKKKKKKKKKKKKKKKnnBBBnnnKPvvqqqPPPKKKKKKKKKKKKKKKvvqvPPvvvvvvvvvPPPvvvK..',
    '..KnnbbBBBBBBBnnbbbBBnnnnKKKKKKKKKKKKKnnnnBBnnnKPvvqqPPPPPKKKKKKKKKKKKKPvvqvPPPvvvvvvvvvPPvvvK..',
    '.KnbbbBBBBBBBnnbbBBBBnnnnnnnnnBBnnnnnnnnnBBBnnnKvqqqPPPPPPPvvqqPPPPPPPvvqqqvPPvvvvvvvvvPPPvvvvK.',
    '.KBbbBBBBBBBBBbbbBBBBBnnnnnnnnBBBnnnnnnnnnBBnnnKPqqPPPPPPPPPqqqPPPPPPPPPqqPvPPPvvvvvvvvvPPvvvvK.',
    'KnbbbBBBBBBBnnbbBBBBBBnnnnnnnnnBBnnnnnnnnnBBBnnKqqqPPPPPPPvvqqPPPPPPPvvqqqPvvPPvvvvvvvvvPPPvvvvK',
    'KnnbbBBBBBBBnnbbbBBBBBBnnnnnnnnnBBBnnnnnnnnnBBnKvqqPPPPPPPvvqqqPPPPPPPvvqqPvvvPPPvvvvvvvvvPPvvvK',
    'nnbbbBBBBBBBnnbbBBBBBBBBnnnnnnnnnBBnnnnnnnnnBBBKqqqPPPPPPPvvqqPPPPPPPvvqqqPvvvvPPvvvvvvvvvPPPvvv',
    'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK',
    '................................................................................................',
    '................................................................................................',
    '................................................................................................',
    '................................................................................................',
    '................................................................................................',
    '................................................................................................',
    // </rows>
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
