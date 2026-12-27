// Friends and what they are up to, as one list the screens share.
import type { Mountain } from './catalog';
import { ago, formatDistance, distanceMeters, resortAt, STALE_MS, type LatLng, type Units } from './geo';
import { supabase } from './supabase';
import { must } from './useLoad';

export type Friend = { other_id: string; username: string; display_name: string; rider_type: string; avatar: unknown; status: string; incoming: boolean };
export type Live = { user_id: string; lat: number; lng: number; updated_at: string; expires_at: string };
export type CheckInRow = { user_id: string; created_at: string; geofences: { name: string } | null; mountains: { name: string } | null };

export const friends = () => must(supabase.rpc('my_friends')) as Promise<Friend[]>;

/** Your own row and your friends' (RLS decides). */
export const liveSpots = () =>
  must(supabase.from('live_locations').select().gt('expires_at', new Date().toISOString())) as Promise<Live[]>;

export const recentCheckIns = (userIds: string[]) =>
  must(supabase.from('check_ins').select('user_id, created_at, geofences(name), mountains(name)')
    .in('user_id', userIds).order('created_at', { ascending: false }).limit(100)) as unknown as Promise<CheckInRow[]>;

export const isStale = (live: Live, now = Date.now()) => now - Date.parse(live.updated_at) > STALE_MS;

/** One line on where a friend is: live spot first, else their last check-in. */
export function whereabouts(
  { live, checkIn, mountains, me, units, onRegion }:
  { live?: Live; checkIn?: CheckInRow; mountains: Mountain[]; me?: LatLng; units: Units; onRegion: (p: LatLng) => boolean },
  now = Date.now(),
): string {
  if (live) {
    const resort = resortAt(live, mountains);
    const place = resort ? `At ${resort.name}` : onRegion(live) ? 'On the road' : 'Far away';
    const parts = [place];
    // Off the mountain spots are rounded to about 11 km, too rough for a distance.
    if (me && resort && resortAt(me, mountains)) parts.push(`${formatDistance(distanceMeters(me, live), units)} from you`);
    if (isStale(live, now)) parts.push(`last seen ${ago(live.updated_at, now)}`);
    return parts.join(' · ');
  }
  if (!checkIn) return 'Not sharing right now';
  return `Checked in at ${checkIn.geofences?.name}, ${checkIn.mountains?.name} ${ago(checkIn.created_at, now)}`;
}
