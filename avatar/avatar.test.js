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
console.log('avatar ok');
