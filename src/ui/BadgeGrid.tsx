import { StyleSheet, View } from 'react-native';

import type { Badge } from '../lib/badges';
import { PixelArt } from '../pixel/PixelArt';
import { BADGE_ART, BADGE_SIZE, LOCKED, PALETTE } from '../pixel/sprites';
import { PixelBox, Txt } from '.';
import { space } from './theme';

/** Badges, earned ones in color. `earned` maps badge id to when. */
export function BadgeGrid({ badges, earned }: { badges: Badge[]; earned: Map<string, string> }) {
  return (
    <View style={styles.grid}>
      {badges.map((b) => {
        const at = earned.get(b.id);
        const when = at ? new Date(at).toLocaleDateString() : 'Not yet';
        return (
          <PixelBox key={b.id} style={styles.cell}>
            <View style={styles.content} accessible accessibilityLabel={`${b.name}. ${b.description} ${at ? `Earned ${when}` : 'Not earned yet'}`}>
              <PixelArt layers={[{ rows: BADGE_ART[b.sprite] ?? BADGE_ART.star }]} palette={at ? PALETTE : LOCKED} width={BADGE_SIZE} height={BADGE_SIZE} size={96} label={b.name} />
              <Txt kind="heading" style={styles.center}>{b.name}</Txt>
              <Txt kind="muted" style={styles.center}>{b.description}</Txt>
              <Txt kind="muted">{when}</Txt>
            </View>
          </PixelBox>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space(3) },
  cell: { flexGrow: 1, flexBasis: '45%' },
  content: { alignItems: 'center', gap: space(1) },
  center: { textAlign: 'center' },
});
