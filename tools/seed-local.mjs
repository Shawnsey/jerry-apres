// Gives a LOCAL account a crew of awkward friends to test against (longest legal
// names, a two-letter one, someone far away, a pending request). Refuses to run
// against a hosted project.
//   node tools/seed-local.mjs you@example.com
import { execSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';

const env = Object.fromEntries(execSync('npx supabase status -o env', { stdio: ['ignore', 'pipe', 'ignore'] })
  .toString().split('\n').map((l) => l.match(/^(\w+)="(.*)"/)).filter(Boolean).map((m) => [m[1], m[2]]));
if (!env.API_URL?.includes('127.0.0.1')) throw new Error('local stack only');

const email = process.argv[2];
if (!email) throw new Error('usage: node tools/seed-local.mjs <email of an account already signed up locally>');

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(env.API_URL, env.SERVICE_ROLE_KEY, opts);
const ok = async (q) => {
  const { data, error } = await q;
  if (error) throw error;
  return data;
};

const { users } = await ok(admin.auth.admin.listUsers({ perPage: 1000 }));
const me = users.find((u) => u.email === email);
if (!me) throw new Error(`no local account for ${email}; sign in from the app first`);

const CREW = [
  { key: 'aleks', display_name: 'Aleksandra Wiśniewska-Kowalczyk', rider_type: 'ski', avatar: { jacket: 'teal', helmet: 'yellow', skin: 'tan' },
    status: 'accepted', checkIn: [40.81092, -75.52025], live: [40.8101, -75.514] },
  { key: 'jo', display_name: 'Jo', rider_type: 'snowboard', avatar: {}, status: 'accepted', checkIn: [44.03771, -71.62817] },
  { key: 'bart', display_name: 'Bartholomew Montgomery Fitzgerald III!!!', rider_type: 'snowboard',
    avatar: { jacket: 'magenta', pants: 'offWhite', skin: 'deep' }, status: 'accepted', live: [40.75, -74.1] },
  { key: 'sam', display_name: 'Sam', rider_type: 'ski', avatar: { jacket: 'purple', skin: 'brown' }, status: 'pending' },
];

for (const c of CREW) {
  const address = `${c.key}@crew.local`;
  const existing = users.find((u) => u.email === address);
  if (existing) await ok(admin.auth.admin.deleteUser(existing.id));
  const { user } = await ok(admin.auth.admin.createUser({ email: address, email_confirm: true }));
  const db = createClient(env.API_URL, env.ANON_KEY, opts);
  const { properties } = await ok(admin.auth.admin.generateLink({ type: 'magiclink', email: address }));
  await ok(db.auth.verifyOtp({ type: 'email', token_hash: properties.hashed_token }));
  await ok(db.from('profiles').update({
    username: `${c.key}_${'the_longest_username'}`.slice(0, 20), display_name: c.display_name, rider_type: c.rider_type,
    avatar: c.avatar, onboarded_at: new Date().toISOString(),
  }).eq('id', user.id));
  await ok(db.from('friendships').insert({ requester_id: user.id, addressee_id: me.id }));
  if (c.status === 'accepted') {
    await ok(admin.from('friendships').update({ status: 'accepted' }).eq('requester_id', user.id).eq('addressee_id', me.id));
  }
  if (c.checkIn) await ok(db.rpc('check_in', { p_lat: c.checkIn[0], p_lng: c.checkIn[1], p_accuracy: 10 }));
  if (c.live) {
    await ok(db.from('live_locations').upsert({ user_id: user.id, lat: c.live[0], lng: c.live[1],
      expires_at: new Date(Date.now() + 2 * 3600_000).toISOString() }));
  }
}
console.log(`seeded ${CREW.length} riders for ${email}`);
