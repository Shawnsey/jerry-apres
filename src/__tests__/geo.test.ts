import { ago, distanceMeters, endingSoon, formatDistance, isThirteen, projector, resortAt, shouldUpload } from '../lib/geo';
import maps from '../pixel/maps.json';

const blue = { id: 'blue', lat: 40.815, lng: -75.515 };
const loon = { id: 'loon', lat: 44.046, lng: -71.636 };

test('distance and its units', () => {
  expect(distanceMeters(blue, loon) / 1000).toBeGreaterThan(450);
  expect(distanceMeters(blue, blue)).toBe(0);
  expect(formatDistance(100, 'metric')).toBe('100 m');
  expect(formatDistance(100, 'imperial')).toBe('330 ft');
  expect(formatDistance(5000, 'imperial')).toBe('3.1 mi');
});

test('a point is at a resort only when close to it', () => {
  expect(resortAt({ lat: 40.822, lng: -75.514 }, [loon, blue])?.id).toBe('blue');
  expect(resortAt({ lat: 40.0, lng: -75.0 }, [blue, loon])).toBeNull();
});

test.each(Object.entries(maps))('the %s map puts its landmarks where the art has them', (_name, map) => {
  const project = projector(map.controlPoints);
  for (const p of map.controlPoints) {
    const at = project(p);
    expect(Math.abs(at.x - p.x)).toBeLessThanOrEqual(3);
    expect(Math.abs(at.y - p.y)).toBeLessThanOrEqual(3);
    expect(Number.isInteger(at.x) && Number.isInteger(at.y)).toBe(true);
  }
});

test('control points in a line are refused', () => {
  const line = [0, 1, 2].map((i) => ({ lat: i, lng: i, x: i, y: i }));
  expect(() => projector(line)).toThrow('straight line');
});

test('last seen wording', () => {
  const now = Date.parse('2026-12-19T12:00:00Z');
  expect(ago('2026-12-19T11:59:40Z', now)).toBe('just now');
  expect(ago('2026-12-19T11:45:00Z', now)).toBe('15 min ago');
  expect(ago('2026-12-19T09:00:00Z', now)).toBe('3 h ago');
  expect(ago('2026-12-18T09:00:00Z', now)).toBe('yesterday');
});

test('the 13+ gate errs on the young side in the birth month', () => {
  const now = new Date(2026, 11, 19);
  expect(isThirteen(2013, 11, now)).toBe(true);
  expect(isThirteen(2013, 12, now)).toBe(false);
  expect(isThirteen(2012, 12, now)).toBe(true);
  expect(isThirteen(2020, 1, now)).toBe(false);
});

test('sharing uploads only after time and movement, and warns five minutes out', () => {
  const last = { lat: 40.815, lng: -75.515, at: 100_000 };
  const moved = { lat: 40.8153, lng: -75.515 }; // about 33 m
  expect(shouldUpload(null, moved, 0)).toBe(true);
  expect(shouldUpload(last, moved, 110_000)).toBe(false); // too soon
  expect(shouldUpload(last, last, 200_000)).toBe(false); // standing still
  expect(shouldUpload(last, moved, 120_000)).toBe(true);
  expect(endingSoon(600_000, 200_000)).toBe(false);
  expect(endingSoon(600_000, 300_000)).toBe(true);
});
