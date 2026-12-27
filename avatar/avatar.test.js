// Run: node avatar/avatar.test.js
const assert = require('assert');
const fs = require('fs');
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
const nod = A.IDLE.frames.map(f => f.helmet);
assert.ok(A.IDLE.frames.every(f => f.face === f.helmet && f.goggles === f.helmet), 'the head nods as one');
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
for (const rider of ['ski', 'snowboard']) {
  // Only gear is worn on the back and neck; every other layer has a standard one.
  assert.deepStrictEqual(A.orderFor(rider).filter((name) => !A.LAYERS[name]), ['back', 'neck']);
}

// Gear: every pack's art, and what a look with gear draws.
for (const file of fs.readdirSync(`${__dirname}/../demo/gear`)) {
  for (const { id, slot, art } of JSON.parse(fs.readFileSync(`${__dirname}/../demo/gear/${file}`)).gear) {
    assert.ok(A.SLOTS.includes(slot), `${id}: unknown slot`);
    for (const { x, y, rows } of art.ski ? [art, art.ski] : [art]) {
      for (const row of rows) {
        assert.strictEqual(row.length, rows[0].length, `${id}: uneven rows`);
        for (const c of row) assert.ok(c === '.' || (art.palette ?? A.PALETTE)[c] || A.PALETTE[c], `${id}: unknown color '${c}'`);
      }
      const nods = slot === 'helmet' || slot === 'goggles' ? 2 : 0;
      assert.ok(x >= 0 && y >= 0 && x + rows[0].length <= A.W && y + rows.length + nods <= A.H, `${id} leaves the canvas`);
    }
  }
}
const deck = { id: 'deck', slot: 'board', art: { x: 1, y: 2, rows: ['K'], ski: { x: 3, y: 4, rows: ['L'] }, palette: { K: '#123456' } } };
const worn = (look, rider, gear = [deck]) => A.layersFor(look, rider, gear).find((l) => l.name === 'board' || l.name === 'skis');
assert.strictEqual(worn({ gear: { board: 'deck' } }).x, 1);
assert.strictEqual(worn({ gear: { board: 'deck' } }, 'ski').x, 3, 'skiers get the skis');
for (const gear of [{ board: 'gone' }, { helmet: 'deck' }, 'deck', { board: ['deck'] }]) {
  assert.deepStrictEqual(worn({ gear }).rows, A.LAYERS.board.rows, 'unknown gear, or in the wrong slot, falls back');
}
assert.ok(worn({ gear: { board: 'deck' } }, 'snowboard', undefined), 'no catalog yet');
console.log('avatar ok');
