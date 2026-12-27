// With no signal the app opens from its saved copy, and only a real sign-out clears that.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthRetryableFetchError } from '@supabase/supabase-js';
import { act } from 'react';
import { createRoot } from 'test-renderer';

import { SessionProvider, useSession } from '../lib/session';
import { message } from '../lib/useLoad';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../lib/notifications', () => ({ registerPushToken: async () => null }));

const mockAuth = { session: null as unknown, error: null as unknown, emit: (_event: string, _session: unknown) => {} };
jest.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: mockAuth.session }, error: mockAuth.error }),
      onAuthStateChange: (listener: typeof mockAuth.emit) => {
        mockAuth.emit = listener;
        return { data: { subscription: { unsubscribe: () => {} } } };
      },
    },
    from: (table: string) => ({ select: () => ({ eq: () => ({ single: async () => ({ data: table === 'profiles' ? { id: 'me' } : {}, error: null }) }) }) }),
  },
}));

let seen: ReturnType<typeof useSession>;
const Probe = () => { seen = useSession(); return null; };
const open = () => act(async () => { createRoot().render(<SessionProvider><Probe /></SessionProvider>); });

test('the saved profile opens the app without signal, and goes on sign-out', async () => {
  mockAuth.session = { user: { id: 'me' } };
  await open();
  expect(seen.signedIn).toBe(true);
  expect(await AsyncStorage.getItem('profile')).toContain('me');

  // An hour later on a lift: the token is too old and can't be renewed.
  mockAuth.session = null;
  mockAuth.error = new AuthRetryableFetchError('fetch failed', 0);
  await open();
  await act(async () => mockAuth.emit('INITIAL_SESSION', null));
  expect(seen).toMatchObject({ signedIn: true, profile: { id: 'me' }, error: expect.stringContaining('No signal') });

  await act(async () => mockAuth.emit('SIGNED_OUT', null));
  expect(seen).toMatchObject({ signedIn: false, profile: null });
  expect(await AsyncStorage.getItem('profile')).toBeNull();
});

test('a lost connection is said in plain words, other errors as they are', () => {
  for (const raw of ['TypeError: Network request failed', 'fetch failed: timeout', 'TypeError: Failed to fetch', 'Request aborted: timed out']) {
    expect(message(new Error(raw))).toMatch(/^No signal/);
  }
  expect(message({ message: 'permission denied for function check_in' })).toMatch(/^Signing you back in/);
  expect(message({ message: 'That username is taken.' })).toBe('That username is taken.');
});
