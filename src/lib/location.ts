// Check-ins, geofences and live sharing (ADR-0001, ADR-0002, ADR-0003).
// Imported by index.js, so the background tasks are defined on every launch.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import brand from '../../brand/colors';
import { announce, type Badge } from './badges';
import { getDeviceSettings, loaded, setDeviceSettings } from './deviceSettings';
import { ALWAYS } from './explain';
import { endingSoon, shouldUpload, type LatLng } from './geo';
import { cancelSharingEnd, notify, scheduleSharingEnd, warnSharingEnd } from './notifications';
import { supabase } from './supabase';
import { noSignal } from './useLoad';
import { turns } from './turns';

const GEOFENCE_TASK = 'jerry-geofences';
const SHARE_TASK = 'jerry-share';
const REFRESH = 'refresh';
const SHARE_KEY = 'sharing';
const STOP_KEY = 'stop-pending'; // the rider whose spot still has to be deleted from the server
const NEAREST = 15; // under the iPhone cap of 20 regions
const REFRESH_RADIUS_M = 5000;

export type CheckIn = {
  status: 'ok' | 'no_spot' | 'poor_fix' | 'stale' | 'too_fast';
  spots?: { id: string; name: string; mountain: string }[];
  badges?: Badge[];
};

export class PermissionDenied extends Error {
  constructor(public need: 'foreground' | 'background') {
    super(need === 'foreground' ? 'Location permission is off.' : `This needs location set to "${ALWAYS}".`);
  }
}

async function requireForeground() {
  const has = await Location.getForegroundPermissionsAsync();
  if (has.granted) return;
  if (!(await Location.requestForegroundPermissionsAsync()).granted) throw new PermissionDenied('foreground');
}

/** "Always", asked only when sharing or auto check-in is switched on (ADR-0002). */
async function requireBackground() {
  await requireForeground();
  const has = await Location.getBackgroundPermissionsAsync();
  if (has.granted) return;
  if (!(await Location.requestBackgroundPermissionsAsync()).granted) throw new PermissionDenied('background');
}

const FIX_TIMEOUT_MS = 20_000;

async function currentFix(): Promise<Location.LocationObject> {
  if (!(await Location.hasServicesEnabledAsync())) throw new Error("Your phone's location is off. Turn it on and try again.");
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      // No Google "improve accuracy" dialog: GPS alone is fine outdoors, and the server rejects poor fixes.
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High, mayShowUserSettingsDialog: false }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Couldn't get a GPS fix. Step outside and try again.")), FIX_TIMEOUT_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** The server decides what this position is worth; nothing is awarded here. */
async function report({ coords, timestamp }: Location.LocationObject): Promise<CheckIn> {
  const { data, error } = await supabase.rpc('check_in', {
    p_lat: coords.latitude,
    p_lng: coords.longitude,
    p_accuracy: coords.accuracy ?? 9999,
    p_at: new Date(timestamp).toISOString(),
  });
  // It may have counted with only the answer lost, so don't call it failed.
  if (error) throw noSignal(error) ? new Error("No signal, so we couldn't confirm your check-in. Try again in a moment.") : error;
  const result = data as CheckIn;
  await announce(result.badges ?? []);
  return result;
}

/** The "Check in" button: needs only "While using". */
export async function checkInNow(): Promise<CheckIn> {
  await requireForeground();
  return report(await currentFix());
}

/** With no signal an expired token can't be renewed: that is an error, not a sign-out. */
const signedIn = async () => {
  const { data, error } = await supabase.auth.getSession();
  return Boolean(data.session || error);
};

/* ---------------------------------------------------------- auto check-in */

export async function stopGeofences() {
  if (await Location.hasStartedGeofencingAsync(GEOFENCE_TASK).catch(() => false)) {
    await Location.stopGeofencingAsync(GEOFENCE_TASK);
  }
}

/** Watches the nearest spots, plus a wide circle that says when to look again. */
export async function refreshGeofences() {
  await loaded;
  if (!getDeviceSettings().autoCheckIn || !(await signedIn())) return stopGeofences();
  if (!(await Location.getBackgroundPermissionsAsync()).granted) {
    await setDeviceSettings({ autoCheckIn: false }); // so Settings doesn't say it's on
    return stopGeofences();
  }
  const here = (await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 })) ?? (await currentFix());
  const { latitude, longitude } = here.coords;
  const { data, error } = await supabase.rpc('nearest_geofences', { p_lat: latitude, p_lng: longitude, p_limit: NEAREST });
  if (error) throw error;
  await Location.startGeofencingAsync(GEOFENCE_TASK, [
    ...data.map((s) => ({ identifier: s.id, latitude: s.lat, longitude: s.lng, radius: s.radius_m, notifyOnEnter: true, notifyOnExit: false })),
    { identifier: REFRESH, latitude, longitude, radius: REFRESH_RADIUS_M, notifyOnEnter: false, notifyOnExit: true },
  ]);
}

export async function enableAutoCheckIn() {
  await requireBackground();
  // Android geofences silently never fire without Google's "Location Accuracy".
  if (Platform.OS === 'android') {
    await Location.enableNetworkProviderAsync().catch(() => {
      throw new Error('Automatic check-ins need "Location Accuracy" turned on. The Check in button works without it.');
    });
  }
}

TaskManager.defineTask<{ eventType: Location.GeofencingEventType; region: Location.LocationRegion }>(
  GEOFENCE_TASK,
  async ({ data, error }) => {
    if (error) return void console.warn('geofence error', error.message);
    if (!data || !(await signedIn())) return;
    const { eventType, region } = data;
    try {
      if (region.identifier === REFRESH) {
        if (eventType === Location.GeofencingEventType.Exit) await refreshGeofences();
        return;
      }
      if (eventType !== Location.GeofencingEventType.Enter) return;
      // The event means the phone just took a fix. Asking for a new one from the
      // background can hang for minutes on Android.
      const fresh = await Location.getLastKnownPositionAsync({ maxAge: 2 * 60_000, requiredAccuracy: 100 });
      const result = await report(fresh ?? (await currentFix()));
      for (const badge of result.badges ?? []) await notify('New badge!', `${badge.name}: ${badge.description}`);
    } catch (e) {
      console.warn('automatic check-in failed', e); // no signal on the hill; the button still works
    }
  },
);

/* ------------------------------------------------------------ live sharing */

export type Sharing = { userId: string; expiresAt: number; warned?: boolean };
const listeners = new Set<() => void>();
let lastSent: (LatLng & { at: number }) | null = null;
// Uploads and the final delete go in turn, so a late upload can't undo a stop.
const inTurn = turns();

export function onSharingChange(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export async function getSharing(): Promise<Sharing | null> {
  const raw = await AsyncStorage.getItem(SHARE_KEY);
  const sharing: Sharing | null = raw ? JSON.parse(raw) : null;
  if (!sharing) finishStop().catch(() => {});
  if (sharing && sharing.expiresAt <= Date.now()) {
    await stopSharing();
    return null;
  }
  return sharing;
}

async function upload({ userId, expiresAt }: Sharing, { coords }: Location.LocationObject) {
  const { error } = await supabase.from('live_locations').upsert({
    user_id: userId,
    lat: coords.latitude,
    lng: coords.longitude,
    expires_at: new Date(expiresAt).toISOString(),
  });
  if (error) throw error;
  lastSent = { lat: coords.latitude, lng: coords.longitude, at: Date.now() };
}

async function watch(expiresAt: number) {
  const until = new Date(expiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  await Location.startLocationUpdatesAsync(SHARE_TASK, {
    accuracy: Location.Accuracy.High,
    timeInterval: 20_000,
    // Not a distance: a phone lying still must still wake to notice the time is up.
    distanceInterval: 0,
    showsBackgroundLocationIndicator: true,
    pausesUpdatesAutomatically: false,
    foregroundService: {
      notificationTitle: 'Sharing your spot with friends',
      notificationBody: `Until ${until}. Open the app to stop.`,
      notificationColor: brand.magenta,
    },
  });
}

export async function startSharing(minutes: number) {
  await requireBackground();
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const userId = data.session?.user.id;
  if (!userId) throw new Error('Sign in to share your spot.');
  const sharing = { userId, expiresAt: Date.now() + minutes * 60_000 };
  // Upload first: if the server refuses, nothing starts tracking.
  const fix = await currentFix();
  await inTurn(async () => {
    await upload(sharing, fix);
    await AsyncStorage.removeItem(STOP_KEY);
    await AsyncStorage.setItem(SHARE_KEY, JSON.stringify(sharing));
  });
  await watch(sharing.expiresAt);
  await scheduleSharingEnd(sharing.expiresAt);
  listeners.forEach((l) => l());
  supabase.functions.invoke('notify-sharing').catch(() => {}); // a missed push never blocks sharing
}

/** Deletes the spot a stop left behind. False when the server can't be reached yet. */
const finishStop = () =>
  inTurn(async () => {
    const userId = await AsyncStorage.getItem(STOP_KEY);
    if (!userId) return true;
    const { error } = await supabase.from('live_locations').delete().eq('user_id', userId);
    if (!error) await AsyncStorage.removeItem(STOP_KEY);
    return !error;
  });

/** False when friends may still see the last spot, until a retry works or the server's 30 minutes pass. */
export async function stopSharing(): Promise<boolean> {
  if (await Location.hasStartedLocationUpdatesAsync(SHARE_TASK).catch(() => false)) {
    await Location.stopLocationUpdatesAsync(SHARE_TASK);
  }
  const raw = await AsyncStorage.getItem(SHARE_KEY);
  if (raw) await AsyncStorage.setItem(STOP_KEY, (JSON.parse(raw) as Sharing).userId);
  await AsyncStorage.removeItem(SHARE_KEY);
  await cancelSharingEnd();
  listeners.forEach((l) => l());
  return finishStop();
}

TaskManager.defineTask<{ locations: Location.LocationObject[] }>(SHARE_TASK, async ({ data, error }) => {
  if (error || !data?.locations.length) return;
  try {
    const sharing = await getSharing(); // stops itself once expired
    if (!sharing || !(await signedIn())) return void (await stopSharing());
    if (!sharing.warned && endingSoon(sharing.expiresAt, Date.now())) {
      await AsyncStorage.setItem(SHARE_KEY, JSON.stringify({ ...sharing, warned: true }));
      await warnSharingEnd();
    }
    const latest = data.locations[data.locations.length - 1];
    const point = { lat: latest.coords.latitude, lng: latest.coords.longitude };
    if (!shouldUpload(lastSent, point, Date.now())) return;
    await inTurn(async () => {
      if (await AsyncStorage.getItem(SHARE_KEY)) await upload(sharing, latest); // unless stopped meanwhile
    });
  } catch (e) {
    console.warn('could not update your spot', e);
  }
});

/** On sign-out: nothing keeps tracking, and nothing of yours is left behind. */
export async function stopAllLocation() {
  await stopSharing().catch(() => {});
  await stopGeofences().catch(() => {});
}
