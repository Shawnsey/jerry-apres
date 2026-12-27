// A friend (or a public profile): rider, badges and check-ins, as far as RLS allows.
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, View } from 'react-native';

import { useCatalog } from '../../src/lib/catalog';
import { ago } from '../../src/lib/geo';
import { recentCheckIns } from '../../src/lib/riders';
import { useSession } from '../../src/lib/session';
import { supabase } from '../../src/lib/supabase';
import { must, useLoad } from '../../src/lib/useLoad';
import { Avatar } from '../../src/pixel/Avatar';
import { Button, ErrorNote, Loading, Screen, Txt } from '../../src/ui';
import { BadgeGrid } from '../../src/ui/BadgeGrid';
import { useAction } from '../../src/ui/useAction';

export default function FriendScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useSession().profile!.id;
  const catalog = useCatalog();
  const { busy, run, note } = useAction();
  const { data, error, loading, reload } = useLoad(async () => {
    // No row means RLS hides it.
    const { data: rider } = await supabase.from('profiles').select().eq('id', id).maybeSingle().throwOnError();
    if (!rider) return { rider: null };
    const [link, earned, checkIns] = await Promise.all([
      // Only your own rows are readable, so any accepted one for this id is ours.
      must(supabase.from('friendships').select('status').eq('status', 'accepted').or(`requester_id.eq.${id},addressee_id.eq.${id}`)),
      must(supabase.from('user_badges').select().eq('user_id', id)),
      recentCheckIns([id]),
    ]);
    const mine = new Map(earned.map((e) => [e.badge_id!, e.earned_at]));
    return { rider, isFriend: link.length > 0, earned: mine, checkIns: checkIns.slice(0, 10) };
  }, [id]);

  const confirm = (title: string, body: string, action: () => PromiseLike<{ error: unknown }>) =>
    Alert.alert(title, body, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: title,
        style: 'destructive',
        onPress: () => run(title, async () => {
          const { error: e } = await action();
          if (e) throw e;
          router.back();
        }),
      },
    ]);

  const rider = data?.rider;
  const badges = catalog.badges.filter((b) => data?.earned?.has(b.id));
  return (
    <Screen edges={['bottom', 'left', 'right']} onRefresh={reload} note={note}>
      <ErrorNote error={error} retry={reload} />
      {!data && loading ? <Loading /> : null}
      {data && !rider ? <Txt>This rider&apos;s profile is private.</Txt> : null}
      {rider ? (
        <>
          <View style={{ alignItems: 'center', gap: 8 }}>
            <Avatar look={rider.avatar} riderType={rider.rider_type} size={200} animate label={`${rider.display_name}'s rider`} />
            <Txt kind="heading" style={{ textAlign: 'center' }}>{rider.display_name}</Txt>
            <Txt kind="muted">@{rider.username}</Txt>
          </View>

          {data.isFriend ? <Button label="Trade gear" kind="secondary" onPress={() => router.push(`/trade/${id}`)} /> : null}

          <Txt kind="heading">Badges</Txt>
          {badges.length ? <BadgeGrid badges={badges} earned={data.earned} /> : <Txt kind="muted">No badges yet.</Txt>}

          <Txt kind="heading">Recent check-ins</Txt>
          {data.checkIns.length ? data.checkIns.map((c) => (
            <Txt key={c.created_at + c.geofences?.name}>{c.geofences?.name}, {c.mountains?.name} · {ago(c.created_at)}</Txt>
          )) : <Txt kind="muted">Nothing to show.</Txt>}

          {data.isFriend ? <Button label="Remove friend" kind="quiet" busy={busy === 'Remove friend'} onPress={() => confirm('Remove friend', `You and ${rider.display_name} will no longer see each other.`, () =>
            supabase.from('friendships').delete()
              .or(`and(requester_id.eq.${me},addressee_id.eq.${id}),and(requester_id.eq.${id},addressee_id.eq.${me})`))} /> : null}
          <Button label="Block" kind="danger" busy={busy === 'Block'} onPress={() => confirm('Block', `${rider.display_name} won't be able to find you or send requests.`, () =>
            supabase.rpc('block_rider', { p_id: id }))} />
        </>
      ) : null}
    </Screen>
  );
}
