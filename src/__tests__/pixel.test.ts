import art from '../../avatar/avatar';
import { pixelSize, runs, stackTags } from '../pixel/art';
import { PRESS, buttonPalette, buttonRows } from '../pixel/button';
import { BADGE_ART, BADGE_SIZE, ICONS, LOCKED, PALETTE } from '../pixel/sprites';

test.each(Object.entries(BADGE_ART))('badge %s is 64x64 and uses known colors', (_name, rows) => {
  expect(rows).toHaveLength(BADGE_SIZE);
  for (const row of rows) {
    expect(row).toHaveLength(BADGE_SIZE);
    for (const c of row) if (c !== '.') expect(PALETTE[c] && LOCKED[c]).toBeTruthy();
  }
});

test('every mountain has its own badge art', () => {
  const spots = ['base', 'summit', 'apres'].flatMap((spot) => [`blue-${spot}`, `loon-${spot}`]);
  expect(new Set(spots.map((id) => BADGE_ART[id].join())).size).toBe(spots.length);
});

test.each(Object.entries(ICONS))('icon %s is 12x12', (_name, rows) => {
  expect(rows).toHaveLength(12);
  for (const row of rows) expect(row).toMatch(/^[.W]{12}$/);
});

test('runs covers every painted pixel once', () => {
  const rows = art.LAYERS.body.rows;
  const painted = rows.join('').replaceAll('.', '').length;
  expect(runs(rows).reduce((n, r) => n + r.w, 0)).toBe(painted);
  expect(runs(['aa.ab'])).toEqual([
    { x: 0, y: 0, w: 2, key: 'a' }, { x: 3, y: 0, w: 1, key: 'a' }, { x: 4, y: 0, w: 1, key: 'b' },
  ]);
});

test('art pixels are a whole number of screen pixels', () => {
  for (const density of [2, 2.625, 3]) {
    const s = pixelSize(360, 32, density);
    expect(s * density).toBeCloseTo(Math.round(s * density));
    expect(s * 32).toBeLessThanOrEqual(360);
  }
  expect(pixelSize(0, 480, 3) * 3).toBe(1);
});

test('name tags never cover each other', () => {
  const tags = stackTags([{ x: 0, y: 0 }, { x: 50, y: 4 }, { x: 60, y: 8 }, { x: 400, y: 0 }]);
  expect(tags.map((p) => p.y)).toEqual([0, 16, 32, 0]);
});

test.each([[180, 28], [40, 28], [120, 45]])('a %ix%i button frame fits and sinks when pressed', (w, h) => {
  const palette = buttonPalette(art.SHADES.yellow);
  for (const pressed of [false, true]) {
    const rows = buttonRows(w, h, pressed);
    expect(rows).toHaveLength(h);
    for (const row of rows) {
      expect(row).toHaveLength(w);
      for (const c of row) if (c !== '.') expect(palette[c]).toBeTruthy();
    }
    expect(rows.findIndex((r) => /[^.]/.test(r))).toBe(pressed ? PRESS : 0);
    expect(rows[h - 1]).toContain('z');
  }
});
