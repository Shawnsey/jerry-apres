// Where the email link and the Google/Apple redirect land.
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { finishFromUrl } from '../src/lib/auth';
import { message } from '../src/lib/useLoad';
import { Button, ErrorNote, Loading, Screen } from '../src/ui';

export default function AuthCallback() {
  const url = Linking.useLinkingURL();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!url?.includes('auth-callback')) return;
    finishFromUrl(url).then(() => router.replace('/'), (e) => setError(message(e)));
  }, [url]);

  if (!error) return <Loading />;
  return (
    <Screen title="Link didn't work" edges={['top', 'bottom', 'left', 'right']}>
      <ErrorNote error={error} />
      <Button label="Back" onPress={() => router.replace('/')} />
    </Screen>
  );
}
