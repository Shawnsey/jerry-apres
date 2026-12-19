// Run: node brand/logo.test.js
const assert = require('assert');
const L = require('./logo.js');

assert.strictEqual(L.ROWS.length, L.SIZE);
L.ROWS.forEach((row, i) => {
  assert.strictEqual(row.length, L.SIZE, `row ${i} has a different width`);
  for (const c of row) assert.ok(c === '.' || L.PALETTE[c], `row ${i}: unknown color '${c}'`);
});
console.log('logo ok');
