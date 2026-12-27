import AsyncStorage from '@react-native-async-storage/async-storage';
import { isAuthRetryableFetchError, type Session } from '@supabase/supabase-js';
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import type { Database } from './database.types';
import { registerPushToken } from './notifications';
import { supabase } from './supabase';
import { message } from './useLoad';

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Preferences = Database['public']['Tables']['preferences']['Row'];

type Value = {
  /** undefined while the stored session is still loading. True with no signal too, from the copy kept on the phone. */
  signedIn: boolean | undefined;
  profile: Profile | null;
  preferences: Preferences | null;
  pushToken: string | null;
  error: string | null;
  reload: () => Promise<void>;
};

const KEY = 'profile'; // the last copy, for no signal
type Saved = { profile: Profile; preferences: Preferences };

const Context = createContext<Value | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>();
  const [data, setData] = useState<Saved | null>(null);
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const userId = session?.user.id;

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => raw && setData((fresh) => fresh ?? JSON.parse(raw))).catch(() => {});
    const { data: sub } = supabase.auth.onAuthStateChange((event, next) => {
      // This one says null with no signal too; findSession tells the two apart.
      if (event !== 'INITIAL_SESSION') setSession(next);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  /** With no signal an expired token can't be renewed: that is an error, not a sign-out. */
  const findSession = useCallback(async () => {
    setError(null);
    const { data: found, error: problem } = await supabase.auth.getSession();
    if (isAuthRetryableFetchError(problem)) setError(message(problem));
    else setSession(found.session);
  }, []);

  const load = useCallback(async () => {
    if (!userId) return;
    const [p, prefs] = await Promise.all([
      supabase.from('profiles').select().eq('id', userId).single(),
      supabase.from('preferences').select().eq('user_id', userId).single(),
    ]);
    if (p.error || prefs.error) {
      // The account may be gone (deleted on another phone): PGRST116 is "no rows".
      if (p.error?.code === 'PGRST116') await supabase.auth.signOut({ scope: 'local' });
      return setError(message(p.error ?? prefs.error));
    }
    setError(null);
    setData({ profile: p.data, preferences: prefs.data });
  }, [userId]);

  const reload = useCallback(async () => {
    await findSession();
    await load();
  }, [findSession, load]);

  useEffect(() => { findSession(); }, [findSession]);
  useEffect(() => {
    load();
    if (userId) registerPushToken().then(setPushToken);
  }, [userId, load]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && reload());
    return () => sub.remove();
  }, [reload]);

  // Never show one account's rows to the next one while it loads.
  const own = data && (session === undefined || data.profile.id === userId) ? data : null;
  const signedIn = session === undefined ? (own ? true : undefined) : Boolean(session);

  useEffect(() => {
    if (session === null) {
      setData(null);
      AsyncStorage.removeItem(KEY).catch(() => {});
    } else if (session && own) AsyncStorage.setItem(KEY, JSON.stringify(own)).catch(() => {});
  }, [session, own]);

  return (
    <Context value={{ signedIn, profile: own?.profile ?? null, preferences: own?.preferences ?? null, pushToken, error, reload }}>
      {children}
    </Context>
  );
}

export function useSession() {
  const value = use(Context);
  if (!value) throw new Error('useSession needs SessionProvider');
  return value;
}
