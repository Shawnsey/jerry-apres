// Run: node avatar/avatar.test.js
const assert = require('assert');
const A = require('./avatar.js');

for (const [name, layer] of Object.entries(A.LAYERS)) {
  const width = layer.rows[0].length;
  layer.rows.forEach((row, i) => {
    assert.strictEqual(row.length, width, `${name} row ${i} has a different width`);
    for (const c of row) assert.ok(c === '.' || A.PALETTE[c], `${name} row ${i}: unknown color '${c}'`);
  });
  const maxDy = Math.max(...A.IDLE.frames.map(f => f[name] || 0));
  assert.ok(layer.x + width <= A.W && layer.y + layer.rows.length + maxDy <= A.H, `${name} leaves the canvas`);
}
const nod = A.IDLE.frames.map(f => f.head);
assert.strictEqual(Math.max(...nod) - Math.min(...nod), 2, 'head nod must be 2px');
assert.deepStrictEqual(A.paletteFor({}), A.PALETTE, 'the default look is the original art');
assert.deepStrictEqual(A.paletteFor(null), A.PALETTE);
const bad = { jacket: 'constructor', skin: '__proto__', helmet: 7, goggles: 'yellow' };
assert.deepStrictEqual(A.normalizeLook(bad), { ...A.DEFAULT_LOOK, goggles: 'yellow' }, 'unknown choices fall back');
assert.strictEqual(A.paletteFor({ jacket: 'purple' })[A.KEYS.jacket[2]], A.SHADES.purple[1]);
for (const board of Object.keys(A.SHADES)) {
  const p = A.paletteFor({ board });
  [...A.KEYS.art].forEach((key, i) => assert.notStrictEqual(p[key], p[A.KEYS.board[i]], `graphic vanishes on a ${board} board`));
}
for (const rider of ['ski', 'snowboard']) for (const name of A.orderFor(rider)) assert.ok(A.LAYERS[name], name);
console.log('avatar ok');
