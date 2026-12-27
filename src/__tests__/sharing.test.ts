import { getSharing, startSharing, stopSharing } from '../lib/location';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../lib/notifications', () => ({
  cancelSharingEnd: jest.fn(async () => {}), scheduleSharingEnd: jest.fn(async () => {}), notify: jest.fn(), warnSharingEnd: jest.fn(async () => {}),
}));

let mockTask: (body: unknown) => Promise<void>;
jest.mock('expo-task-manager', () => ({
  defineTask: (name: string, task: typeof mockTask) => { if (name === 'jerry-share') mockTask = task; },
}));
const mockFix = { coords: { latitude: 40.815, longitude: -75.515 }, timestamp: 0 };
jest.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  hasServicesEnabledAsync: async () => true,
  getForegroundPermissionsAsync: async () => ({ granted: true }),
  getBackgroundPermissionsAsync: async () => ({ granted: true }),
  getCurrentPositionAsync: async () => mockFix,
  startLocationUpdatesAsync: async () => {},
  hasStartedLocationUpdatesAsync: async () => false,
}));

const mockServer = { online: true, row: null as { expires_at: string } | null, uploads: 0, slow: Promise.resolve() };
jest.mock('../lib/supabase', () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: { user: { id: 'me' } } }, error: null }) },
    functions: { invoke: async () => {} },
    from: () => ({
      upsert: async (row: { expires_at: string }) => { await mockServer.slow; mockServer.uploads++; mockServer.row = row; return { error: null }; },
      delete: () => ({ eq: async () => {
        if (!mockServer.online) return { error: new Error('fetch failed') };
        mockServer.row = null;
        return { error: null };
      } }),
    }),
  },
}));

const settle = () => new Promise((r) => setTimeout(r, 20));

test('a stop without signal is reported and retried', async () => {
  await startSharing(480);
  mockServer.online = false;
  expect(await stopSharing()).toBe(false);
  expect(await getSharing()).toBeNull();
  await settle();
  expect(mockServer.row).not.toBeNull();
  mockServer.online = true;
  await getSharing(); // the app asks on every wake
  await settle();
  expect(mockServer.row).toBeNull();
});

test('an upload already on its way does not undo a stop', async () => {
  await startSharing(60);
  let arrive = () => {};
  mockServer.slow = new Promise((r) => { arrive = r; });
  const before = mockServer.uploads;
  const upload = mockTask({ data: { locations: [{ ...mockFix, coords: { latitude: 40.82, longitude: -75.515 } }] } });
  const now = jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 60_000);
  await settle();
  const stopped = stopSharing();
  arrive();
  expect(await stopped).toBe(true);
  await upload;
  now.mockRestore();
  expect(mockServer.uploads).toBe(before + 1);
  expect(mockServer.row).toBeNull();
});
