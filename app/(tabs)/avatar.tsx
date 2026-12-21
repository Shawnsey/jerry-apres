import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import art from '../../avatar/avatar';
import { saveProfile } from '../../src/lib/profile';
import { useSession } from '../../src/lib/session';
import { message } from '../../src/lib/useLoad';
import { Avatar } from '../../src/pixel/Avatar';
import { Button, ErrorNote, Screen } from '../../src/ui';
import { LookPicker, RiderPicker, type Rider } from '../../src/ui/LookPicker';

export default function AvatarScreen() {
  const { profile, reload } = useSession();
  const [look, setLook] = useState(() => art.normalizeLook(profile!.avatar));
  const [rider, setRider] = useState(profile!.rider_type as Rider);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const saved = art.normalizeLook(profile!.avatar);
  const changed = rider !== profile!.rider_type || Object.keys(saved).some((k) => saved[k as keyof typeof saved] !== look[k as keyof typeof look]);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await saveProfile(profile!.id, { avatar: look, rider_type: rider });
      await reload();
    } catch (e) {
      setError(message(e));
    }
    setBusy(false);
  };

  // Short screens get a smaller rider so there is still room to pick colors.
  const size = Math.min(240, useWindowDimensions().height * 0.3);

  return (
    <Screen
      title="Your rider"
      header={
        <>
          <View style={{ alignItems: 'center' }}>
            <Avatar look={look} riderType={rider} size={size} animate label="Your rider" />
          </View>
          <Button label={changed ? 'Save' : 'Saved'} disabled={!changed} busy={busy} onPress={save} />
          <ErrorNote error={error} />
        </>
      }
    >
      <RiderPicker value={rider} onChange={setRider} />
      <LookPicker value={look} onChange={setLook} />
    </Screen>
  );
}
