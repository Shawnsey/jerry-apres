import { useCatalog } from '../../src/lib/catalog';
import { useSession } from '../../src/lib/session';
import { supabase } from '../../src/lib/supabase';
import { must, useLoad } from '../../src/lib/useLoad';
import { ErrorNote, Loading, Screen, Txt } from '../../src/ui';
import { BadgeGrid } from '../../src/ui/BadgeGrid';

export default function Badges() {
  const { profile } = useSession();
  const { badges } = useCatalog();
  const { data: earned, error, loading, reload } = useLoad(async () => {
    const mine = await must(supabase.from('user_badges').select().eq('user_id', profile!.id));
    return new Map(mine.map((m) => [m.badge_id!, m.earned_at]));
  }, [profile!.id]);

  return (
    <Screen title="Badges" onRefresh={reload} refreshing={loading && Boolean(earned)}>
      <ErrorNote error={error} retry={reload} />
      {earned ? (
        <>
          <Txt kind="muted">{earned.size} of {badges.length} earned</Txt>
          {/* Earned first, newest first. */}
          <BadgeGrid earned={earned}
            badges={[...badges].sort((a, b) => (earned.get(b.id) ?? '').localeCompare(earned.get(a.id) ?? ''))} />
        </>
      ) : loading ? <Loading /> : null}
    </Screen>
  );
}
