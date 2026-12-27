import { useCatalog } from '../../src/lib/catalog';
import { dayOf, niceDay, seasonOn, sortBadges } from '../../src/lib/seasons';
import { useSession } from '../../src/lib/session';
import { supabase } from '../../src/lib/supabase';
import { must, useLoad } from '../../src/lib/useLoad';
import { ErrorNote, Loading, PixelBox, Screen, Txt } from '../../src/ui';
import { BadgeGrid } from '../../src/ui/BadgeGrid';

export default function Badges() {
  const { profile } = useSession();
  const { badges, seasons } = useCatalog();
  const { data: earned, error, loading, reload } = useLoad(async () => {
    const mine = await must(supabase.from('user_badges').select().eq('user_id', profile!.id));
    return new Map(mine.map((m) => [m.badge_id!, m.earned_at]));
  }, [profile!.id]);

  const today = dayOf(new Date());
  const season = seasonOn(seasons, today);
  const next = seasons.find((s) => s.starts_on > today);
  const lists = earned && sortBadges(badges, season, earned, today);
  const newest = earned ? badges.filter((b) => earned.has(b.id)).sort((a, b) => earned.get(b.id)!.localeCompare(earned.get(a.id)!)).slice(0, 2) : [];
  const count = (list: typeof badges) => `${list.filter((b) => earned?.has(b.id)).length} of ${list.length} earned`;

  return (
    <Screen title="Badges" onRefresh={reload}>
      <ErrorNote error={error} retry={reload} />
      {earned && lists ? (
        <>
          {newest.length ? (
            <>
              <Txt kind="heading">Latest</Txt>
              <Txt kind="muted">{`${earned.size} ${earned.size === 1 ? 'badge' : 'badges'} earned so far.`}</Txt>
              <BadgeGrid badges={newest} earned={earned} />
            </>
          ) : null}
          {season ? (
            <>
              <PixelBox>
                <Txt kind="heading">{season.name}</Txt>
                <Txt>{season.tagline}</Txt>
                <Txt kind="muted">{count(lists.season)}. Season ends {niceDay(season.ends_on)}.</Txt>
                {next ? <Txt kind="muted">Next: {next.name}, {niceDay(next.starts_on)}.</Txt> : null}
              </PixelBox>
              <BadgeGrid badges={lists.season} earned={earned} />
            </>
          ) : null}
          <Txt kind="heading">Any season</Txt>
          <Txt kind="muted">{count(lists.always)}</Txt>
          <BadgeGrid badges={lists.always} earned={earned} />
          {lists.past.length ? (
            <>
              <Txt kind="heading">Past seasons</Txt>
              <BadgeGrid badges={lists.past} earned={earned} />
            </>
          ) : null}
        </>
      ) : loading ? <Loading /> : null}
    </Screen>
  );
}
