// The backend, pretend and in this browser only: the tables, the calls the app
// makes, and the check-in rules of supabase/migrations. No request leaves the page.
// shortcut: hand-copied from the SQL, and row access is only sketched. Update it with
// the migrations; the real rules are tested by npm run test:rls.
import type { Badge } from '../src/lib/badges';
import storage from './storage';

export const SUPABASE_URL = 'data:application/json,{}#'; // no extra sign-in providers
export const SUPABASE_KEY = '';
export const configured = true;

type Row = Record<string, any>;
type Tables = Record<string, Row[]>;

const KEY = 'demo-database';
const ME = 'me';
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const at = (ms: number) => new Date(Date.now() + ms).toISOString();

const mountains = [
  { id: 'blue', name: 'Blue Mountain', place: 'Palmerton, PA', lat: 40.815, lng: -75.515, timezone: 'America/New_York' },
  { id: 'loon', name: 'Loon Mountain', place: 'Lincoln, NH', lat: 44.046, lng: -71.636, timezone: 'America/New_York' },
];
const badges: Badge[] = [
  ['first-chair', 'First Chair', 'Your first check-in.', 'chair'],
  ['early-bird', 'Early Bird', 'Checked in between 5 and 9 in the morning.', 'sun'],
  ['regular', 'Regular', 'Checked in on five different days.', 'star'],
  ['east-coast-tour', 'East Coast Tour', 'Rode both Blue and Loon.', 'pine'],
  ['blue-base', 'Blue Base', 'Arrived at the Valley Lodge.', 'blue-base'],
  ['blue-summit', 'Blue Summit', 'Topped out on Blue Mountain.', 'blue-summit'],
  ['blue-apres', 'Slopeside Après', 'Après at the Slopeside Pub, Blue Mountain.', 'blue-apres'],
  ['loon-base', 'Loon Base', 'Arrived at the base of Loon.', 'loon-base'],
  ['loon-summit', 'Loon Summit', 'Topped out on Loon Mountain.', 'loon-summit'],
  ['loon-apres', 'Octagon Après', 'Après at the Octagon Lodge, Loon.', 'loon-apres'],
].map(([id, name, description, sprite]) => ({ id, name, description, sprite }));
const geofences = ([
  ['blue-base', 'blue', 'Valley Lodge & base', -75.5158, 40.8196, -75.5115, 40.8228],
  ['blue-summit', 'blue', 'Summit', -75.5215, 40.8085, -75.5075, 40.8117],
  ['blue-apres', 'blue', 'Slopeside Pub', -75.5215, 40.81, -75.519, 40.8119],
  ['loon-base', 'loon', 'Base area', -71.6362, 44.0545, -71.6268, 44.0574],
  ['loon-summit', 'loon', 'Summit', -71.63, 44.0345, -71.619, 44.0385],
  ['loon-apres', 'loon', 'Octagon Lodge', -71.6309, 44.0556, -71.6284, 44.0575],
] as const).map(([id, mountain, name, west, south, east, north]) => ({ id, mountain, name, west, south, east, north }));

/* ------------------------------------------------------------ the sample crew */

const profile = (id: string, username: string, display_name: string, rider_type: string, avatar: Row, extra: Row = {}) =>
  ({ id, username, display_name, rider_type, avatar, home_mountain: 'blue', onboarded_at: at(0), ...extra });
const checkIn = (user_id: string, geofence_id: string, created_at: string) =>
  ({ user_id, geofence_id, mountain: geofences.find((g) => g.id === geofence_id)!.mountain, created_at });

const seed = (): Tables => ({
  mountains,
  badges,
  profiles: [
    profile('pete', 'powder_pete', 'Powder Pete', 'ski', { jacket: 'teal', helmet: 'yellow', skin: 'tan' }),
    profile('maya', 'maya_shreds', 'Maya', 'snowboard', { jacket: 'magenta', pants: 'offWhite', skin: 'deep' }),
    profile('gus', 'gondola_gus', 'Gondola Gus', 'ski', { jacket: 'yellow', pants: 'purple', helmet: 'blue' }, { home_mountain: 'loon' }),
    profile('sam', 'sam_sends', 'Sam', 'ski', { jacket: 'purple', skin: 'brown' }),
    profile('jo', 'jerry_jo', 'Jerry Jo', 'snowboard', { jacket: 'blue', helmet: 'magenta', skin: 'light' }),
  ],
  preferences: [],
  friendships: [
    { requester_id: 'pete', addressee_id: ME, status: 'accepted' },
    { requester_id: ME, addressee_id: 'maya', status: 'accepted' },
    { requester_id: 'gus', addressee_id: ME, status: 'accepted' },
    { requester_id: 'sam', addressee_id: ME, status: 'pending' },
  ],
  check_ins: [
    checkIn('pete', 'blue-summit', at(-25 * MINUTE)), checkIn('pete', 'blue-base', at(-90 * MINUTE)),
    checkIn('maya', 'blue-apres', at(-2 * DAY)), checkIn('gus', 'loon-summit', at(-50 * MINUTE)),
  ],
  user_badges: [
    ...['first-chair', 'blue-base', 'blue-summit'].map((badge_id) => ({ user_id: 'pete', badge_id, earned_at: at(-90 * MINUTE) })),
    ...['first-chair', 'blue-apres'].map((badge_id) => ({ user_id: 'maya', badge_id, earned_at: at(-2 * DAY) })),
    ...['first-chair', 'loon-summit', 'east-coast-tour'].map((badge_id) => ({ user_id: 'gus', badge_id, earned_at: at(-50 * MINUTE) })),
  ],
  live_locations: [],
});

let signedIn = false;
let db = seed();
let morning = false;
const save = () => storage.setItem(KEY, JSON.stringify({ signedIn, db }));
const ready = storage.getItem(KEY).then((raw) => {
  if (raw) ({ signedIn, db } = JSON.parse(raw));
  db.mountains = mountains;
  db.badges = badges;
  ride();
}).catch(() => { signedIn = false; db = seed(); ride(); });

// Pete laps Blue from summit to base and Gus laps Loon, so the maps have life in them.
const LAPS: Record<string, { from: [number, number]; to: [number, number] }> = {
  pete: { from: [40.8101, -75.5125], to: [40.8212, -75.5134] },
  gus: { from: [44.0378, -71.6273], to: [44.0562, -71.6297] },
};
const liveListeners = new Set<() => void>();
let step = 0;
function ride() {
  step = (step + 1) % 20;
  for (const [user_id, { from, to }] of Object.entries(LAPS)) {
    const t = step / 19;
    const row = { user_id, lat: from[0] + (to[0] - from[0]) * t, lng: from[1] + (to[1] - from[1]) * t, updated_at: at(0), expires_at: at(120 * MINUTE) };
    db.live_locations = [...db.live_locations.filter((l) => l.user_id !== user_id), row];
  }
  liveListeners.forEach((l) => l());
}
setInterval(ride, 4000);

/** For the demo bar: a night passes, and it is early. */
export async function nextMorning() {
  await ready;
  const back = (iso: string) => new Date(Date.parse(iso) - DAY).toISOString();
  db.check_ins.forEach((c) => { if (c.user_id === ME) c.created_at = back(c.created_at); });
  db.user_badges.forEach((b) => { if (b.user_id === ME) b.earned_at = back(b.earned_at); });
  morning = true;
  await save();
}

/* ------------------------------------------------------------------- queries */

const other = (f: Row) => (f.requester_id === ME ? f.addressee_id : f.requester_id);
const isFriend = (id: string) => db.friendships.some((f) => f.status === 'accepted' && other(f) === id);
const isPublic = (id: string) => id === 'jo' || db.preferences.some((p) => p.user_id === id && p.profile_public);

/** Whose rows you may read. */
const VISIBLE: Record<string, (r: Row) => boolean> = {
  profiles: (r) => r.id === ME || isFriend(r.id) || isPublic(r.id),
  user_badges: (r) => r.user_id === ME || isFriend(r.user_id) || isPublic(r.user_id),
  check_ins: (r) => r.user_id === ME || isFriend(r.user_id),
  live_locations: (r) => r.user_id === ME || isFriend(r.user_id),
};

const fail = (message: string, code = '') => Object.assign(new Error(message), { code });

class Query implements PromiseLike<{ data: any; error: any }> {
  private tests: ((r: Row) => boolean)[] = [];
  private change: ((rows: Row[]) => Row[]) | null = null;
  private sort: ((a: Row, b: Row) => number) | null = null;
  private max = Infinity;
  private one: 'single' | 'maybe' | null = null;
  constructor(private table: string) {}

  private where(test: (r: Row) => boolean) { this.tests.push(test); return this; }
  select() { return this; }
  throwOnError() { return this; }
  eq(key: string, value: unknown) { return this.where((r) => r[key] === value); }
  in(key: string, values: unknown[]) { return this.where((r) => values.includes(r[key])); }
  gt(key: string, value: string) { return this.where((r) => r[key] > value); }
  // Every or() in the app names one friendship, by the other rider's id.
  or(filter: string) { return this.where((r) => filter.includes(`.eq.${other(r)}`)); }
  order(key: string, { ascending = true } = {}) { this.sort = (a, b) => String(a[key]).localeCompare(String(b[key])) * (ascending ? 1 : -1); return this; }
  limit(n: number) { this.max = n; return this; }
  single() { this.one = 'single'; return this; }
  maybeSingle() { this.one = 'maybe'; return this; }

  update(patch: Row) {
    this.change = (rows) => {
      if (this.table === 'profiles' && db.profiles.some((p) => p.username === patch.username && !rows.includes(p))) throw fail('taken', '23505');
      return rows.map((r) => Object.assign(r, patch));
    };
    return this;
  }
  delete() {
    this.change = (rows) => { db[this.table] = db[this.table].filter((r) => !rows.includes(r)); return rows; };
    return this;
  }
  insert(row: Row) {
    this.change = () => {
      const added: Row = { status: 'pending', ...row };
      db[this.table].push(added);
      // The sample riders say yes.
      if (this.table === 'friendships') setTimeout(() => { if (added.status === 'pending') { added.status = 'accepted'; save(); } }, 3000);
      return [added];
    };
    return this;
  }
  upsert(row: Row) {
    this.change = () => {
      const added = { ...row, updated_at: at(0) };
      db[this.table] = [...db[this.table].filter((r) => r.user_id !== row.user_id), added];
      return [added];
    };
    return this;
  }

  private async run() {
    await ready;
    try {
      let rows = db[this.table].filter((r) => (VISIBLE[this.table]?.(r) ?? true) && this.tests.every((t) => t(r)));
      if (this.change) {
        rows = this.change(rows);
        await save();
      }
      if (this.sort) rows.sort(this.sort);
      rows = rows.slice(0, this.max).map((r) => (this.table === 'check_ins'
        ? { ...r, geofences: geofences.find((g) => g.id === r.geofence_id), mountains: mountains.find((m) => m.id === r.mountain) } : { ...r }));
      if (this.one === 'single' && !rows.length) throw fail('no rows', 'PGRST116');
      return { data: this.one ? rows[0] ?? null : rows, error: null };
    } catch (error) {
      return { data: null, error };
    }
  }
  then<A, B>(done?: ((v: { data: any; error: any }) => A | PromiseLike<A>) | null, failed?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return this.run().then(done, failed);
  }
}

/* --------------------------------------------------------------------- calls */

const dayOf = (iso: string) => new Date(iso).toDateString();

/** public.check_in, without the speed check: the demo bar jumps between mountains. */
function check_in({ p_lat, p_lng }: Row) {
  const spots = geofences.filter((g) => p_lng > g.west && p_lng < g.east && p_lat > g.south && p_lat < g.north);
  if (!spots.length) return { status: 'no_spot' };
  const mine = () => db.check_ins.filter((c) => c.user_id === ME);
  for (const g of spots) {
    if (!mine().some((c) => c.geofence_id === g.id && Date.parse(c.created_at) > Date.now() - 30 * MINUTE)) db.check_ins.push(checkIn(ME, g.id, at(0)));
  }
  const hour = new Date().getHours();
  const won = ['first-chair', ...spots.map((g) => g.id)];
  if (morning || (hour >= 5 && hour < 9)) won.push('early-bird');
  if (new Set(mine().map((c) => c.mountain)).size >= 2) won.push('east-coast-tour');
  if (new Set(mine().map((c) => dayOf(c.created_at))).size >= 5) won.push('regular');
  const fresh = badges.filter((b) => won.includes(b.id) && !db.user_badges.some((u) => u.user_id === ME && u.badge_id === b.id));
  fresh.forEach((b) => db.user_badges.push({ user_id: ME, badge_id: b.id, earned_at: at(0) }));
  return { status: 'ok', spots, badges: fresh };
}

const CALLS: Record<string, (args: Row) => unknown> = {
  check_in,
  my_friends: () => db.friendships
    .filter((f) => f.status !== 'blocked' || f.requester_id === ME)
    .map((f): Row => {
      const p = db.profiles.find((r) => r.id === other(f))!;
      return { ...p, other_id: p.id, avatar: f.status === 'accepted' ? p.avatar : null, status: f.status, incoming: f.addressee_id === ME };
    })
    .sort((a, b) => a.display_name.localeCompare(b.display_name)),
  find_rider: ({ p_username }) => db.profiles.filter((p) => p.username === p_username.trim() && p.id !== ME),
  block_rider: ({ p_id }) => {
    db.friendships = [...db.friendships.filter((f) => other(f) !== p_id), { requester_id: ME, addressee_id: p_id, status: 'blocked' }];
  },
  nearest_geofences: () => geofences.map((g) => ({
    id: g.id, name: g.name, mountain: g.mountain, lat: (g.south + g.north) / 2, lng: (g.west + g.east) / 2,
    radius_m: Math.max(100, Math.min((g.north - g.south) * 55_500, (g.east - g.west) * 41_000)),
  })),
  delete_account: () => { db = seed(); ride(); },
};

/* ------------------------------------------------------------------- sign-in */

const session = () => (signedIn ? { user: { id: ME } } : null);
const authListeners = new Set<(event: string, next: ReturnType<typeof session>) => void>();
async function setSignedIn(next: boolean) {
  await ready;
  signedIn = next;
  if (next && !db.profiles.some((p) => p.id === ME)) {
    db.profiles.push(profile(ME, 'new_rider', 'New rider', 'snowboard', {}, { home_mountain: null, onboarded_at: null }));
    db.preferences.push({ user_id: ME, units: 'imperial', profile_public: false, share_default_minutes: 120 });
  }
  await save();
  authListeners.forEach((l) => l('', session()));
  return { error: null };
}

export const supabase = {
  from: (table: string) => new Query(table),
  rpc: (name: string, args: Row = {}) => {
    const result = ready.then(async () => {
      const data = CALLS[name](args) ?? null;
      await save();
      return { data, error: null };
    });
    return Object.assign(result, { throwOnError: () => result });
  },
  channel: () => {
    const channel = { listeners: [] as (() => void)[], on: (_e: string, _f: unknown, l: () => void) => { channel.listeners.push(l); liveListeners.add(l); return channel; }, subscribe: () => channel };
    return channel;
  },
  removeChannel: (channel: { listeners: (() => void)[] }) => channel.listeners.forEach((l) => liveListeners.delete(l)),
  functions: { invoke: async () => {} },
  auth: {
    getSession: () => ready.then(() => ({ data: { session: session() } })),
    onAuthStateChange: (listener: (event: string, next: ReturnType<typeof session>) => void) => {
      authListeners.add(listener);
      return { data: { subscription: { unsubscribe: () => authListeners.delete(listener) } } };
    },
    signInWithOtp: async () => ({ error: null }),
    verifyOtp: () => setSignedIn(true),
    signOut: () => setSignedIn(false),
  },
};
