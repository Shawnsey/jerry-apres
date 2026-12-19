// Settings that stay on this phone (ADR-0001, ADR-0002).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export type DeviceSettings = {
  sound: boolean;
  musicVolume: number; // 0..1
  reducedMotion: boolean;
  autoCheckIn: boolean; // tied to this phone's "Always" location permission
};

const KEY = 'device-settings';
let current: DeviceSettings = { sound: true, musicVolume: 0, reducedMotion: false, autoCheckIn: false };
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

export const loaded = AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (raw) current = { ...current, ...JSON.parse(raw) };
    emit();
  })
  .catch(() => {}); // unreadable settings fall back to the defaults

export const getDeviceSettings = () => current;

export async function setDeviceSettings(patch: Partial<DeviceSettings>) {
  await loaded;
  current = { ...current, ...patch };
  emit();
  await AsyncStorage.setItem(KEY, JSON.stringify(current));
}

export function useDeviceSettings() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getDeviceSettings,
  );
}
