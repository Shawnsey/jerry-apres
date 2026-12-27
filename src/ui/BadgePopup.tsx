// "New badge!" over any screen (ADR-0002). A rare moment, so it gets the delight
// budget: a spring in, a haptic and a jingle.
import { createAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Modal, ScrollView, StyleSheet, View } from 'react-native';

import { dismiss, onBadges, pendingBadges, type Badge } from '../lib/badges';
import { getDeviceSettings } from '../lib/deviceSettings';
import art from '../../avatar/avatar';
import { BADGE_SIZE } from '../pixel/sprites';
import { PixelArt } from '../pixel/PixelArt';
import { Button, PixelBox, Txt } from '.';
import { PopIn } from './PopIn';
import { space } from './theme';

let jingle: ReturnType<typeof createAudioPlayer> | null = null;

export function celebrate() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  if (!getDeviceSettings().sound) return;
  jingle ??= createAudioPlayer(require('../../assets/sounds/badge.wav'));
  jingle.seekTo(0).then(() => jingle?.play()).catch(() => {});
}

export function BadgePopup() {
  const [queue, setQueue] = useState<Badge[]>([]);
  const badge = queue[0];

  useEffect(() => {
    const load = () => pendingBadges().then(setQueue);
    load();
    return onBadges(load);
  }, []);

  useEffect(() => {
    if (!badge) return;
    celebrate();
    AccessibilityInfo.announceForAccessibility(`New badge: ${badge.name}`);
  }, [badge?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!badge) return null;
  return (
    <Modal transparent visible animationType="none" onRequestClose={() => dismiss(badge.id)} statusBarTranslucent>
      <ScrollView style={styles.shade} contentContainerStyle={styles.backdrop}>
        <PopIn id={badge.id} style={styles.card}>
          <PixelBox shades={art.SHADES.yellow} padding={space(5)}>
            <View style={styles.content}>
              <Txt kind="title">New badge!</Txt>
              {badge.art ? <PixelArt layers={[{ rows: badge.art.rows }]} palette={badge.art.palette} width={BADGE_SIZE} height={BADGE_SIZE} size={192} label={badge.name} /> : null}
              <Txt kind="heading" style={styles.center}>{badge.name}</Txt>
              <Txt style={styles.center}>{badge.description}</Txt>
              <Txt kind="muted" style={styles.center}>It comes with a gear pack.</Txt>
              {queue.length > 1 ? (
                <Button label={`Next (${queue.length - 1})`} onPress={() => dismiss(badge.id)} style={styles.button} />
              ) : (
                <>
                  <Button label="Open my packs" onPress={() => { dismiss(badge.id); router.navigate('/packs'); }} style={styles.button} />
                  <Button label="Later" kind="quiet" onPress={() => dismiss(badge.id)} style={styles.button} />
                </>
              )}
            </View>
          </PixelBox>
        </PopIn>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  shade: { flex: 1, backgroundColor: 'rgba(20,12,28,0.85)' },
  // Scrolls when large text makes the card taller than the phone.
  backdrop: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: space(6) },
  card: { width: '100%', maxWidth: 360 },
  content: { alignItems: 'center', gap: space(3) },
  center: { textAlign: 'center' },
  button: { alignSelf: 'stretch' },
});
