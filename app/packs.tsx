// Gear packs, one for every badge earned: open them one at a time.
import { router } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { useCatalog } from '../src/lib/catalog';
import { openPack, unopenedPacks, wardrobe, type Owned } from '../src/lib/gear';
import { useSession } from '../src/lib/session';
import { message, useLoad } from '../src/lib/useLoad';
import { PixelArt } from '../src/pixel/PixelArt';
import { BADGE_SIZE } from '../src/pixel/sprites';
import { Button, ErrorNote, Loading, Screen, Txt } from '../src/ui';
import { celebrate } from '../src/ui/BadgePopup';
import { GearCard } from '../src/ui/GearCard';
import { PopIn } from '../src/ui/PopIn';
import { space } from '../src/ui/theme';

export default function Packs() {
  const me = useSession().profile!.id;
  const { packs, badges } = useCatalog();
  const { data: waiting, error, loading, reload } = useLoad(() => unopenedPacks(me), [me]);
  const [opened, setOpened] = useState<{ id: string; gear: Owned[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  const next = waiting?.find((p) => p.id !== opened?.id);
  const pack = packs.find((p) => p.id === next?.pack_id);

  const open = async (id: string) => {
    setBusy(true);
    setFailed(null);
    try {
      const drawn = await openPack(id);
      const mine = await wardrobe(me);
      const gear = mine.filter((g) => drawn.some((d) => d.id === g.id));
      setOpened({ id, gear });
      celebrate();
      AccessibilityInfo.announceForAccessibility(`You got ${gear.map((g) => g.name).join(', ')}`);
    } catch (e) {
      setFailed(message(e));
    }
    await reload();
    setBusy(false);
  };

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <ErrorNote error={failed ?? error} retry={() => { setFailed(null); reload(); }} />
      {!waiting && loading ? <Loading /> : null}

      {opened ? (
        <PopIn id={opened.id} style={styles.gap}>
          <Txt kind="title" style={styles.center}>You got</Txt>
          <View style={styles.grid}>
            {opened.gear.map((g) => <GearCard key={g.id} gear={g} size={96} note={g.count > 1 ? `You have ${g.count}` : 'New!'} />)}
          </View>
          <Button label="Dress my rider" onPress={() => router.navigate('/avatar')} />
        </PopIn>
      ) : next ? (
        <View style={styles.pack}>
          {pack ? <PixelArt layers={[{ rows: pack.art.rows }]} palette={pack.art.palette} width={BADGE_SIZE} height={BADGE_SIZE} size={192} label={`${pack.name} pack`} /> : null}
          <Txt kind="title" style={styles.center}>{pack?.name ?? 'Gear pack'}</Txt>
          {pack ? <Txt style={styles.center}>{pack.description}</Txt> : null}
          <Txt kind="muted" style={styles.center}>Yours for {badges.find((b) => b.id === next.badge_id)?.name ?? 'a badge'}. Three pieces inside.</Txt>
        </View>
      ) : waiting ? (
        <Txt style={styles.center}>No packs to open. You get one with every badge you earn.</Txt>
      ) : null}

      {next ? (
        <Button label={opened ? `Open the next one (${waiting!.filter((p) => p.id !== opened.id).length})` : 'Open it'}
          kind={opened ? 'secondary' : 'primary'} busy={busy} onPress={() => open(next.id)} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { gap: space(4) },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space(3) },
  pack: { alignItems: 'center', gap: space(3) },
  center: { textAlign: 'center' },
});
