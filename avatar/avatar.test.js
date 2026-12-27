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
  assert.ok(layer.x + width <= A.W && layer.y + layer.rows.length <= A.H, `${name} leaves the canvas`);
}
const nod = A.MOVES.nod.frames.map(f => f.helmet[1]);
assert.ok(A.MOVES.nod.frames.every(f => f.face[1] === f.helmet[1] && f.goggles[1] === f.helmet[1]), 'the head nods as one');
assert.strictEqual(Math.max(...nod) - Math.min(...nod), 2, 'head nod must be 2px');
const layerNames = [...A.orderFor('snowboard'), ...A.orderFor('ski')];
for (const [name, { fps, frames }] of Object.entries(A.MOVES)) {
  assert.ok(fps > 0 && frames.length > 1, `${name} does not move`);
  assert.ok(Object.values(frames[0]).flat().every((d) => d === 0), `${name} must start standing still`);
  for (const [layer, by] of frames.flatMap(Object.entries)) {
    assert.ok(layerNames.includes(layer), `${name}: unknown layer '${layer}'`);
    assert.ok(by.length === 2 && by.every((d) => Number.isInteger(d) && Math.abs(d) <= A.REACH), `${name} moves ${layer} too far`);
  }
}
for (const last of Object.keys(A.MOVES)) {
  const seen = new Set(Array.from({ length: 500 }, () => A.randomMove(last)));
  assert.deepStrictEqual([...seen].sort(), Object.keys(A.MOVES).filter((name) => name !== last).sort(), 'every animation but the last one');
}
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
