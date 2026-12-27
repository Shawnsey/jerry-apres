import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking } from 'react-native';

import { deleteAccount, signOut } from '../../src/lib/auth';
import { mountainOptions, useCatalog } from '../../src/lib/catalog';
import { setDeviceSettings, useDeviceSettings } from '../../src/lib/deviceSettings';
import { explainAlways } from '../../src/lib/explain';
import { enableAutoCheckIn, PermissionDenied, refreshGeofences, stopGeofences } from '../../src/lib/location';
import { askForNotifications } from '../../src/lib/notifications';
import { savePreferences, saveProfile, USERNAME } from '../../src/lib/profile';
import { useSession } from '../../src/lib/session';
import { message } from '../../src/lib/useLoad';
import { Button, Choices, Dropdown, ErrorNote, Input, Screen, Toggle, Txt } from '../../src/ui';

export default function Settings() {
  const { profile, preferences, pushToken, reload } = useSession();
  const { mountains } = useCatalog();
  const device = useDeviceSettings();
  const [username, setUsername] = useState(profile!.username);
  const [name, setName] = useState(profile!.display_name);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [needsSettings, setNeedsSettings] = useState(false);
  const me = profile!.id;

  const run = async (key: string, job: () => Promise<unknown>) => {
    setBusy(key);
    setError(null);
    setNote(null);
    setNeedsSettings(false);
    try {
      await job();
    } catch (e) {
      setError(message(e));
      setNeedsSettings(e instanceof PermissionDenied);
    }
    setBusy(null);
  };
  const change = (job: () => Promise<unknown>) => run('change', async () => { await job(); await reload(); });

  const autoCheckIn = (on: boolean) => run('auto', async () => {
    if (!on) {
      await setDeviceSettings({ autoCheckIn: false });
      return stopGeofences();
    }
    if (!(await explainAlways('Automatic check-ins notice when you arrive at a lodge, the base or the summit.'))) return;
    await enableAutoCheckIn();
    await askForNotifications();
    await setDeviceSettings({ autoCheckIn: true });
    await refreshGeofences();
  });

  const remove = () =>
    Alert.alert('Delete account?', 'Your profile, check-ins, badges, gear and friends are removed for good.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete my account', style: 'destructive', onPress: () => run('delete', deleteAccount) },
    ]);

  const changed = username !== profile!.username || name.trim() !== profile!.display_name;

  return (
    <Screen title="Settings">
      <ErrorNote error={error} />
      {needsSettings ? <Button label="Open phone settings" kind="quiet" onPress={() => Linking.openSettings()} /> : null}

      <Txt kind="heading">Profile</Txt>
      <Input label="Username" value={username} onChangeText={(t) => setUsername(t.toLowerCase())} autoCapitalize="none" autoCorrect={false} maxLength={20} />
      <Input label="Name shown to friends" value={name} onChangeText={setName} maxLength={40} />
      <Button label="Save profile" busy={busy === 'profile'} disabled={!changed || !USERNAME.test(username) || !name.trim()}
        onPress={() => run('profile', async () => { await saveProfile(me, { username, display_name: name.trim() }); await reload(); })} />
      <Dropdown label="Home mountain" value={profile!.home_mountain} options={mountainOptions(mountains)}
        onChange={(v) => change(() => saveProfile(me, { home_mountain: v }))} />
      <Toggle label="Public profile" hint="Riders who aren't your friends can see your profile and badges."
        value={preferences!.profile_public} onChange={(v) => change(() => savePreferences(me, { profile_public: v }))} />
      <Choices label="Units" value={preferences!.units}
        options={[{ value: 'imperial', label: 'Miles' }, { value: 'metric', label: 'Km' }]}
        onChange={(v) => change(() => savePreferences(me, { units: v }))} />
      <Choices label="Share my spot, by default" value={preferences!.share_default_minutes}
        options={[30, 60, 120, 240, 480].map((m) => ({ value: m, label: m < 60 ? `${m} min` : `${m / 60} h` }))}
        onChange={(v) => change(() => savePreferences(me, { share_default_minutes: v }))} />

      <Txt kind="heading">This phone</Txt>
      <Toggle label="Automatic check-ins" hint="Needs location allowed all the time." value={device.autoCheckIn}
        disabled={busy === 'auto'} onChange={autoCheckIn} />
      <Button label="Turn on notifications" kind="quiet" busy={busy === 'notify'}
        onPress={() => run('notify', async () => setNote((await askForNotifications()) ? 'Notifications are on.' : 'Notifications are off in your phone settings.'))} />
      {note ? <Txt kind="muted" accessibilityLiveRegion="polite">{note}</Txt> : null}
      <Toggle label="Sound" value={device.sound} onChange={(v) => setDeviceSettings({ sound: v })} />
      <Choices label="Music volume" value={device.musicVolume}
        options={[{ value: 0, label: 'Off' }, { value: 0.25, label: '25%' }, { value: 0.5, label: '50%' }, { value: 1, label: '100%' }]}
        onChange={(v) => setDeviceSettings({ musicVolume: v })} />
      <Toggle label="Reduce motion" value={device.reducedMotion} onChange={(v) => setDeviceSettings({ reducedMotion: v })} />

      <Txt kind="heading">Account</Txt>
      <Button label="Privacy policy" kind="quiet" onPress={() => router.push('/privacy')} />
      <Txt kind="muted">Logging out logs out all your phones.</Txt>
      <Button label="Log out" kind="secondary" busy={busy === 'out'} onPress={() => run('out', () => signOut(pushToken))} />
      <Button label="Delete my account" kind="danger" busy={busy === 'delete'} onPress={remove} />
      <Txt kind="muted">Run and lift data © OpenStreetMap contributors.</Txt>
    </Screen>
  );
}
