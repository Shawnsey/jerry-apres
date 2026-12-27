// Trade gear with a friend: answer their offer, or make one of your own.
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useCatalog } from '../../src/lib/catalog';
import { myTrades, wardrobe, type Owned, type Trade } from '../../src/lib/gear';
import { useSession } from '../../src/lib/session';
import { supabase } from '../../src/lib/supabase';
import { message, must, useLoad } from '../../src/lib/useLoad';
import { Button, Choices, ErrorNote, Loading, PixelBox, Screen, Txt } from '../../src/ui';
import { GearCard } from '../../src/ui/GearCard';
import { space } from '../../src/ui/theme';

const GIFT = '';
const options = (gear: Owned[]) => gear.map((g) => ({ value: g.id, label: g.count > 1 ? `${g.name} x${g.count}` : g.name }));

export default function TradeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile, reload: reloadProfile } = useSession();
  const me = profile!.id;
  const { gear } = useCatalog();
  const [give, setGive] = useState<string | null>(null);
  const [want, setWant] = useState(GIFT);
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const { data, error, loading, reload } = useLoad(async () => {
    const [{ data: rider }, trades, mine, theirs] = await Promise.all([
      supabase.from('profiles').select('display_name').eq('id', id).maybeSingle().throwOnError(),
      myTrades(), wardrobe(me), wardrobe(id),
    ]);
    return {
      name: rider?.display_name, mine, theirs,
      incoming: trades.find((t) => t.from_id === id),
      outgoing: trades.find((t) => t.to_id === id),
    };
  }, [me, id]);

  const run = async (key: string, job: () => Promise<unknown>, done: string) => {
    setBusy(key);
    setFailed(null);
    setNote(null);
    try {
      await job();
      setNote(done);
      setGive(null);
      setWant(GIFT);
    } catch (e) {
      setFailed(message(e));
    }
    await reload();
    setBusy(null);
  };

  const remove = (t: Trade) => must(supabase.from('trades').delete().eq('id', t.id).select());
  const accept = async (t: Trade) => {
    await supabase.rpc('accept_trade', { p_id: t.id }).throwOnError();
    await reloadProfile(); // your rider may have been wearing it
  };

  const swap = (left: [string, string | null], right: [string, string | null]) => (
    <View style={styles.row}>
      {[left, right].map(([title, gearId]) => {
        const piece = gear.find((g) => g.id === gearId);
        return (
          <View key={title} style={styles.side}>
            <Txt kind="muted">{title}</Txt>
            {piece ? <GearCard gear={piece} /> : <PixelBox style={styles.fill}><Txt kind="muted">{gearId ? 'A piece this app hasn’t loaded yet.' : 'Nothing, it’s a gift'}</Txt></PixelBox>}
          </View>
        );
      })}
    </View>
  );

  // A piece can be traded away while its chip is still picked.
  const giving = data?.mine.some((g) => g.id === give) ? give : null;
  const wanting = data?.theirs.some((g) => g.id === want) ? want : GIFT;

  return (
    <Screen edges={['bottom', 'left', 'right']} onRefresh={reload} refreshing={loading && Boolean(data)}>
      <ErrorNote error={failed ?? error} retry={() => { setFailed(null); reload(); }} />
      {note ? <PixelBox><Txt accessibilityLiveRegion="polite">{note}</Txt></PixelBox> : null}
      {!data && loading ? <Loading /> : null}
      {data && !data.name ? <Txt>This rider&apos;s profile is private.</Txt> : null}

      {data?.name && data.incoming ? (
        <>
          <Txt kind="heading">{data.name} offers</Txt>
          {swap(['You get', data.incoming.give_gear], ['You give', data.incoming.want_gear])}
          <Button label="Accept" busy={busy === 'accept'} onPress={() => run('accept', () => accept(data.incoming!), 'Done! It’s in your gear.')} />
          <Button label="No thanks" kind="quiet" busy={busy === 'decline'} onPress={() => run('decline', () => remove(data.incoming!), 'Offer turned down.')} />
        </>
      ) : null}

      {data?.name && data.outgoing ? (
        <>
          <Txt kind="heading">Your offer to {data.name}</Txt>
          {swap(['You give', data.outgoing.give_gear], ['You get', data.outgoing.want_gear])}
          <Txt kind="muted">Waiting for an answer.</Txt>
          <Button label="Take it back" kind="quiet" busy={busy === 'cancel'} onPress={() => run('cancel', () => remove(data.outgoing!), 'Offer taken back.')} />
        </>
      ) : null}

      {data?.name && !data.outgoing ? (
        <>
          <Txt kind="heading">Offer {data.name} a trade</Txt>
          {data.mine.length ? (
            <>
              <Choices label="You give" value={giving} onChange={setGive} options={options(data.mine)} />
              <Choices label="You get" value={wanting} onChange={setWant}
                options={[{ value: GIFT, label: 'Nothing' }, ...options(data.theirs.filter((g) => g.id !== giving))]} />
              {giving ? swap(['You give', giving], ['You get', wanting || null]) : null}
              <Button label={wanting ? 'Send offer' : 'Send gift'} disabled={!giving} busy={busy === 'send'}
                onPress={() => run('send', () => must(supabase.from('trades').insert({ from_id: me, to_id: id, give_gear: giving!, want_gear: wanting || null }).select()),
                  `Sent. ${data.name} has to accept it.`)} />
            </>
          ) : <Txt kind="muted">You have no gear yet. Earn a badge to get a pack.</Txt>}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space(3) },
  side: { flex: 1, gap: space(2) },
  fill: { flexGrow: 1 },
});
