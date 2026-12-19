import AsyncStorage from '@react-native-async-storage/async-storage';

import { announce, dismiss, pendingBadges } from '../lib/badges';
import { chunked } from '../lib/chunkedStorage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const memory = () => {
  const map = new Map<string, string>();
  return {
    map,
    getItem: async (k: string) => map.get(k) ?? null,
    setItem: async (k: string, v: string) => void map.set(k, v),
    removeItem: async (k: string) => void map.delete(k),
  };
};

test('a long session survives the 2 KB value limit and leaves nothing behind', async () => {
  const raw = memory();
  const store = chunked(raw);
  const long = 'é'.repeat(5000);
  await store.setItem('s', long);
  expect(await store.getItem('s')).toBe(long);
  expect(Math.max(...[...raw.map.values()].map((v) => v.length))).toBeLessThanOrEqual(1800);

  await store.setItem('s', 'short');
  expect(await store.getItem('s')).toBe('short');
  expect([...raw.map.keys()].sort()).toEqual(['s.0', 's.n']);

  await store.removeItem('s');
  expect(await store.getItem('s')).toBeNull();
  expect(raw.map.size).toBe(0);
});

test('a half-written session reads as signed out', async () => {
  const raw = memory();
  await chunked(raw).setItem('s', 'x'.repeat(4000));
  raw.map.delete('s.1');
  expect(await chunked(raw).getItem('s')).toBeNull();
});

test('badges queue once each, even when two arrive together', async () => {
  await AsyncStorage.clear();
  const badge = (id: string) => ({ id, name: id, description: id, sprite: 'star' });
  await Promise.all([announce([badge('a')]), announce([badge('b'), badge('a')])]);
  expect((await pendingBadges()).map((b) => b.id)).toEqual(['a', 'b']);
  await dismiss('a');
  expect((await pendingBadges()).map((b) => b.id)).toEqual(['b']);
});
