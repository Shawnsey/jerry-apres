import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { supabase } from './supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const EXTEND_ID = 'share-ending';

async function channel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Badges and friends',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
}

export async function askForNotifications(): Promise<boolean> {
  await channel();
  const has = await Notifications.getPermissionsAsync();
  const granted = has.granted || (await Notifications.requestPermissionsAsync()).granted;
  if (granted) await registerPushToken();
  return granted;
}

/**
 * Lets friends' "started sharing" pushes reach this phone. Needs an EAS project
 * id (and FCM credentials on Android); without them this does nothing.
 */
export async function registerPushToken(): Promise<string | null> {
  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId || !Device.isDevice || !(await Notifications.getPermissionsAsync()).granted) return null;
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    await supabase.rpc('register_push_token', { p_token: data });
    return data;
  } catch (e) {
    console.warn('push registration failed', e);
    return null;
  }
}

export async function notify(title: string, body: string) {
  await channel();
  await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null }).catch(() => {});
}

const ENDING = { title: 'Sharing ends in 5 minutes', body: 'Open Jerry Après to keep sharing your spot.' };

/** "Extend?" five minutes before sharing ends (ADR-0001). Exact on iOS. */
export async function scheduleSharingEnd(expiresAt: number) {
  await cancelSharingEnd();
  const at = expiresAt - 5 * 60_000;
  if (at <= Date.now()) return;
  await channel();
  await Notifications.scheduleNotificationAsync({
    identifier: EXTEND_ID,
    content: ENDING,
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at), channelId: 'default' },
  }).catch(() => {});
}

/**
 * The same notice, now. Android may run the scheduled one many minutes late, so
 * the location task sends it on time and this drops the pending copy.
 */
export async function warnSharingEnd() {
  await cancelSharingEnd();
  await channel();
  await Notifications.scheduleNotificationAsync({ identifier: EXTEND_ID, content: ENDING, trigger: null }).catch(() => {});
}

export const cancelSharingEnd = () => Notifications.cancelScheduledNotificationAsync(EXTEND_ID).catch(() => {});
