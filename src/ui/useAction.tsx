// What a screen does when a button is tapped: busy while it runs, then a result or an error to show.
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking } from 'react-native';

import { PermissionDenied } from '../lib/location';
import { message } from '../lib/useLoad';
import { Button, ErrorNote, Note } from '.';

export function useAction() {
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<{ text?: string; error?: string; settings?: boolean }>({});

  // Old news by the next visit.
  useFocusEffect(useCallback(() => () => setResult({}), []));

  /** Runs one job. A string it returns is shown as its result. */
  const run = useCallback(async (name: string, job: () => PromiseLike<unknown>) => {
    setBusy(name);
    setResult({});
    try {
      const text = await job();
      if (typeof text === 'string') setResult({ text });
    } catch (e) {
      setResult({ error: message(e), settings: e instanceof PermissionDenied });
    }
    setBusy(null);
  }, []);

  /** For the `note` of a Screen, so it is seen wherever the button was. */
  const note = result.text || result.error ? (
    <>
      <Note text={result.text} />
      <ErrorNote error={result.error} />
      {result.settings ? <Button label="Open phone settings" kind="quiet" onPress={() => Linking.openSettings()} /> : null}
    </>
  ) : null;

  return { busy, run, note };
}
