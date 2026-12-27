// Every policy as owner, friend and stranger, against the local stack
// (`npx supabase start`). Run with `npm run test:rls`.
const { execFileSync, execSync } = require('node:child_process');
const { createClient } = require('@supabase/supabase-js');
const { PNG } = require('pngjs');

const env = Object.fromEntries(execSync('npx supabase status -o env', { stdio: ['ignore', 'pipe', 'ignore'] })
  .toString().split('\n').map((l) => l.match(/^(\w+)="(.*)"/)).filter(Boolean).map((m) => [m[1], m[2]]));
if (!env.API_URL?.includes('127.0.0.1')) throw new Error('refusing to run outside the local stack');

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(env.API_URL, env.SERVICE_ROLE_KEY, opts);
const anon = createClient(env.API_URL, env.ANON_KEY, opts);

const BLUE_BASE = { p_lat: 40.82202, p_lng: -75.51364 };
const BLUE_PUB = { p_lat: 40.81092, p_lng: -75.52025 };
const LOON_SUMMIT = { p_lat: 44.03771, p_lng: -71.62817 };
const here = (spot, extra) => ({ ...spot, p_accuracy: 10, ...extra });
const soon = (minutes) => new Date(Date.now() + minutes * 60_000).toISOString();

/** A client signed in the way the app does it, with an emailed one-time code. */
async function signIn(email) {
  const { data, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email });
  if (error) throw error;
  const db = createClient(env.API_URL, env.ANON_KEY, opts);
  const { error: refusedCode } = await db.auth.verifyOtp({ type: 'email', token_hash: data.properties.hashed_token });
  if (refusedCode) throw refusedCode;
  return db;
}

const sql = (query) => execFileSync('docker', ['exec', 'supabase_db_jerry-apres', 'psql', '-U', 'postgres', '-Atc', query]).toString().trim();

async function rider(name) {
  const email = `${name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@test.local`;
  const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (error) throw error;
  return { id: data.user.id, email, db: await signIn(email), username: `${name}_${data.user.id.slice(0, 8)}` };
}

/** Rows returned, or [] when the database refused. */
const rows = async (query) => (await query).data ?? [];
const refused = async (query) => expect((await query).error).not.toBeNull();

let owner, friend, stranger;

beforeAll(async () => {
  [owner, friend, stranger] = await Promise.all(['owner', 'friend', 'stranger'].map(rider));
  for (const u of [owner, friend, stranger]) {
    const { error } = await u.db.from('profiles').update({ username: u.username, display_name: u.username }).eq('id', u.id);
    if (error) throw error;
  }
  const asked = await friend.db.from('friendships').insert({ requester_id: friend.id, addressee_id: owner.id });
  if (asked.error) throw asked.error;
});

afterAll(async () => {
  await Promise.all([owner, friend, stranger].map((u) => u?.db.realtime.disconnect()));
  await Promise.all([owner, friend, stranger].filter(Boolean).map((u) => admin.auth.admin.deleteUser(u.id)));
});

describe('sign-in', () => {
  const password = 'local-test-only-password';
  const byPassword = (email) => anon.auth.signInWithPassword({ email, password });

  test('a password set before the owner first logs in never works', async () => {
    const email = `claim-${Date.now()}@test.local`;
    const { data, error } = await anon.auth.signUp({ email, password });
    expect(error).toBeNull();
    expect(data.session).toBeNull();
    await refused(byPassword(email));
    // The owner's mail app opens the link, then they log in with a code.
    await admin.auth.admin.updateUserById(data.user.id, { email_confirm: true });
    await signIn(email);
    await refused(byPassword(email));
    await admin.auth.admin.deleteUser(data.user.id);
  });

  test('a borrowed phone cannot leave a password behind', async () => {
    const victim = await rider('borrowed');
    await victim.db.auth.updateUser({ password });
    await refused(byPassword(victim.email));
    expect(sql(`select count(*) from auth.users where encrypted_password is not null`)).toBe('0');
    await refused(victim.db.auth.updateUser({ email: `thief-${Date.now()}@test.local` }));
    await refused(victim.db.auth.updateUser({ phone: '+15555550123' }));
    await refused(victim.db.auth.updateUser({ data: { junk: Array.from({ length: 2000 }, () => Math.random()) } }));
    await admin.auth.admin.deleteUser(victim.id);
  });
});

describe('closed by default', () => {
  test('every public table has RLS and nobody signed out can use a table or function', () => {
    expect(sql(`select string_agg(relname, ',') from pg_class where relnamespace = 'public'::regnamespace
      and relkind in ('r','p') and not relrowsecurity`)).toBe('');
    expect(sql(`select string_agg(relname, ',') from pg_class where relnamespace = 'public'::regnamespace
      and relkind in ('r','p','v','m') and has_table_privilege('anon', oid, 'select,insert,update,delete')`)).toBe('');
    expect(sql(`select string_agg(proname, ',') from pg_proc where pronamespace = 'public'::regnamespace
      and has_function_privilege('anon', oid, 'execute')`)).toBe('');
  });

  test('a new table or function starts without grants', () => {
    expect(sql(`begin; create table public.zz (id int); create function public.zz_f() returns int language sql as 'select 1';
      select has_table_privilege('authenticated', 'public.zz', 'select'), has_table_privilege('anon', 'public.zz', 'insert'),
        has_function_privilege('authenticated', 'public.zz_f()', 'execute'), has_function_privilege('anon', 'public.zz_f()', 'execute');
      rollback;`)).toContain('f|f|f|f');
  });
});

describe('friendships', () => {
  test('only the two sides see a request', async () => {
    expect(await rows(owner.db.from('friendships').select())).toHaveLength(1);
    expect(await rows(friend.db.from('friendships').select())).toHaveLength(1);
    expect(await rows(stranger.db.from('friendships').select())).toHaveLength(0);
  });

  test('a pending request grants nothing', async () => {
    expect(await rows(friend.db.from('profiles').select().eq('id', owner.id))).toHaveLength(0);
    const list = await rows(owner.db.rpc('my_friends'));
    expect(list).toMatchObject([{ other_id: friend.id, status: 'pending', incoming: true, avatar: null }]);
  });

  test('you cannot accept your own request, forge one, or ask twice from either side', async () => {
    await friend.db.from('friendships').update({ status: 'accepted' }).eq('requester_id', friend.id);
    await refused(stranger.db.from('friendships').insert({ requester_id: owner.id, addressee_id: stranger.id }));
    await refused(stranger.db.from('friendships').insert({ requester_id: stranger.id, addressee_id: owner.id, status: 'accepted' }));
    await refused(owner.db.from('friendships').insert({ requester_id: owner.id, addressee_id: friend.id }));
    expect((await rows(owner.db.from('friendships').select()))[0].status).toBe('pending');
  });

  test('a stranger cannot accept or delete it', async () => {
    await stranger.db.from('friendships').update({ status: 'accepted' }).eq('requester_id', friend.id);
    await stranger.db.from('friendships').delete().eq('requester_id', friend.id);
    expect((await rows(owner.db.from('friendships').select()))[0].status).toBe('pending');
  });

  test('the addressee accepts', async () => {
    const { error } = await owner.db.from('friendships').update({ status: 'accepted' }).eq('requester_id', friend.id);
    expect(error).toBeNull();
    expect((await rows(friend.db.rpc('my_friends')))[0]).toMatchObject({ status: 'accepted', avatar: {} });
  });

  test('is_friend does not answer about other pairs', async () => {
    expect((await stranger.db.rpc('is_friend', { a: owner.id, b: friend.id })).data).toBe(false);
    expect((await friend.db.rpc('is_friend', { a: friend.id, b: owner.id })).data).toBe(true);
  });
});

describe('profiles and preferences', () => {
  test('owner and friend read the profile, stranger and anon do not', async () => {
    const read = (db) => rows(db.from('profiles').select().eq('id', owner.id));
    expect(await read(owner.db)).toHaveLength(1);
    expect(await read(friend.db)).toHaveLength(1);
    expect(await read(stranger.db)).toHaveLength(0);
    expect(await read(anon)).toHaveLength(0);
  });

  test('only the owner changes it, and never its id', async () => {
    for (const u of [friend, stranger]) await u.db.from('profiles').update({ display_name: 'hacked' }).eq('id', owner.id);
    expect((await rows(owner.db.from('profiles').select().eq('id', owner.id)))[0].display_name).toBe(owner.username);
    await refused(owner.db.from('profiles').update({ id: stranger.id }).eq('id', owner.id));
    await refused(owner.db.from('profiles').insert({ id: owner.id, username: 'another_one', display_name: 'x' }));
  });

  test('preferences are private to their owner', async () => {
    expect(await rows(owner.db.from('preferences').select())).toHaveLength(1);
    for (const u of [friend, stranger]) {
      expect(await rows(u.db.from('preferences').select().eq('user_id', owner.id))).toHaveLength(0);
      await u.db.from('preferences').update({ profile_public: true }).eq('user_id', owner.id);
    }
    expect((await rows(owner.db.from('preferences').select()))[0].profile_public).toBe(false);
  });

  test('profile_public opens the profile to strangers', async () => {
    await owner.db.from('preferences').update({ profile_public: true }).eq('user_id', owner.id);
    expect(await rows(stranger.db.from('profiles').select().eq('id', owner.id))).toHaveLength(1);
    await owner.db.from('preferences').update({ profile_public: false }).eq('user_id', owner.id);
    expect(await rows(stranger.db.from('profiles').select().eq('id', owner.id))).toHaveLength(0);
  });

  test('find_rider gives name only, by exact username', async () => {
    const found = await rows(stranger.db.rpc('find_rider', { p_username: ` ${owner.username.toUpperCase()} ` }));
    expect(found).toEqual([{ id: owner.id, username: owner.username, display_name: owner.username, rider_type: 'snowboard' }]);
    expect(await rows(stranger.db.rpc('find_rider', { p_username: 'owner' }))).toHaveLength(0);
    await refused(anon.rpc('find_rider', { p_username: owner.username }));
  });
});

describe('check-ins and badges', () => {
  test('clients cannot write check_ins, badges or reference data', async () => {
    await refused(owner.db.from('check_ins').insert({ user_id: owner.id, mountain: 'blue', geofence_id: 'blue-base' }));
    await refused(owner.db.from('user_badges').insert({ user_id: owner.id, badge_id: 'first-chair' }));
    await refused(owner.db.from('badges').insert({ id: 'mine', name: 'x', description: 'x', sprite: 'x' }));
    await refused(owner.db.from('geofences').delete().eq('id', 'blue-base'));
    await refused(owner.db.from('mountains').update({ name: 'x' }).eq('id', 'blue'));
    await refused(owner.db.from('trail_maps').update({ path: 'x' }).eq('id', 'blue'));
    await refused(owner.db.from('ski_features').delete().eq('mountain', 'blue'));
    await refused(anon.rpc('check_in', here(BLUE_BASE)));
    await refused(owner.db.from('seasons').update({ starts_on: '2020-01-01' }).eq('id', '2027-28'));
    await refused(owner.db.rpc('earned_by_rule', { p_user: friend.id }));
    expect(await rows(anon.from('badges').select())).toHaveLength(0);
    expect(await rows(anon.from('trail_maps').select())).toHaveLength(0);
    expect(await rows(anon.from('seasons').select())).toHaveLength(0);
  });

  test("a season's badges are hidden until it starts", async () => {
    const seasons = await rows(owner.db.from('seasons').select());
    expect(seasons).toHaveLength(5);
    const today = new Date().toISOString().slice(0, 10);
    const started = seasons.filter((s) => s.starts_on <= today).map((s) => s.id);
    const all = await rows(admin.from('badges').select('id, season'));
    const seen = await rows(owner.db.from('badges').select('id, season'));
    expect(seen.map((b) => b.id).sort()).toEqual(all.filter((b) => !b.season || started.includes(b.season)).map((b) => b.id).sort());
  });

  test('rule badges need the right dates, days, spot and mountains', async () => {
    const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
    const base = { name: 'x', description: 'x', sprite: 'star', days: 1 };
    const made = [
      { ...base, id: 'test-now', starts_on: day(-1), ends_on: day(1) },
      { ...base, id: 'test-over', starts_on: day(-30), ends_on: day(-20) },
      { ...base, id: 'test-summit', kind: 'summit' },
      { ...base, id: 'test-two-days', days: 2 },
    ];
    for (const b of made) expect((await admin.from('badges').insert(b)).error).toBeNull();
    expect((await admin.from('mountains').insert({ id: 'test', name: 'x', place: 'x', lat: 0, lng: 0, timezone: 'America/New_York' })).error).toBeNull();
    const u = await rider('dated');
    const earn = async () => (await u.db.rpc('check_in', here(BLUE_BASE))).data.badges.map((b) => b.id);
    const visited = (mountain, days) => admin.from('check_ins').insert({ user_id: u.id, mountain, geofence_id: 'blue-base', created_at: soon(-days * 1440) });
    const first = await earn();
    expect(first).toContain('test-now');
    for (const id of ['test-over', 'test-summit', 'test-two-days']) expect(first).not.toContain(id);
    // A second mountain that isn't Loon is not the East Coast Tour.
    expect((await visited('test', 3)).error).toBeNull();
    const second = await earn();
    expect(second).toContain('test-two-days');
    expect(second).not.toContain('east-coast-tour');
    expect((await visited('loon', 4)).error).toBeNull();
    expect(await earn()).toContain('east-coast-tour');
    await admin.auth.admin.deleteUser(u.id);
    await admin.from('badges').delete().in('id', made.map((b) => b.id));
    await admin.from('mountains').delete().eq('id', 'test');
  });

  const status = async (args) => (await owner.db.rpc('check_in', args)).data?.status;

  test('rejects poor fixes, old events and places with no spot', async () => {
    expect(await status(here(BLUE_BASE, { p_accuracy: 250 }))).toBe('poor_fix');
    expect(await status(here(BLUE_BASE, { p_at: soon(-60) }))).toBe('stale');
    expect(await status(here({ p_lat: 40.0, p_lng: -75.0 }))).toBe('no_spot');
    expect(await rows(owner.db.from('check_ins').select())).toHaveLength(0);
  });

  test('a good fix records the spot and awards badges once', async () => {
    const first = (await owner.db.rpc('check_in', here(BLUE_BASE))).data;
    expect(first.status).toBe('ok');
    expect(first.spots.map((s) => s.id)).toEqual(['blue-base']);
    expect(first.badges.map((b) => b.id)).toEqual(expect.arrayContaining(['first-chair', 'blue-base']));
    const again = (await owner.db.rpc('check_in', here(BLUE_BASE))).data;
    expect(again).toMatchObject({ status: 'ok', badges: [] });
    expect(await rows(owner.db.from('check_ins').select())).toHaveLength(1);
  });

  test('overlapping spots all count', async () => {
    const pub = (await owner.db.rpc('check_in', here(BLUE_PUB))).data;
    expect(pub.spots.map((s) => s.id).sort()).toEqual(['blue-apres', 'blue-summit']);
    expect(pub.badges.map((b) => b.id)).toEqual(expect.arrayContaining(['blue-apres', 'blue-summit']));
  });

  test('New Hampshire a moment later is impossibly fast', async () => {
    expect(await status(here(LOON_SUMMIT))).toBe('too_fast');
  });

  test('a day later it counts, and completes the tour', async () => {
    const { error } = await admin.from('check_ins').update({ created_at: soon(-24 * 60) }).eq('user_id', owner.id);
    expect(error).toBeNull();
    const loon = (await owner.db.rpc('check_in', here(LOON_SUMMIT))).data;
    expect(loon.badges.map((b) => b.id)).toEqual(expect.arrayContaining(['loon-summit', 'east-coast-tour']));
  });

  test('a mountain with several peaks: each is a spot, only the named ones earn its badge', async () => {
    const u = await rider('peaks');
    const skye = (await u.db.rpc('check_in', here({ p_lat: 43.6077, p_lng: -72.8010 }))).data;
    expect(skye.spots.map((s) => s.id)).toEqual(['killington-skye']);
    expect(skye.badges.map((b) => b.id)).not.toContain('killington-summit');
    const top = (await u.db.rpc('check_in', here({ p_lat: 43.60474, p_lng: -72.81869 }))).data; // the K-1 Gondola's top
    expect(top.badges.map((b) => b.id)).toContain('killington-summit');
    await admin.auth.admin.deleteUser(u.id);
  });

  test('friends see check-ins and badges, strangers do not', async () => {
    for (const table of ['check_ins', 'user_badges']) {
      const read = async (db) => (await rows(db.from(table).select().eq('user_id', owner.id))).length;
      expect(await read(owner.db)).toBeGreaterThan(0);
      expect(await read(friend.db)).toBeGreaterThan(0);
      expect(await read(stranger.db)).toBe(0);
    }
  });

  test('friends see 30 days of check-ins, the owner sees them all', async () => {
    const [oldest] = await rows(owner.db.from('check_ins').select().order('created_at').limit(1));
    await admin.from('check_ins').update({ created_at: soon(-31 * 24 * 60) }).eq('id', oldest.id);
    const seen = async (db) => (await rows(db.from('check_ins').select().eq('id', oldest.id))).length;
    expect(await seen(owner.db)).toBe(1);
    expect(await seen(friend.db)).toBe(0);
    await admin.from('check_ins').update({ created_at: oldest.created_at }).eq('id', oldest.id);
  });

  test('nearest_geofences returns circles, closest first, under the iPhone cap', async () => {
    const spots = await rows(owner.db.rpc('nearest_geofences', { p_lat: 44.04, p_lng: -71.63, p_limit: 50 }));
    expect(spots).toHaveLength(19);
    expect(spots[0].mountain).toBe('loon');
    for (const s of spots) expect(s.radius_m).toBeGreaterThanOrEqual(100);
    expect(await rows(owner.db.rpc('nearest_geofences', { p_lat: 44.04, p_lng: -71.63, p_limit: 2 }))).toHaveLength(2);
  });
});

describe('mountain art', () => {
  test('every badge has 64x64 art in known colors, each one different', async () => {
    const badges = await rows(admin.from('badges').select()); // future seasons too
    expect(badges).toHaveLength(89);
    for (const { art } of badges) {
      expect(art.rows).toHaveLength(64);
      for (const row of art.rows) {
        expect(row).toHaveLength(64);
        for (const c of row) if (c !== '.') expect(art.palette[c] && art.locked[c]).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
    expect(new Set(badges.map((b) => b.art.rows.join())).size).toBe(89);
  });

  test('a newly earned badge arrives with its art', async () => {
    const { badges } = (await friend.db.rpc('check_in', here(BLUE_BASE))).data;
    expect(badges.find((b) => b.id === 'blue-base').art.rows).toHaveLength(64);
  });

  test('every mountain has a map picture anyone can download and no app can change', async () => {
    const mountains = await rows(owner.db.from('mountains').select());
    const maps = await rows(owner.db.from('trail_maps').select());
    expect(maps.map((m) => m.id).sort()).toEqual([...mountains.map((m) => m.id), 'region'].sort());
    for (const map of maps) {
      const res = await fetch(anon.storage.from('maps').getPublicUrl(map.path).data.publicUrl);
      expect(res.status).toBe(200);
      const png = PNG.sync.read(Buffer.from(await res.arrayBuffer()));
      expect([png.width, png.height]).toEqual([map.width, map.height]);
    }
    const [{ path }] = maps;
    const fake = new Blob(['x'], { type: 'image/png' });
    for (const db of [owner.db, anon]) {
      await refused(db.storage.from('maps').upload('fake.png', fake));
      await refused(db.storage.from('maps').upload(path, fake, { upsert: true }));
      await db.storage.from('maps').remove([path]);
    }
    expect((await fetch(anon.storage.from('maps').getPublicUrl(path).data.publicUrl)).status).toBe(200);
  });
});

describe('live locations', () => {
  const point = (u, extra) => ({ user_id: u.id, lat: 40.815, lng: -75.515, expires_at: soon(60), ...extra });
  const seenBy = async (db) => (await rows(db.from('live_locations').select().eq('user_id', owner.id))).length;

  test('only you can create or move your spot, and it needs renewing within 30 minutes', async () => {
    await refused(friend.db.from('live_locations').insert(point(owner)));
    expect((await owner.db.from('live_locations').upsert(point(owner))).error).toBeNull();
    expect((await owner.db.from('live_locations').upsert(point(owner, { lat: 40.816, expires_at: soon(600) }))).error).toBeNull();
    const [{ expires_at }] = await rows(owner.db.from('live_locations').select());
    expect(Date.parse(expires_at)).toBeLessThan(Date.parse(soon(31)));
  });

  test('friends read it, strangers do not', async () => {
    expect(await seenBy(owner.db)).toBe(1);
    expect(await seenBy(friend.db)).toBe(1);
    expect(await seenBy(stranger.db)).toBe(0);
    expect(await seenBy(anon)).toBe(0);
  });

  test('friends cannot move or delete it', async () => {
    await friend.db.from('live_locations').update({ lat: 0 }).eq('user_id', owner.id);
    await friend.db.from('live_locations').delete().eq('user_id', owner.id);
    expect((await rows(friend.db.from('live_locations').select()))[0].lat).toBe(40.816);
  });

  test('off the mountain only a rough area is stored, never one that looks like a resort', async () => {
    const stored = async (lat, lng) => {
      await owner.db.from('live_locations').upsert(point(owner, { lat, lng }));
      const [spot] = await rows(friend.db.from('live_locations').select('lat, lng').eq('user_id', owner.id));
      return [spot.lat, spot.lng];
    };
    expect(await stored(40.6023456, -75.4712345)).toEqual([40.6, -75.5]);
    // 40.8, -75.5 would be inside Blue Mountain's radius.
    expect(await stored(40.7612345, -75.4612345)).toEqual([40.9, -75.5]);
    // A home beside the resort: in its radius, but not in the ski area.
    expect(await stored(40.8365, -75.515)).toEqual([40.9, -75.5]);
    expect(await stored(40.816, -75.515)).toEqual([40.816, -75.515]);
  });

  test('realtime reaches the friend and not the stranger', async () => {
    const heard = { friend: 0, stranger: 0 };
    const deletes = { friend: 0, stranger: 0 };
    const channels = await Promise.all(Object.keys(heard).map(async (who) => {
      const u = who === 'friend' ? friend : stranger;
      await u.db.realtime.setAuth((await u.db.auth.getSession()).data.session.access_token);
      return new Promise((resolve, reject) => {
        const channel = u.db.channel(`t-${who}`).on('postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'live_locations' }, () => { heard[who]++; })
          .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'live_locations' }, () => { deletes[who]++; })
          .subscribe((s) => { if (s === 'SUBSCRIBED') resolve([u, channel]); if (s === 'CHANNEL_ERROR') reject(new Error(s)); });
      });
    }));
    // The server starts streaming a moment after it acknowledges the subscription.
    for (let i = 0; i < 20 && !heard.friend; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      await owner.db.from('live_locations').upsert(point(owner, { lat: 40.8161 + i / 1e5 }));
    }
    await owner.db.from('live_locations').delete().eq('user_id', owner.id);
    await new Promise((r) => setTimeout(r, 1500));
    await owner.db.from('live_locations').upsert(point(owner));
    for (const [u, channel] of channels) await u.db.removeChannel(channel);
    expect(heard.friend).toBeGreaterThan(0);
    expect(heard.stranger).toBe(0);
    // Realtime does not check RLS on DELETE, so it must not send any.
    expect(deletes).toEqual({ friend: 0, stranger: 0 });
  }, 60_000);

  test('an expired spot is invisible to friends even before cleanup', async () => {
    await admin.from('live_locations').update({ expires_at: soon(-1) }).eq('user_id', owner.id);
    expect(await seenBy(friend.db)).toBe(0);
  });

  test('sharing stops by deleting the row', async () => {
    await owner.db.from('live_locations').upsert(point(owner));
    expect((await owner.db.from('live_locations').delete().eq('user_id', owner.id)).error).toBeNull();
    expect(await seenBy(owner.db)).toBe(0);
  });
});

describe('push', () => {
  test('tokens are private and push_state is server-only', async () => {
    expect((await friend.db.rpc('register_push_token', { p_token: `ExponentPushToken[${friend.id}]` })).error).toBeNull();
    expect(await rows(friend.db.from('push_tokens').select())).toHaveLength(1);
    expect(await rows(owner.db.from('push_tokens').select())).toHaveLength(0);
    await refused(owner.db.from('push_tokens').insert({ token: 'x', user_id: owner.id }));
    await refused(owner.db.from('push_state').select());
    await refused(friend.db.rpc('register_push_token', { p_token: 'junk' }));
    for (let i = 0; i < 7; i++) await friend.db.rpc('register_push_token', { p_token: `ExponentPushToken[t${i}]` });
    expect((await rows(friend.db.from('push_tokens').select())).map((t) => t.token).sort())
      .toEqual([2, 3, 4, 5, 6].map((i) => `ExponentPushToken[t${i}]`));
    await friend.db.from('push_tokens').delete().eq('user_id', friend.id);
  });

  test('notify-sharing needs a signed-in caller who is actually sharing', async () => {
    expect((await anon.functions.invoke('notify-sharing')).error).not.toBeNull();
    expect((await owner.db.functions.invoke('notify-sharing')).data).toEqual({ sent: 0 });
  }, 60_000);
});

describe('gear', () => {
  const FIRST = 'first-tracks';
  const own = async (u, gear, count = 1) => {
    const { error } = await admin.from('user_gear').upsert({ user_id: u.id, gear_id: gear, count });
    if (error) throw error;
  };
  const has = async (u, gear) => (await rows(admin.from('user_gear').select().eq('user_id', u.id).eq('gear_id', gear)))[0]?.count ?? 0;
  const offer = (from, to, give, want = null) =>
    from.db.from('trades').insert({ from_id: from.id, to_id: to.id, give_gear: give, want_gear: want }).select().single();

  beforeEach(async () => {
    for (const u of [owner, friend, stranger]) {
      await admin.from('trades').delete().eq('from_id', u.id);
      await admin.from('user_gear').delete().eq('user_id', u.id);
      await admin.from('trade_counts').delete().eq('user_id', u.id);
    }
  });

  test('every badge came with one pack, and only its owner sees it', async () => {
    const badges = await rows(owner.db.from('user_badges').select().eq('user_id', owner.id));
    const packs = await rows(owner.db.from('user_packs').select());
    expect(badges.length).toBeGreaterThan(0);
    expect(packs.map((p) => p.badge_id).sort()).toEqual(badges.map((b) => b.badge_id).sort());
    for (const db of [friend.db, stranger.db, anon]) expect(await rows(db.from('user_packs').select().eq('user_id', owner.id))).toHaveLength(0);
  });

  test('every pack holds at least three pieces, and packs that have not started are hidden', async () => {
    const packs = await rows(admin.from('packs').select('id, starts_on'));
    const gear = await rows(admin.from('gear').select('id, pack_id'));
    for (const p of packs) expect(gear.filter((g) => g.pack_id === p.id).length).toBeGreaterThanOrEqual(3);
    await admin.from('packs').insert({ id: 'later', name: 'x', description: 'x', starts_on: '2999-01-01', art: {} });
    await admin.from('gear').insert({ id: 'later-hat', name: 'x', slot: 'helmet', rarity: 'epic', pack_id: 'later', art: {} });
    expect(await rows(owner.db.from('packs').select().eq('id', 'later'))).toHaveLength(0);
    expect(await rows(owner.db.from('gear').select().eq('id', 'later-hat'))).toHaveLength(0);
    expect(await rows(owner.db.from('gear').select().eq('id', 'pom-beanie'))).toHaveLength(1);
    await admin.from('gear').delete().eq('id', 'later-hat');
    await admin.from('packs').delete().eq('id', 'later');
  });

  test('a pack opens once, for its owner, into three different pieces', async () => {
    const [pack] = await rows(owner.db.from('user_packs').select().is('opened_at', null));
    for (const db of [friend.db, stranger.db, anon]) await refused(db.rpc('open_pack', { p_id: pack.id }));
    const { data, error } = await owner.db.rpc('open_pack', { p_id: pack.id });
    expect(error).toBeNull();
    expect(new Set(data).size).toBe(3);
    await refused(owner.db.rpc('open_pack', { p_id: pack.id }));
    expect((await rows(owner.db.from('user_gear').select().eq('user_id', owner.id))).map((g) => g.gear_id).sort()).toEqual([...data].sort());
  });

  test('nobody writes packs or gear directly', async () => {
    await own(owner, 'pom-beanie');
    await refused(owner.db.from('user_packs').insert({ user_id: owner.id, badge_id: 'regular', pack_id: FIRST }));
    await refused(owner.db.from('user_packs').update({ opened_at: null }).eq('user_id', owner.id));
    await refused(owner.db.from('user_gear').insert({ user_id: owner.id, gear_id: 'hero-cape' }));
    await refused(owner.db.from('user_gear').update({ count: 99 }).eq('user_id', owner.id));
    await refused(owner.db.from('user_gear').delete().eq('user_id', owner.id));
    await refused(owner.db.from('gear').update({ rarity: 'epic' }).eq('id', 'pom-beanie'));
    await refused(owner.db.rpc('move_gear', { p_gear: 'pom-beanie', p_from: friend.id, p_to: owner.id }));
  });

  test('friends see your gear, strangers do not', async () => {
    await own(owner, 'pom-beanie');
    const read = async (db) => (await rows(db.from('user_gear').select().eq('user_id', owner.id))).length;
    expect([await read(owner.db), await read(friend.db), await read(stranger.db), await read(anon)]).toEqual([1, 1, 0, 0]);
  });

  test('you can only wear what you own, where it belongs', async () => {
    await own(owner, 'viking-helm');
    await own(owner, 'grandma-scarf');
    const wear = async (avatar) => (await owner.db.from('profiles').update({ avatar }).eq('id', owner.id).select().single()).data.avatar;
    expect(await wear({ jacket: 'teal', gear: { helmet: 'viking-helm', back: 'hero-cape', board: 'grandma-scarf' } }))
      .toEqual({ jacket: 'teal', gear: { helmet: 'viking-helm' } });
    expect(await wear({ gear: 'viking-helm' })).toEqual({ gear: {} });
    expect(await wear({})).toEqual({});
  });

  test('offers go to friends, for gear each side has', async () => {
    await own(owner, 'pom-beanie');
    await own(friend, 'camo-pants');
    await own(stranger, 'moon-boots');
    await refused(offer(owner, friend, 'hero-cape'));                  // not mine
    await refused(offer(owner, friend, 'pom-beanie', 'hero-cape'));    // not theirs
    await refused(offer(owner, stranger, 'pom-beanie'));               // not a friend
    await refused(friend.db.from('trades').insert({ from_id: owner.id, to_id: friend.id, give_gear: 'pom-beanie' })); // forged
    await refused(owner.db.from('trades').insert({ from_id: owner.id, to_id: friend.id, give_gear: 'pom-beanie', id: owner.id }));
    expect((await offer(owner, friend, 'pom-beanie', 'camo-pants')).error).toBeNull();
    await refused(offer(owner, friend, 'pom-beanie'));                 // one at a time
    expect(await rows(friend.db.from('trades').select())).toHaveLength(1);
    expect(await rows(stranger.db.from('trades').select())).toHaveLength(0);
  });

  test('only the friend accepts, once, and traded gear comes off', async () => {
    await own(owner, 'viking-helm');
    await own(friend, 'hero-cape', 2);
    await owner.db.from('profiles').update({ avatar: { gear: { helmet: 'viking-helm' } } }).eq('id', owner.id);
    const { data: trade } = await offer(owner, friend, 'viking-helm', 'hero-cape');
    for (const db of [owner.db, stranger.db, anon]) await refused(db.rpc('accept_trade', { p_id: trade.id }));
    const both = await Promise.all([1, 2].map(() => friend.db.rpc('accept_trade', { p_id: trade.id })));
    expect(both.filter((r) => !r.error)).toHaveLength(1);
    expect([await has(owner, 'viking-helm'), await has(owner, 'hero-cape')]).toEqual([0, 1]);
    expect([await has(friend, 'viking-helm'), await has(friend, 'hero-cape')]).toEqual([1, 1]);
    expect((await rows(owner.db.from('profiles').select().eq('id', owner.id)))[0].avatar).toEqual({ gear: {} });
  });

  test('an offer fails whole if the gear is gone, and either side can end it', async () => {
    await own(owner, 'pom-beanie');
    await own(friend, 'camo-pants');
    const { data: trade } = await offer(owner, friend, 'pom-beanie', 'camo-pants');
    await admin.from('user_gear').delete().eq('user_id', friend.id);
    await refused(friend.db.rpc('accept_trade', { p_id: trade.id }));
    expect([await has(owner, 'pom-beanie'), await has(friend, 'pom-beanie')]).toEqual([1, 0]);
    await stranger.db.from('trades').delete().eq('id', trade.id);
    expect(await rows(owner.db.from('trades').select())).toHaveLength(1);
    await friend.db.from('trades').delete().eq('id', trade.id);
    expect(await rows(owner.db.from('trades').select())).toHaveLength(0);
  });

  test('ten trades a day, even if the other side deletes their account', async () => {
    const today = new Date().toISOString().slice(0, 10);
    await admin.from('trade_counts').insert({ user_id: friend.id, count: 10, day: '2020-01-01' }); // an old day doesn't count
    const giver = await rider('giver');
    await admin.from('friendships').insert({ requester_id: giver.id, addressee_id: friend.id, status: 'accepted' });
    await own(giver, 'pom-beanie');
    expect((await friend.db.rpc('accept_trade', { p_id: (await offer(giver, friend, 'pom-beanie')).data.id })).error).toBeNull();
    expect((await giver.db.rpc('delete_account')).error).toBeNull();
    expect(await rows(admin.from('trade_counts').select().eq('user_id', friend.id))).toEqual([{ user_id: friend.id, day: today, count: 1 }]);

    await admin.from('trade_counts').update({ count: 10 }).eq('user_id', friend.id);
    await own(owner, 'pom-beanie');
    await refused(friend.db.rpc('accept_trade', { p_id: (await offer(owner, friend, 'pom-beanie')).data.id }));
    expect([await has(owner, 'pom-beanie'), await has(friend, 'pom-beanie')]).toEqual([1, 1]);
    await refused(friend.db.from('trade_counts').select());
    await refused(friend.db.from('trade_counts').delete().eq('user_id', friend.id));
  });
});

describe('blocking and deletion', () => {
  test('a blocked rider cannot lift the block, ask again or find you', async () => {
    await admin.from('trades').delete().eq('from_id', friend.id);
    await admin.from('user_gear').upsert({ user_id: friend.id, gear_id: 'pom-beanie' });
    expect((await friend.db.from('trades').insert({ from_id: friend.id, to_id: owner.id, give_gear: 'pom-beanie' })).error).toBeNull();
    expect((await owner.db.rpc('block_rider', { p_id: friend.id })).error).toBeNull();
    expect(await rows(admin.from('trades').select().eq('from_id', friend.id))).toHaveLength(0);
    await friend.db.from('friendships').delete().eq('addressee_id', owner.id);
    await friend.db.from('friendships').delete().eq('requester_id', owner.id);
    await refused(friend.db.from('friendships').insert({ requester_id: friend.id, addressee_id: owner.id }));
    expect(await rows(friend.db.rpc('my_friends'))).toHaveLength(0);
    expect(await rows(friend.db.rpc('find_rider', { p_username: owner.username }))).toHaveLength(0);
    expect(await rows(friend.db.from('profiles').select().eq('id', owner.id))).toHaveLength(0);
    // Nor are they told, or let in through a public profile.
    expect(await rows(friend.db.from('friendships').select())).toHaveLength(0);
    await owner.db.from('preferences').update({ profile_public: true }).eq('user_id', owner.id);
    expect(await rows(friend.db.from('profiles').select().eq('id', owner.id))).toHaveLength(0);
    expect(await rows(friend.db.from('user_badges').select().eq('user_id', owner.id))).toHaveLength(0);
    await owner.db.from('preferences').update({ profile_public: false }).eq('user_id', owner.id);
    // Blocking back must not turn their block into one they can remove.
    await friend.db.rpc('block_rider', { p_id: owner.id });
    expect((await rows(owner.db.rpc('my_friends')))[0]).toMatchObject({ status: 'blocked', incoming: true });
  });

  test('blocking a stranger cannot be turned into a friendship', async () => {
    const [victim, snoop] = await Promise.all(['victim', 'snoop'].map(rider));
    await victim.db.from('live_locations').upsert({ user_id: victim.id, lat: 40.815, lng: -75.515, expires_at: soon(60) });
    await snoop.db.rpc('block_rider', { p_id: victim.id });
    await snoop.db.from('friendships').update({ status: 'accepted' }).eq('requester_id', victim.id);
    expect((await rows(snoop.db.from('friendships').select()))[0].status).toBe('blocked');
    expect(await rows(snoop.db.from('live_locations').select().eq('user_id', victim.id))).toHaveLength(0);
    expect(await rows(snoop.db.from('profiles').select().eq('id', victim.id))).toHaveLength(0);
    await Promise.all([victim, snoop].map((u) => admin.auth.admin.deleteUser(u.id)));
  });

  test('blocking first does not cancel the other side\'s block', async () => {
    const [victim, stalker] = await Promise.all(['victim', 'stalker'].map(rider));
    await stalker.db.rpc('block_rider', { p_id: victim.id });
    await victim.db.rpc('block_rider', { p_id: stalker.id });
    await stalker.db.from('friendships').delete().eq('addressee_id', stalker.id);
    await refused(stalker.db.from('friendships').insert({ requester_id: stalker.id, addressee_id: victim.id }));
    expect(await rows(victim.db.rpc('my_friends'))).toMatchObject([{ other_id: stalker.id, status: 'blocked' }]);
    await Promise.all([victim, stalker].map((u) => admin.auth.admin.deleteUser(u.id)));
  });

  test('an ignored request looks pending, cannot be repeated, and can still be accepted', async () => {
    const [popular, pest] = await Promise.all(['popular', 'pest'].map(rider));
    const ask = () => pest.db.from('friendships').insert({ requester_id: pest.id, addressee_id: popular.id });
    const answer = (status) => popular.db.from('friendships').update({ status }).eq('requester_id', pest.id);
    expect((await ask()).error).toBeNull();
    expect((await answer('ignored')).error).toBeNull();
    expect((await rows(pest.db.rpc('my_friends')))[0].status).toBe('pending');
    await pest.db.from('friendships').delete().eq('requester_id', pest.id);
    await refused(ask());
    expect((await answer('accepted')).error).toBeNull();
    expect((await rows(pest.db.rpc('my_friends')))[0].status).toBe('accepted');
    await Promise.all([popular, pest].map((u) => admin.auth.admin.deleteUser(u.id)));
  });

  test('at most 50 requests can wait for an answer', async () => {
    const spammer = await rider('spammer');
    const targets = sql(`with u as (insert into auth.users (id, email) select gen_random_uuid(), 'target' || n || '@spam.local'
      from generate_series(1, 51) n returning id) select id from u`).split('\n').filter((l) => l.length === 36);
    const ask = (ids) => spammer.db.from('friendships').insert(ids.map((id) => ({ requester_id: spammer.id, addressee_id: id })));
    await refused(ask(targets)); // all 51 at once
    expect((await ask(targets.slice(0, 50))).error).toBeNull();
    await refused(ask([targets[50]]));
    sql(`delete from auth.users where email like 'target%@spam.local'`);
    await admin.auth.admin.deleteUser(spammer.id);
  });

  test('names are readable and reserved usernames stay free', async () => {
    const set = (patch) => stranger.db.from('profiles').update(patch).eq('id', stranger.id);
    for (const bad of ['\u202Eevil', 'You are\nbanned', '\u3164', ' ', '\u200D', `a${'\u0301'.repeat(9)}`]) await refused(set({ display_name: bad }));
    for (const good of ['Aleksandra Wiśniewska', '👩‍🚀 Jo', 'علی', '雪', 'Jo!']) expect((await set({ display_name: good })).error).toBeNull();
    for (const bad of ['admin', 'support', 'jerryapres_team']) await refused(set({ username: bad }));
  });

  test('delete_account removes the user and everything hanging off them', async () => {
    const gone = await rider('gone');
    await gone.db.rpc('check_in', here(BLUE_BASE));
    expect((await gone.db.rpc('delete_account')).error).toBeNull();
    for (const [table, column] of [['profiles', 'id'], ['preferences', 'user_id'], ['check_ins', 'user_id'], ['user_badges', 'user_id'],
      ['user_packs', 'user_id'], ['user_gear', 'user_id']]) {
      expect(await rows(admin.from(table).select().eq(column, gone.id))).toHaveLength(0);
    }
    await refused(anon.rpc('delete_account'));
  });
});
