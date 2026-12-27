// The saved copy of the mountains, maps and badges.

const mockStorage = new Map<string, string>(); // outlives resetModules, like a phone's does
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async (k: string) => mockStorage.get(k) ?? null,
    setItem: async (k: string, v: string) => void mockStorage.set(k, v),
  },
}));

// A phone's disk: a cut-off download leaves half a file where it was writing.
const mockDisk = new Set<string>();
let mockOnline = true;
jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    constructor(...parts: string[]) { this.uri = parts.join('/'); }
    get exists() { return mockDisk.has(this.uri); }
    async move(to: File) { mockDisk.delete(this.uri); mockDisk.add(to.uri); }
    static downloadFileAsync = jest.fn(async (_url: string, to: File) => {
      mockDisk.add(to.uri);
      if (!mockOnline) throw new Error('no signal');
      return to;
    });
  }
  return { File, Directory: class { create() {} }, Paths: { document: 'doc', cache: 'cache' } };
});

const mockTables: Record<string, unknown[]> = {
  mountains: [{ id: 'blue', name: 'Blue Mountain' }],
  trail_maps: [{ id: 'blue', path: 'blue-1.png', width: 100, height: 50, control_points: [] }],
  badges: [{ id: 'first-chair' }],
  seasons: [{ id: '2026-27' }],
  packs: [{ id: 'first-tracks' }],
  gear: [{ id: 'pom-beanie' }],
};
jest.mock('../lib/supabase', () => {
  const answer = (table: string) => {
    const result = Promise.resolve(mockOnline ? { data: mockTables[table], error: null } : { data: null, error: new Error('no signal') });
    return Object.assign(result, { order: () => result });
  };
  return {
    supabase: {
      from: (table: string) => ({ select: () => answer(table) }),
      storage: { from: () => ({ getPublicUrl: (path: string) => ({ data: { publicUrl: `https://x/${path}` } }) }) },
    },
  };
});

const map = { id: 'blue', path: 'blue-1.png', width: 100, height: 50, control_points: [
  { lat: 1, lng: 0, x: 0, y: 0 }, { lat: 1, lng: 1, x: 100, y: 0 }, { lat: 0, lng: 0, x: 0, y: 50 },
] };

beforeEach(async () => {
  jest.resetModules();
  mockDisk.clear();
  mockOnline = true;
  mockStorage.clear();
});

test('a cut-off map download is not mistaken for the map, and the next try works', async () => {
  const { mapFile } = require('../pixel/maps');
  mockOnline = false;
  await expect(mapFile(map)).rejects.toThrow('no signal');
  mockOnline = true;
  const { File } = require('expo-file-system');
  File.downloadFileAsync.mockClear();
  expect(await Promise.all([mapFile(map), mapFile(map)])).toEqual(['doc/maps/blue-1.png', 'doc/maps/blue-1.png']);
  mockOnline = false;
  expect(await mapFile(map)).toBe('doc/maps/blue-1.png');
  expect(File.downloadFileAsync).toHaveBeenCalledTimes(1);
});

test('the catalog survives a restart with no signal', async () => {
  await require('../lib/catalog').refreshCatalog();
  expect(require('../lib/catalog').getCatalog()).toMatchObject({ data: { mountains: mockTables.mountains }, error: null });

  jest.resetModules();
  mockOnline = false;
  const { getCatalog, refreshCatalog } = require('../lib/catalog');
  await refreshCatalog();
  expect(getCatalog()).toMatchObject({ data: { mountains: mockTables.mountains, badges: mockTables.badges, gear: mockTables.gear }, error: 'no signal' });
});

test('points off the edge of the map are not placed', () => {
  const { place } = require('../pixel/maps');
  expect(place(map, { lat: 0.5, lng: 0.5 })).toEqual({ x: 50, y: 25 });
  expect(place(map, { lat: 2, lng: 0.5 })).toBeNull();
});
