import { earnedByRule } from '../../demo/rules';
import type { Badge } from '../lib/badges';
import { eventsOn, seasonOn, sortBadges, whenToEarn, type Season } from '../lib/seasons';

const seasons: Season[] = [
  { id: 'one', name: 'One', tagline: '', starts_on: '2026-11-15', ends_on: '2027-11-14' },
  { id: 'two', name: 'Two', tagline: '', starts_on: '2027-11-15', ends_on: '2028-11-14' },
];
const badge = (id: string, season: string | null, starts_on: string | null, ends_on: string | null): Badge => ({ id, name: id, description: '', season, starts_on, ends_on });
const badges = [
  badge('always', null, null, null),
  { ...badge('ten-days', 'one', '2026-11-15', '2027-11-14'), days: 10 },
  badge('all-season', 'one', '2026-11-15', '2027-11-14'),
  badge('over', 'one', '2026-12-31', '2027-01-03'),
  badge('later', 'one', '2027-04-03', '2027-04-11'),
  badge('now', 'one', '2027-02-12', '2027-02-15'),
  badge('won', 'one', '2027-01-16', '2027-01-18'),
  badge('old', 'two', '2027-11-25', '2027-11-28'),
];
const ids = (list: Badge[]) => list.map((b) => b.id);

test('a season covers its first and last day', () => {
  expect(seasonOn(seasons, '2027-11-14')?.id).toBe('one');
  expect(seasonOn(seasons, '2027-11-15')?.id).toBe('two');
  expect(seasonOn(seasons, '2028-11-15')).toBeUndefined();
});

test('badges come in the order to do them', () => {
  const lists = sortBadges(badges, seasons[0], new Map([['won', '2027-01-17'], ['old', '2027-11-26']]), '2027-02-13');
  expect(ids(lists.season)).toEqual(['now', 'all-season', 'ten-days', 'later', 'won', 'over']);
  expect(ids(lists.always)).toEqual(['always']);
  expect(ids(lists.past)).toEqual(['old']);
});

test('only short badges count as events', () => {
  expect(ids(eventsOn(badges, seasons[0], '2027-02-15'))).toEqual(['now']);
  expect(eventsOn(badges, seasons[0], '2027-02-16')).toEqual([]);
  expect(eventsOn(badges, undefined, '2027-02-15')).toEqual([]);
});

test('the dates are worded for today', () => {
  const now = badges.find((b) => b.id === 'now')!;
  expect(whenToEarn(now, '2027-02-01')).toMatch(/12.*15/);
  expect(whenToEarn(now, '2027-02-13')).toMatch(/^Now until .*15/);
  expect(whenToEarn(now, '2027-02-15')).toBe('Last day');
  expect(whenToEarn(now, '2027-02-16')).toBe('Over');
  expect(whenToEarn(badges[0], '2027-02-16')).toBe('Not yet');
  expect(whenToEarn(badge('x', null, '2026-11-15', '2031-11-14'), '2027-02-16')).toContain('2031');
});

test('the demo awards badges by the same rules as earned_by_rule', () => {
  const at = (day: string, mountain = 'blue', kind = 'base') => ({ mountain, kind, created_at: new Date(day).toISOString() });
  const rules = [
    { id: 'three-days', days: 3 },
    { id: 'both', days: 1, mountains: ['blue', 'loon'] },
    { id: 'evening', days: 1, starts_on: '2027-12-18', ends_on: '2027-12-22', from_time: '16:00', to_time: '23:59' },
    { id: 'summit', days: 1, kind: 'summit' },
    { id: 'spot', days: null },
  ];
  expect(earnedByRule(rules, [at('2027-12-18T12:00'), at('2027-12-18T14:00'), at('2027-12-19T12:00')])).toEqual([]);
  expect(earnedByRule(rules, [at('2027-12-22T23:59', 'loon')])).toEqual(['evening']);
  expect(earnedByRule(rules, [at('2027-12-23T18:00'), at('2027-12-24T18:00', 'loon'), at('2027-12-25T18:00', 'blue', 'summit')])).toEqual(['three-days', 'both', 'summit']);
});
