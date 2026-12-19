import { useSession } from '../../src/lib/session';
import { supabase } from '../../src/lib/supabase';
import { must, useLoad } from '../../src/lib/useLoad';
import { ErrorNote, Loading, Screen, Txt } from '../../src/ui';
import { BadgeGrid } from '../../src/ui/BadgeGrid';

export default function Badges() {
  const { profile } = useSession();
  const { data, error, loading, reload } = useLoad(async () => {
    const [badges, mine] = await Promise.all([
      must(supabase.from('badges').select().order('name')),
      must(supabase.from('user_badges').select().eq('user_id', profile!.id)),
    ]);
    const earned = new Map(mine.map((m) => [m.badge_id!, m.earned_at]));
    // Earned first, newest first.
    badges.sort((a, b) => (earned.get(b.id) ?? '').localeCompare(earned.get(a.id) ?? ''));
    return { badges, earned };
  }, [profile!.id]);

  return (
    <Screen title="Badges" onRefresh={reload} refreshing={loading && Boolean(data)}>
      <ErrorNote error={error} retry={reload} />
      {data ? (
        <>
          <Txt kind="muted">{data.earned.size} of {data.badges.length} earned</Txt>
          <BadgeGrid badges={data.badges} earned={data.earned} />
        </>
      ) : loading ? <Loading /> : null}
    </Screen>
  );
}
