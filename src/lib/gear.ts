// Gear for the avatar: packs from badges, the wardrobe, and trades with friends.
// What each piece looks like is in the catalog; the rules are in the database.
import type art from '../../avatar/avatar';
import { getCatalog, refreshCatalog } from './catalog';
import type { Database } from './database.types';
import { supabase } from './supabase';
import { must } from './useLoad';

export type Rarity = 'common' | 'rare' | 'epic';
export type Gear = { id: string; name: string; slot: string; rarity: Rarity; pack_id: string; art: art.GearArt };
export type Pack = { id: string; name: string; description: string; starts_on: string | null; art: { rows: string[]; palette: Record<string, string> } };
export type Trade = Database['public']['Tables']['trades']['Row'];
export type UnopenedPack = { id: string; badge_id: string; pack_id: string };
export type Owned = Gear & { count: number };

/** Gear rows by id. Fetches the catalog again if it's older than one of them. */
async function pieces(ids: string[]): Promise<Gear[]> {
  const known = () => getCatalog().data?.gear.filter((g) => ids.includes(g.id)) ?? [];
  if (known().length < new Set(ids).size) await refreshCatalog();
  return known();
}

/** A rider's gear by name: yours, or a friend's (RLS decides). */
export async function wardrobe(userId: string): Promise<Owned[]> {
  const rows = await must(supabase.from('user_gear').select().eq('user_id', userId));
  const count = new Map(rows.map((r) => [r.gear_id, r.count]));
  return (await pieces([...count.keys()])).map((g) => ({ ...g, count: count.get(g.id)! }));
}

export const unopenedPacks = (userId: string) =>
  must(supabase.from('user_packs').select('id, badge_id, pack_id').eq('user_id', userId).is('opened_at', null).order('created_at')) as Promise<UnopenedPack[]>;

export const openPack = async (id: string) => pieces(await must(supabase.rpc('open_pack', { p_id: id })));

/** Open offers, to you and from you. */
export const myTrades = () => must(supabase.from('trades').select().is('accepted_at', null)) as Promise<Trade[]>;
