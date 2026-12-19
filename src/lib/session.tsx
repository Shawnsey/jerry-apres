import type { Session } from '@supabase/supabase-js';
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';

import type { Database } from './database.types';
import { registerPushToken } from './notifications';
import { supabase } from './supabase';

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Preferences = Database['public']['Tables']['preferences']['Row'];

type Value = {
  /** undefined while the stored session is still loading */
  session: Session | null | undefined;
  profile: Profile | null;
  preferences: Preferences | null;
  pushToken: string | null;
  error: string | null;
  reload: () => Promise<void>;
};

const Context = createContext<Value | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>();
  const [data, setData] = useState<{ profile: Profile; preferences: Preferences } | null>(null);
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const userId = session?.user.id;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => sub.subscription.unsubscribe();
  }, []);

  const reload = useCallback(async () => {
    if (!userId) return setData(null);
    setError(null);
    const [p, prefs] = await Promise.all([
      supabase.from('profiles').select().eq('id', userId).single(),
      supabase.from('preferences').select().eq('user_id', userId).single(),
    ]);
    if (p.error || prefs.error) {
      // The account may be gone (deleted on another phone): PGRST116 is "no rows".
      if (p.error?.code === 'PGRST116') await supabase.auth.signOut({ scope: 'local' });
      return setError((p.error ?? prefs.error)!.message);
    }
    setData({ profile: p.data, preferences: prefs.data });
  }, [userId]);

  useEffect(() => {
    reload();
    if (userId) registerPushToken().then(setPushToken);
  }, [userId, reload]);

  // Never show one account's rows to the next one while it loads.
  const own = data && data.profile.id === userId ? data : null;

  return (
    <Context value={{ session, profile: own?.profile ?? null, preferences: own?.preferences ?? null, pushToken, error, reload }}>
      {children}
    </Context>
  );
}

export function useSession() {
  const value = use(Context);
  if (!value) throw new Error('useSession needs SessionProvider');
  return value;
}
