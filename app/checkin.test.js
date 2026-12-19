// Run: node app/checkin.test.js
const assert = require('assert');
const { KEY, load, checkIn } = require('./checkin.js');

const store = () => {
  const data = {};
  return { getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};
const day1 = new Date(2026, 11, 18, 9), day2 = new Date(2026, 11, 19, 9);
const s = store();

assert.strictEqual(checkIn(s, '   ', day1).ok, false);
assert.strictEqual(checkIn(s, '  Snow   Peak ', day1).ok, true);
assert.strictEqual(load(s)[0].mountain, 'Snow Peak');
assert.strictEqual(checkIn(s, 'snow peak', day1).ok, false, 'same mountain, same day');
assert.strictEqual(checkIn(s, 'Snow Peak', day2).ok, true);
assert.strictEqual(load(s).length, 2);

s.setItem(KEY, 'not json');
assert.deepStrictEqual(load(s), []);
const full = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
assert.strictEqual(checkIn(full, 'Snow Peak', day1).ok, false);
console.log('check-in ok');
