// The entrance for rare moments: a new badge, an opened pack. Reduced motion keeps only the fade.
import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { useMotionReduced } from './motion';

/** Plays again whenever `id` changes. */
export function PopIn({ id, style, children }: { id: string; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const reduced = useMotionReduced();
  const shown = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    shown.set(0);
    shown.set(withTiming(1, { duration: 200 }));
    scale.set(reduced ? 1 : 0.9);
    if (!reduced) scale.set(withSpring(1, { duration: 450, dampingRatio: 0.7 }));
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const pop = useAnimatedStyle(() => ({ opacity: shown.get(), transform: [{ scale: scale.get() }] }));
  return <Animated.View style={[style, pop]}>{children}</Animated.View>;
}
