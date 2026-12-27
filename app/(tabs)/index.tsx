// The map: check in, share your spot, see your friends (ADR-0003).
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { mountainOptions, useCatalog } from '../../src/lib/catalog';
import { explainAlways } from '../../src/lib/explain';
import { myTrades } from '../../src/lib/gear';
import { resortAt } from '../../src/lib/geo';
import { checkInNow, getSharing, onSharingChange, startSharing, stopSharing, type CheckIn, type Sharing } from '../../src/lib/location';
import { askForNotifications } from '../../src/lib/notifications';
import { friends, isStale, liveSpots, recentCheckIns, whereabouts } from '../../src/lib/riders';
import { dayOf, eventsOn, seasonOn, whenToEarn } from '../../src/lib/seasons';
import { useSession } from '../../src/lib/session';
import { supabase } from '../../src/lib/supabase';
import { useLoad } from '../../src/lib/useLoad';
import { Avatar } from '../../src/pixel/Avatar';
import { place } from '../../src/pixel/maps';
import { TrailMap, type Marker } from '../../src/pixel/TrailMap';
import { Button, Choices, Dropdown, ErrorNote, Loading, PixelBox, Screen, Txt } from '../../src/ui';
import { space } from '../../src/ui/theme';
import { useAction } from '../../src/ui/useAction';

const DURATIONS = [30, 60, 120, 240, 480];
const durationLabel = (m: number) => (m < 60 ? `${m} min` : `${+(m / 60).toFixed(1)} h`);
const clock = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

const RESULT: Record<CheckIn['status'], string> = {
  ok: 'Checked in',
  no_spot: "You're not at a check-in spot yet. Try a lodge, the base or the summit.",
  poor_fix: 'The GPS fix is too fuzzy. Step outside and try again in a moment.',
  stale: 'That location was out of date. Try again.',
  too_fast: "That's further than you could have travelled since your last check-in.",
};

function useSharing() {
  const [sharing, setSharing] = useState<Sharing | null>(null);
  useEffect(() => {
    const load = () => getSharing().then(setSharing).catch(() => {});
    load();
    const off = onSharingChange(load);
    const timer = setInterval(load, 30_000);
    return () => { off(); clearInterval(timer); };
  }, []);
  return sharing;
}

export default function MapScreen() {
  const { profile, preferences } = useSession();
  const me = profile!.id;
  const { mountains, maps, badges, seasons } = useCatalog();
  const today = dayOf(new Date());
  const [event] = eventsOn(badges, seasonOn(seasons, today), today);
  const [picked, setPicked] = useState<string | null>(null);
  const region = maps.find((m) => m.id === 'region');
  const mapped = mountains.filter((m) => maps.some((t) => t.id === m.id));
  const [zoomed, setZoomed] = useState(false);
  const [minutes, setMinutes] = useState(preferences?.share_default_minutes ?? 120);
  const { busy, run, note } = useAction();
  const sharing = useSharing();

  const { data, error, loading, reload } = useLoad(async () => {
    const [list, live, trades] = await Promise.all([friends(), liveSpots(), myTrades()]);
    const accepted = list.filter((f) => f.status === 'accepted');
    const checkIns = accepted.length ? await recentCheckIns(accepted.map((f) => f.other_id)) : [];
    return { accepted, live, checkIns, requests: list.filter((f) => f.status === 'pending' && f.incoming).length, offers: trades.filter((t) => t.to_id === me).length };
  }, [me]);

  useEffect(() => {
    // Friends move in realtime; the timer catches stopped and expired shares and ages "last seen".
    const channel = supabase.channel(`friends-live-${Date.now()}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'live_locations' }, () => reload())
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'live_locations' }, () => reload())
      .subscribe();
    const timer = setInterval(reload, 30_000);
    return () => { supabase.removeChannel(channel); clearInterval(timer); };
  }, [reload]);

  const checkIn = () => run('check', async () => {
    const result = await checkInNow();
    reload();
    if (result.status !== 'ok') return RESULT[result.status];
    if (result.spots?.length) setPicked(result.spots[0].mountain);
    return `Checked in at ${result.spots?.map((s) => s.name).join(' and ')}.`;
  });

  const share = (length: number) => run('share', async () => {
    if (!(await explainAlways('Friends can see your spot on the mountain until the time is up, with your phone in your pocket.'))) return;
    await askForNotifications();
    await startSharing(length);
    await reload();
  });

  const mine = data?.live.find((l) => l.user_id === me);
  // The rider's own pick, else where they are, else home, else everything.
  const map = [picked, mine && resortAt(mine, mountains)?.id, profile!.home_mountain, 'region']
    .flatMap((id) => maps.find((m) => m.id === id) ?? [])[0] ?? maps[0];
  const markers: Marker[] = [];
  if (data) {
    if (mine) markers.push({ id: me, lat: mine.lat, lng: mine.lng, look: profile!.avatar, label: 'You', me: true });
    for (const f of data.accepted) {
      const at = data.live.find((l) => l.user_id === f.other_id);
      // Riders at a resort are on its trail map; the rest only on the region map.
      if (at && (map === region || resortAt(at, mountains)?.id === map.id)) {
        markers.push({ id: f.other_id, lat: at.lat, lng: at.lng, look: f.avatar, label: f.display_name, stale: isStale(at) });
      }
    }
  }
  const endingSoon = sharing && sharing.expiresAt - Date.now() < 10 * 60_000;
  // The server drops a spot 30 minutes after the phone last got through.
  const seen = mine && Date.now() - Date.parse(mine.updated_at) < 30 * 60_000;

  return (
    <Screen title="Jerry Après" onRefresh={reload} note={note}
      footer={<Button label="Check in" busy={busy === 'check'} onPress={checkIn} />}>
      <Dropdown label="Map" value={map.id} onChange={setPicked}
        options={[...mountainOptions(mapped), ...(region ? [{ value: 'region', label: 'Region' }] : [])]} />
      <TrailMap map={map} markers={markers} zoomed={zoomed} />
      <Button label={zoomed ? 'Zoom out' : 'Zoom in'} kind="quiet" onPress={() => setZoomed((z) => !z)} />

      {event ? (
        <Pressable onPress={() => router.navigate('/badges')} accessibilityRole="button" accessibilityHint="Opens your badges">
          <PixelBox>
            <Txt kind="heading">{event.name}</Txt>
            <Txt kind="muted">Event badge. {whenToEarn(event, today)}.</Txt>
          </PixelBox>
        </Pressable>
      ) : null}

      <PixelBox>
        <View style={styles.gap}>
          {sharing ? (
            <>
              <Txt kind="heading">Sharing until {clock(sharing.expiresAt)}</Txt>
              <Txt kind="muted">{endingSoon ? 'Almost done. Keep going?' : seen || busy === 'share' ? 'Your friends can see your spot.'
                : data ? "No signal lately, so friends can't see your spot." : "Can't check whether friends see your spot."}</Txt>
              {/* Only when it adds time: it could cut a longer share short. */}
              {Date.now() + (minutes - 5) * 60_000 > sharing.expiresAt ? (
                <Button label={`Extend to ${durationLabel(minutes)} from now`} kind="secondary" busy={busy === 'share'} onPress={() => share(minutes)} />
              ) : null}
              <Button label="Stop sharing" kind="danger" busy={busy === 'stop'} onPress={() => run('stop', async () => {
                const gone = await stopSharing();
                reload();
                return gone ? undefined : 'Stopped. No signal, so friends may see your last spot for up to 30 minutes.';
              })} />
            </>
          ) : (
            <>
              <Choices label="Share my spot for" value={minutes} onChange={setMinutes}
                options={[...new Set([...DURATIONS, minutes])].sort((a, b) => a - b).map((m) => ({ value: m, label: durationLabel(m) }))} />
              <Button label="Share my spot" kind="secondary" busy={busy === 'share'} onPress={() => share(minutes)} />
            </>
          )}
        </View>
      </PixelBox>

      <ErrorNote error={error} retry={reload} />
      {data?.requests ? <Button label={`Friend requests (${data.requests})`} kind="secondary" onPress={() => router.navigate('/friends')} /> : null}
      {data?.offers ? <Button label={`Trade offers (${data.offers})`} kind="secondary" onPress={() => router.navigate('/friends')} /> : null}

      <Txt kind="heading">Friends</Txt>
      {!data && loading ? <Loading /> : null}
      {data && !data.accepted.length ? (
        <>
          <Txt kind="muted">No friends yet. Add them by username.</Txt>
          <Button label="Find friends" kind="quiet" onPress={() => router.navigate('/friends')} />
        </>
      ) : null}
      {data?.accepted.map((f) => (
        <Pressable key={f.other_id} onPress={() => router.push(`/friend/${f.other_id}`)} accessibilityRole="button">
          <PixelBox>
            <View style={styles.row}>
              <Avatar look={f.avatar} riderType={f.rider_type} size={56} label={`${f.display_name}'s rider`} />
              <View style={styles.fill}>
                <Txt kind="heading" numberOfLines={1}>{f.display_name}</Txt>
                <Txt kind="muted">
                  {whereabouts({
                    live: data.live.find((l) => l.user_id === f.other_id),
                    checkIn: data.checkIns.find((c) => c.user_id === f.other_id),
                    mountains,
                    me: mine,
                    units: (preferences?.units ?? 'imperial') as 'imperial' | 'metric',
                    onRegion: (p) => Boolean(region && place(region, p)),
                  })}
                </Txt>
              </View>
            </View>
          </PixelBox>
        </Pressable>
      ))}
      <Txt kind="muted">Run and lift data © OpenStreetMap contributors.</Txt>
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { gap: space(3) },
  row: { flexDirection: 'row', alignItems: 'center', gap: space(3) },
  fill: { flex: 1 },
});
