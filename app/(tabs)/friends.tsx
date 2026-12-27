import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { myTrades } from '../../src/lib/gear';
import { friends, type Friend } from '../../src/lib/riders';
import { useSession } from '../../src/lib/session';
import { supabase } from '../../src/lib/supabase';
import { must, useLoad } from '../../src/lib/useLoad';
import { Avatar } from '../../src/pixel/Avatar';
import { Button, ErrorNote, Input, Loading, PixelBox, Screen, Txt } from '../../src/ui';
import { space } from '../../src/ui/theme';
import { useAction } from '../../src/ui/useAction';

type Found = { id: string; username: string; display_name: string; rider_type: string };

export default function Friends() {
  const { profile } = useSession();
  const me = profile!.id;
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<Found | 'none' | null>(null);
  const { busy, run: act, note } = useAction();
  const { data: loaded, error, loading, reload } = useLoad(() => Promise.all([friends(), myTrades()]), [me]);
  const [data, trades] = loaded ?? [];

  const run = (name: string, job: () => Promise<unknown>, done?: string) => act(name, async () => { await job(); await reload(); return done; });

  const search = () => run('search', async () => {
    const [rider] = await must(supabase.rpc('find_rider', { p_username: query }));
    setFound((rider as Found) ?? 'none');
  });

  // Either side of a friendship may delete it (only the blocker lifts a block).
  const unlink = (other: string) =>
    must(supabase.from('friendships').delete()
      .or(`and(requester_id.eq.${me},addressee_id.eq.${other}),and(requester_id.eq.${other},addressee_id.eq.${me})`).select());
  const accept = (other: string) =>
    must(supabase.from('friendships').update({ status: 'accepted' }).eq('requester_id', other).eq('addressee_id', me).select());
  // Kept as a hidden row, so they can't ask again and again.
  const ignore = (other: string) =>
    must(supabase.from('friendships').update({ status: 'ignored' }).eq('requester_id', other).eq('addressee_id', me).select());
  const request = (other: string) =>
    must(supabase.from('friendships').insert({ requester_id: me, addressee_id: other }).select());

  const block = (f: Friend) =>
    Alert.alert(`Block ${f.display_name}?`, "They won't be able to find you or send requests.", [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Block', style: 'destructive', onPress: () => run(`block ${f.other_id}`, async () => supabase.rpc('block_rider', { p_id: f.other_id }).throwOnError()) },
    ]);

  const by = (test: (f: Friend) => boolean) => data?.filter(test) ?? [];
  const incoming = by((f) => f.status === 'pending' && f.incoming);
  const outgoing = by((f) => f.status === 'pending' && !f.incoming);
  const accepted = by((f) => f.status === 'accepted');
  const blocked = by((f) => f.status === 'blocked');
  const link = found && found !== 'none' ? data?.find((f) => f.other_id === found.id) : undefined;

  const card = (f: { other_id: string; display_name: string; username: string; rider_type: string }, actions: React.ReactNode, open?: boolean) => (
    <PixelBox key={f.other_id}>
      <View style={styles.gap}>
        <Pressable disabled={!open} onPress={() => router.push(`/friend/${f.other_id}`)} accessibilityRole={open ? 'button' : undefined} style={styles.row}>
          <Avatar look={data?.find((d) => d.other_id === f.other_id)?.avatar} riderType={f.rider_type} size={48} label={`${f.display_name}'s rider`} />
          <View style={styles.fill}>
            <Txt kind="heading" numberOfLines={1}>{f.display_name}</Txt>
            <Txt kind="muted" numberOfLines={1}>@{f.username}</Txt>
          </View>
        </Pressable>
        {actions}
      </View>
    </PixelBox>
  );

  return (
    <Screen title="Friends" onRefresh={reload} note={note}>
      <Txt kind="muted">Your username is @{profile!.username}</Txt>
      <Input label="Find a rider by username" value={query} onChangeText={(t) => { setQuery(t.toLowerCase()); setFound(null); }}
        autoCapitalize="none" autoCorrect={false} maxLength={20} returnKeyType="search" onSubmitEditing={search} />
      <Button label="Search" kind="secondary" busy={busy === 'search'} disabled={query.length < 3} onPress={search} />
      {found === 'none' ? <Txt kind="muted">No rider with that username.</Txt> : null}
      {found && found !== 'none'
        ? card({ other_id: found.id, ...found },
            link?.status === 'accepted' ? <Txt kind="muted">You are already friends.</Txt>
            : link?.status === 'blocked' ? <Txt kind="muted">You blocked this rider.</Txt>
            : link?.incoming ? <Button label="Accept their request" busy={busy === found.id} onPress={() => run(found.id, () => accept(found.id))} />
            : link ? <Txt kind="muted">Request sent.</Txt>
            : <Button label="Add friend" busy={busy === found.id} onPress={() => run(found.id, () => request(found.id))} />,
            true) // opens the profile; a private one says so
        : null}

      <ErrorNote error={error} retry={reload} />
      {!data && loading ? <Loading /> : null}

      {incoming.length ? <Txt kind="heading">Requests</Txt> : null}
      {incoming.map((f) => card(f, (
        // Three across splits words on a phone, so the main action gets its own row.
        <>
          <Button label="Accept" busy={busy === f.other_id} onPress={() => run(f.other_id, () => accept(f.other_id))} />
          <View style={styles.buttons}>
            <Button style={styles.fill} label="Ignore" kind="quiet" busy={busy === `ignore ${f.other_id}`}
              onPress={() => run(`ignore ${f.other_id}`, () => ignore(f.other_id), "Ignored. They won't be told. Search their username if you change your mind.")} />
            <Button style={styles.fill} label="Block" kind="danger" busy={busy === `block ${f.other_id}`} onPress={() => block(f)} />
          </View>
        </>
      )))}

      {accepted.length ? <Txt kind="heading">Your crew</Txt> : null}
      {accepted.map((f) => card(f, trades?.some((t) => t.from_id === f.other_id)
        ? <Button label="See their trade offer" kind="secondary" onPress={() => router.push(`/trade/${f.other_id}`)} /> : null, true))}

      {outgoing.length ? <Txt kind="heading">Sent</Txt> : null}
      {outgoing.map((f) => card(f, <Button label="Cancel request" kind="quiet" busy={busy === f.other_id} onPress={() => run(f.other_id, () => unlink(f.other_id))} />))}

      {blocked.length ? <Txt kind="heading">Blocked</Txt> : null}
      {blocked.map((f) => card(f, <Button label="Unblock" kind="quiet" busy={busy === f.other_id} onPress={() => run(f.other_id, () => unlink(f.other_id))} />))}

      {data && !data.length && !found ? <Txt kind="muted">Nobody here yet. Ask your crew for their usernames.</Txt> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { gap: space(2) },
  row: { flexDirection: 'row', alignItems: 'center', gap: space(3) },
  buttons: { flexDirection: 'row', gap: space(2) },
  fill: { flex: 1 },
});
