import 'react-native-url-polyfill/auto';
import './webcrypto';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';

import { chunked } from './chunkedStorage';
import type { Database } from './database.types';

export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
/** The public anon/publishable key. RLS is the security boundary; the service key never ships. */
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const configured = Boolean(SUPABASE_URL && SUPABASE_KEY);

// Readable after the first unlock, so background location can refresh the session.
const options = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK };

export const supabase = createClient<Database>(
  SUPABASE_URL || 'http://not-configured.invalid',
  SUPABASE_KEY || 'not-configured',
  {
    auth: {
      storage: chunked({
        getItem: (key) => SecureStore.getItemAsync(key, options),
        setItem: (key, value) => SecureStore.setItemAsync(key, value, options),
        removeItem: (key) => SecureStore.deleteItemAsync(key, options),
      }),
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      flowType: 'pkce',
    },
  },
);

// Refresh tokens only while the app is in front.
AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
