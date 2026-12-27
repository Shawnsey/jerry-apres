// Mountains, maps, badges, seasons and gear, the same for every rider. They come from Supabase,
// so a new mountain needs no app build; the last copy is kept for no signal.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { mapFile, type TrailMapRow } from '../pixel/maps';
import type { Badge } from './badges';
import type { Database } from './database.types';
import type { Gear, Pack } from './gear';
import type { Season } from './seasons';
import { supabase } from './supabase';
import { message, must } from './useLoad';

export type Mountain = Database['public']['Tables']['mountains']['Row'];
export type Catalog = { mountains: Mountain[]; maps: TrailMapRow[]; badges: Badge[]; seasons: Season[]; packs: Pack[]; gear: Gear[] };

const KEY = 'catalog';
let current: { data: Catalog | null; error: string | null } = { data: null, error: null };
const listeners = new Set<() => void>();
const set = (patch: Partial<typeof current>) => {
  current = { ...current, ...patch };
  listeners.forEach((l) => l());
};

const saved = AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (raw) set({ data: { seasons: [], ...JSON.parse(raw) } });
  })
  .catch(() => {}); // unreadable: the refresh replaces it

/** Needs a signed-in rider. With no signal the saved copy stays in use. */
export async function refreshCatalog() {
  await saved;
  set({ error: null });
  try {
    const [mountains, maps, badges, seasons, packs, gear] = await Promise.all([
      must(supabase.from('mountains').select().order('name')),
      must(supabase.from('trail_maps').select()),
      must(supabase.from('badges').select().order('name')),
      must(supabase.from('seasons').select().order('starts_on')),
      must(supabase.from('packs').select()),
      must(supabase.from('gear').select().order('name')),
    ]);
    const data = { mountains, maps, badges, seasons, packs, gear } as unknown as Catalog; // jsonb columns are typed as any JSON
    set({ data });
    // shortcut: one value, ~3 KB per piece of gear. Give gear its own key before it nears Android's 2 MB limit (~500 pieces).
    await AsyncStorage.setItem(KEY, JSON.stringify(data));
    // Now, while there is signal. shortcut: fetches every map (~0.2 MB each), only the nearby ones once there are dozens.
    data.maps.forEach((m) => mapFile(m).catch(() => {})); // TrailMap tries again and says so
  } catch (e) {
    set({ error: message(e) });
  }
}

export const getCatalog = () => current;

export function useCatalogState() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getCatalog,
  );
}

/** For screens past sign-in: the root layout waits for the catalog first. */
export const useCatalog = () => useCatalogState().data!;

/** Picker options, by name. */
export const mountainOptions = (mountains: Mountain[]) => mountains.map((m) => ({ value: m.id, label: m.name }));
