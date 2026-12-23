// "New badge!" over any screen (ADR-0002). A rare moment, so it gets the delight
// budget: a spring in, a haptic and a jingle. Reduced motion keeps only the fade.
import { createAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Modal, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { dismiss, onBadges, pendingBadges, type Badge } from '../lib/badges';
import { getDeviceSettings } from '../lib/deviceSettings';
import art from '../../avatar/avatar';
import { BADGE_ART, BADGE_SIZE, PALETTE } from '../pixel/sprites';
import { PixelArt } from '../pixel/PixelArt';
import { Button, PixelBox, Txt } from '.';
import { useMotionReduced } from './motion';
import { space } from './theme';

let jingle: ReturnType<typeof createAudioPlayer> | null = null;

function celebrate() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  if (!getDeviceSettings().sound) return;
  jingle ??= createAudioPlayer(require('../../assets/sounds/badge.wav'));
  jingle.seekTo(0).then(() => jingle?.play()).catch(() => {});
}

export function BadgePopup() {
  const [queue, setQueue] = useState<Badge[]>([]);
  const badge = queue[0];
  const reduced = useMotionReduced();
  const shown = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    const load = () => pendingBadges().then(setQueue);
    load();
    return onBadges(load);
  }, []);

  useEffect(() => {
    if (!badge) return;
    celebrate();
    AccessibilityInfo.announceForAccessibility(`New badge: ${badge.name}`);
    shown.set(0);
    shown.set(withTiming(1, { duration: 200 }));
    scale.set(reduced ? 1 : 0.9);
    if (!reduced) scale.set(withSpring(1, { duration: 450, dampingRatio: 0.7 }));
  }, [badge?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const card = useAnimatedStyle(() => ({ opacity: shown.get(), transform: [{ scale: scale.get() }] }));

  if (!badge) return null;
  return (
    <Modal transparent visible animationType="none" onRequestClose={() => dismiss(badge.id)} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Animated.View style={[styles.card, card]}>
          <PixelBox shades={art.SHADES.yellow} padding={space(5)}>
            <View style={styles.content}>
              <Txt kind="title">New badge!</Txt>
              <PixelArt layers={[{ rows: BADGE_ART[badge.sprite] ?? BADGE_ART.star }]} palette={PALETTE} width={BADGE_SIZE} height={BADGE_SIZE} size={192} label={badge.name} />
              <Txt kind="heading" style={styles.center}>{badge.name}</Txt>
              <Txt style={styles.center}>{badge.description}</Txt>
              <Button label={queue.length > 1 ? `Next (${queue.length - 1})` : 'Nice!'} onPress={() => dismiss(badge.id)} style={styles.button} />
            </View>
          </PixelBox>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(20,12,28,0.85)', alignItems: 'center', justifyContent: 'center', padding: space(6) },
  card: { width: '100%', maxWidth: 360 },
  content: { alignItems: 'center', gap: space(3) },
  center: { textAlign: 'center' },
  button: { alignSelf: 'stretch' },
});
