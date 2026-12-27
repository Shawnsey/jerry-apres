import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

/** Loads on every visit to the screen; old data stays up while it refreshes. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const call = ++latest.current;
    setState((s) => ({ ...s, loading: true }));
    try {
      const data = await load();
      if (call === latest.current) setState({ data, loading: false });
    } catch (e) {
      if (call === latest.current) setState((s) => ({ ...s, error: message(e), loading: false }));
    }
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  useFocusEffect(useCallback(() => { reload(); }, [reload]));
  return { ...state, reload };
}

const words = (e: unknown) =>
  e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String(e.message) : String(e);

/** How a phone or browser says it couldn't reach the server, whatever threw it. */
export const noSignal = (e: unknown) => /network request failed|fetch failed|failed to fetch|load failed|aborted/i.test(words(e));

export const message = (e: unknown) => {
  if (noSignal(e)) return 'No signal right now. Try again when you have a bar or two.';
  // Just back in signal with an old token, requests go out signed-out until it is renewed (up to a minute).
  if (/^permission denied for/i.test(words(e))) return 'Signing you back in. Try again in a minute.';
  return words(e);
};

/** Turns a supabase-js result into data or a thrown error. */
export async function must<T>(query: PromiseLike<{ data: T; error: unknown }>): Promise<NonNullable<T>> {
  const { data, error } = await query;
  if (error) throw error;
  return data as NonNullable<T>;
}
