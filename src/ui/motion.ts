import { useReducedMotion } from 'react-native-reanimated';

import { useDeviceSettings } from '../lib/deviceSettings';

/** The phone's setting or the app's own. */
export function useMotionReduced() {
  const system = useReducedMotion();
  return useDeviceSettings().reducedMotion || system;
}
