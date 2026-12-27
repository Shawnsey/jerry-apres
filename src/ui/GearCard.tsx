import { StyleSheet, View } from 'react-native';

import art from '../../avatar/avatar';
import type { Gear, Rarity } from '../lib/gear';
import { useSession } from '../lib/session';
import { PixelArt } from '../pixel/PixelArt';
import { PixelBox, Txt } from '.';
import { space } from './theme';

const RARITY: Record<Rarity, { name: string; shades?: string[] }> = {
  common: { name: 'Common' },
  rare: { name: 'Rare', shades: art.SHADES.blue },
  epic: { name: 'Epic', shades: art.SHADES.yellow },
};

/** One piece of gear, in your rider's colors. */
export function GearCard({ gear, note, size = 72 }: { gear: Gear; note?: string; size?: number }) {
  const { profile } = useSession();
  const { palette, ski, ...board } = gear.art;
  const { rows } = profile?.rider_type === 'ski' && ski ? ski : board;
  const rarity = RARITY[gear.rarity];
  return (
    <PixelBox shades={rarity.shades} style={styles.card}>
      <View style={styles.content} accessible accessibilityLabel={[gear.name, rarity.name, note].filter(Boolean).join('. ')}>
        <View style={{ height: size, justifyContent: 'center' }}>
          <PixelArt layers={[{ rows }]} palette={{ ...art.paletteFor(profile?.avatar), ...palette }}
            width={rows[0].length} height={rows.length} size={size} label={gear.name} />
        </View>
        <Txt kind="heading" style={styles.center}>{gear.name}</Txt>
        <Txt kind="muted">{rarity.name}</Txt>
        {note ? <Txt kind="muted">{note}</Txt> : null}
      </View>
    </PixelBox>
  );
}

const styles = StyleSheet.create({
  card: { flexGrow: 1, flexBasis: '45%' },
  content: { alignItems: 'center', gap: space(1) },
  center: { textAlign: 'center' },
});
