// Which badges are on, coming up or over. The server decides what is earned
// (earned_by_rule); this only sorts and words the same dates.
import type { Badge } from './badges';
import type { Database } from './database.types';

export type Season = Database['public']['Tables']['seasons']['Row'];

/** Dates are '2027-01-16', so they compare as text. */
export const dayOf = (d: Date) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');

export const seasonOn = (seasons: Season[], today: string) => seasons.find((s) => s.starts_on <= today && today <= s.ends_on);

const isOn = (b: Badge, today: string) => (!b.starts_on || b.starts_on <= today) && (!b.ends_on || today <= b.ends_on);

/** Events open now, the one ending first at the front. Badges that run all season aren't events. */
export const eventsOn = (badges: Badge[], season: Season | undefined, today: string) =>
  badges.filter((b) => season && b.season === season.id && b.ends_on !== season.ends_on && isOn(b, today)).sort(byEnd);

const byEnd = (a: Badge, b: Badge) => (a.ends_on ?? '9').localeCompare(b.ends_on ?? '9') || (a.days ?? 0) - (b.days ?? 0);
const byStart = (a: Badge, b: Badge) => (a.starts_on ?? '').localeCompare(b.starts_on ?? '');

/** The Badges screen's sections: this season by what to do next, the always-on ones, and trophies from past seasons. */
export function sortBadges(badges: Badge[], season: Season | undefined, earned: Map<string, string>, today: string) {
  const newestFirst = (a: Badge, b: Badge) => (earned.get(b.id) ?? '').localeCompare(earned.get(a.id) ?? '');
  const ours = badges.filter((b) => season && b.season === season.id);
  const todo = ours.filter((b) => !earned.has(b.id));
  return {
    season: [
      ...todo.filter((b) => isOn(b, today)).sort(byEnd),
      ...todo.filter((b) => b.starts_on && b.starts_on > today).sort(byStart),
      ...ours.filter((b) => earned.has(b.id)).sort(newestFirst),
      ...todo.filter((b) => b.ends_on && b.ends_on < today).sort(byStart),
    ],
    always: badges.filter((b) => !b.season).sort(newestFirst),
    past: badges.filter((b) => b.season && b.season !== season?.id && earned.has(b.id)).sort(newestFirst),
  };
}

export const niceDay = (day: string, withYear = false) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString([], { month: 'short', day: 'numeric', ...(withYear && { year: 'numeric' }) });
};

/** The line under a badge that isn't earned yet. */
export function whenToEarn(b: Badge, today: string) {
  if (!b.starts_on || !b.ends_on) return 'Not yet';
  if (today > b.ends_on) return 'Over';
  // A year away or more, "Nov 14" alone would mislead.
  const until = niceDay(b.ends_on, Number(b.ends_on.slice(0, 4)) - Number(today.slice(0, 4)) > 1);
  if (today >= b.starts_on) return b.starts_on === b.ends_on ? 'Today only' : today === b.ends_on ? 'Last day' : `Now until ${until}`;
  return b.starts_on === b.ends_on ? niceDay(b.starts_on) : `${niceDay(b.starts_on)} to ${until}`;
}
