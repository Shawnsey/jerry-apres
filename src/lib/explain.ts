// The plain reason Apple and Google require before asking for "Always" location (ADR-0002).
import * as Location from 'expo-location';
import { Alert } from 'react-native';

export async function explainAlways(reason: string): Promise<boolean> {
  if ((await Location.getBackgroundPermissionsAsync()).granted) return true;
  return new Promise((resolve) => {
    Alert.alert(
      'Location in the background',
      `${reason}\n\nJerry Après collects your location for this even when the app is closed or not in use. Choose "Allow all the time" when your phone asks.`,
      [
        { text: 'Not now', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Continue', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
