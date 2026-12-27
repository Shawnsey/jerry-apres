// First login: username, ski or snowboard, build the avatar (ADR-0001).
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import art from '../avatar/avatar';
import { confirmSignOut, signOut } from '../src/lib/auth';
import { mountainOptions, useCatalog } from '../src/lib/catalog';
import { saveProfile, USERNAME } from '../src/lib/profile';
import { useSession } from '../src/lib/session';
import { message } from '../src/lib/useLoad';
import { Avatar } from '../src/pixel/Avatar';
import { Button, Dropdown, ErrorNote, Input, Screen, Txt } from '../src/ui';
import { LookPicker, RiderPicker, type Rider } from '../src/ui/LookPicker';

export default function Onboarding() {
  const { profile, pushToken, reload } = useSession();
  const { mountains } = useCatalog();
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [rider, setRider] = useState<Rider>('snowboard');
  const [home, setHome] = useState<string | null>(null);
  const [look, setLook] = useState(() => art.normalizeLook(profile?.avatar));
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await saveProfile(profile!.id, {
        username, display_name: name.trim(), rider_type: rider, home_mountain: home, avatar: look,
        onboarded_at: new Date().toISOString(),
      });
      await reload();
    } catch (e) {
      setError(message(e));
    }
    setBusy(false);
  };

  const validName = USERNAME.test(username);
  const size = Math.min(200, useWindowDimensions().height * 0.25);
  return (
    <Screen
      title="Who's riding?"
      edges={['top', 'bottom', 'left', 'right']}
      header={
        <View style={{ alignItems: 'center' }}>
          <Avatar look={look} riderType={rider} size={size} animate label="Your rider" />
        </View>
      }
    >
      <Input label="Username (how friends find you)" value={username} onChangeText={(t) => setUsername(t.toLowerCase())}
        autoCapitalize="none" autoCorrect={false} maxLength={20} />
      {username && !validName ? <Txt kind="muted">3-20 characters: a-z, 0-9 and _.</Txt> : null}
      <Input label="Name shown to friends" value={name} onChangeText={setName} maxLength={40} />
      <RiderPicker value={rider} onChange={setRider} />
      <Dropdown label="Home mountain (optional)" value={home} options={mountainOptions(mountains)} onChange={setHome} />
      <LookPicker value={look} onChange={setLook} />
      <ErrorNote error={error} />
      {!validName || !name.trim() ? <Txt kind="muted">To drop in, add a {[!validName && 'username', !name.trim() && 'name'].filter(Boolean).join(' and a ')} at the top.</Txt> : null}
      <Button label="Drop in" busy={busy} disabled={!validName || !name.trim()} onPress={save} />
      <Button label="Log out" kind="quiet" busy={leaving}
        onPress={() => confirmSignOut(() => { setLeaving(true); signOut(pushToken).finally(() => setLeaving(false)); })} />
    </Screen>
  );
}
