import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import art from '../../avatar/avatar';
import { unopenedPacks, wardrobe } from '../../src/lib/gear';
import { saveProfile } from '../../src/lib/profile';
import { useSession } from '../../src/lib/session';
import { message, useLoad } from '../../src/lib/useLoad';
import { Avatar } from '../../src/pixel/Avatar';
import { Button, ErrorNote, Screen, Txt } from '../../src/ui';
import { LookPicker, RiderPicker, type Rider, type Worn } from '../../src/ui/LookPicker';

export default function AvatarScreen() {
  const { profile, reload } = useSession();
  const [look, setLook] = useState(() => art.normalizeLook(profile!.avatar));
  const [rider, setRider] = useState(profile!.rider_type as Rider);
  const [move, setMove] = useState('nod');
  useFocusEffect(useCallback(() => setMove(art.randomMove), [])); // tabs stay mounted, so pick on every visit
  const [picked, setPicked] = useState<Worn>(() => art.gearOf(profile!.avatar));
  const { data, error: loadError, reload: reloadGear } = useLoad(async () => {
    const [gear, packs] = await Promise.all([wardrobe(profile!.id), unopenedPacks(profile!.id)]);
    return { gear, packs: packs.length };
  }, [profile!.id]);
  // Gear traded away since it was picked comes off.
  const worn = data ? Object.fromEntries(Object.entries(picked).filter(([, id]) => data.gear.some((g) => g.id === id))) : picked;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const saved = art.normalizeLook(profile!.avatar);
  const savedGear = art.gearOf(profile!.avatar);
  const changed = rider !== profile!.rider_type || Object.keys(saved).some((k) => saved[k as keyof typeof saved] !== look[k as keyof typeof look])
    || art.SLOTS.some((s) => savedGear[s] !== worn[s]);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await saveProfile(profile!.id, { avatar: { ...look, gear: worn }, rider_type: rider });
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
            <Avatar look={{ ...look, gear: worn }} riderType={rider} size={size} animate move={move} label="Your rider" />
          </View>
          <Button label={changed ? 'Save' : 'Saved'} disabled={!changed} busy={busy} onPress={save} />
          <ErrorNote error={error} />
        </>
      }
    >
      <ErrorNote error={loadError} retry={reloadGear} />
      {data?.packs ? <Button label={`Open gear packs (${data.packs})`} kind="secondary" onPress={() => router.push('/packs')} /> : null}
      {data && !data.gear.length && !data.packs ? <Txt kind="muted">Every badge you earn comes with a pack of gear to wear or trade.</Txt> : null}
      <RiderPicker value={rider} onChange={setRider} />
      <LookPicker value={look} onChange={setLook} gear={data?.gear} worn={worn} onWear={setPicked} />
    </Screen>
  );
}
