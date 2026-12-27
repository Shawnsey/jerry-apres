// The plain reason Apple and Google require before asking for "Always" location (ADR-0002).
import * as Location from 'expo-location';
import { Alert, Platform } from 'react-native';

/** What each phone calls it in its own prompt and settings. */
export const ALWAYS = Platform.OS === 'ios' ? 'Always' : 'Allow all the time';

export async function explainAlways(reason: string): Promise<boolean> {
  if ((await Location.getBackgroundPermissionsAsync()).granted) return true;
  return new Promise((resolve) => {
    Alert.alert(
      'Location in the background',
      `${reason}\n\nJerry Après collects your location for this even when the app is closed or not in use. Choose "${ALWAYS}" when your phone asks.`,
      [
        { text: 'Not now', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Continue', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
