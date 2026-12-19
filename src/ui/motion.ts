import { cubicBezier, useReducedMotion } from 'react-native-reanimated';

import { useDeviceSettings } from '../lib/deviceSettings';

/** Strong ease-out for UI (emil:animate-expo). */
export const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);

/** The phone's setting or the app's own. */
export function useMotionReduced() {
  const system = useReducedMotion();
  return useDeviceSettings().reducedMotion || system;
}
