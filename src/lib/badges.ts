// Newly earned badges waiting for the pop-up. Stored, so one earned by a
// geofence while the app was closed still pops up on the next open.
import AsyncStorage from '@react-native-async-storage/async-storage';

/** `locked` is the palette for a badge not earned yet: same shapes, no color. */
export type BadgeArt = { rows: string[]; palette: Record<string, string>; locked: Record<string, string> };
/** No art: a badge queued by a build from before art came with it. */
export type Badge = {
  id: string; name: string; description: string; art?: BadgeArt | null;
  /** Null for badges that are always on. */
  season?: string | null; starts_on?: string | null; ends_on?: string | null; days?: number | null;
};

const KEY = 'pending-badges';
const listeners = new Set<() => void>();
// Reads and writes go in turn, so two badges arriving together are both kept.
let queue: Promise<unknown> = Promise.resolve();
const inTurn = <T>(job: () => Promise<T>) => {
  const next = queue.then(job, job);
  queue = next.catch(() => {});
  return next;
};

export async function pendingBadges(): Promise<Badge[]> {
  try {
    return JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]');
  } catch {
    return [];
  }
}

const save = async (badges: Badge[]) => {
  await AsyncStorage.setItem(KEY, JSON.stringify(badges));
  listeners.forEach((l) => l());
};

export const announce = (badges: Badge[]) =>
  inTurn(async () => {
    if (!badges.length) return;
    const have = await pendingBadges();
    await save([...have, ...badges.filter((b) => !have.some((h) => h.id === b.id))]);
  });

export const dismiss = (id: string) => inTurn(async () => save((await pendingBadges()).filter((b) => b.id !== id)));

export const clearPending = () => inTurn(() => save([]));

export function onBadges(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
