# ADR-0001: Login, user info and preferences

**Status:** Accepted
**Date:** 2026-12-18
**Deciders:** shawnsey
**Amended:** 2026-12-27 by the [security review](../security-review.md): codes only (no email
link), rough locations off the mountain, 30 days of check-ins for friends, ignored requests.

## Context

Jerry Après is a 16-bit style app where skiers and snowboarders log in, build a
pixel avatar, collect badges and see where their friends are on the mountain.
The repo has no backend yet, only the avatar sprite code (plain JavaScript and
a canvas, no build step).

We need to decide:

1. How people sign up and log in.
2. Where we keep user info (profile, avatar), preferences, badges and friends.
3. How "track each other" works without leaking anyone's location.

Forces at play:

- **One developer, hobby budget.** Every server we run is a server we patch.
  Free tier should carry us through beta.
- **Phones on a chairlift.** Cold fingers, gloves, bad signal. Passwords are a
  bad fit. Sessions must survive days offline-ish without re-login.
- **Location is sensitive data.** Live position of a person is the most
  dangerous thing this app will store. Kids ski too.
- **Badges must be earned, not typed in.** A client must not be able to award
  itself a badge.
- **"Track each other" is relational.** Friends, requests, who-can-see-whom is
  a natural fit for SQL and row-level rules.

Assumptions (change these and the decision may change):

- ~~Web app / installable PWA first, native apps later if ever.~~ Changed:
  it's a native mobile app (see ADR-0002). The data model and rules still hold.
- "Track each other" means friends see each other's check-ins and, only while
  someone chooses to share, their live spot on the mountain.
- Users are 13+ at launch (see Consequences).

## Decision

Use **Supabase** (hosted Postgres + Supabase Auth + Row Level Security +
Realtime) as the whole backend. No custom API server for now.

- **Login:** passwordless. Email one-time code, plus "Sign in with
  Google" and "Sign in with Apple". No passwords stored by us, ever.
- **Sessions:** Supabase's short-lived access token + refresh token, kept by
  `supabase-js` on the device. Users stay logged in until they log out.
- **User info and preferences:** our own tables in Postgres, keyed by the auth
  user id, locked down with Row Level Security (RLS) so each row is readable
  and writable only by the people the policy allows.
- **Badges:** awarded only by database functions / triggers running with
  server privileges. Clients can read badges, never insert them.
- **Live location:** opt-in, friends-only, time-boxed sessions. Only the latest
  position is kept; it is deleted when sharing stops or expires.
- **Device-only settings** (sound, music volume, reduced motion) stay in
  on-device storage (`localStorage` on web, `AsyncStorage` in the mobile app).
  They don't need to follow the user across devices.

## Options considered

### Option A: Supabase (chosen)

| Dimension | Assessment |
|-----------|------------|
| Complexity | Low. Auth, DB, realtime and access rules in one place; client talks to it directly. |
| Cost | Free: 50,000 monthly active users, 500 MB database, 1 GB file storage. Pro from $25/month. Free projects pause after 1 week of inactivity. |
| Scalability | Plenty for a resort-sized friend app. It's Postgres, so we can leave with a `pg_dump`. |
| Team familiarity | SQL + JS. Nothing exotic. |

**Pros:** relational data (friends, badges) fits SQL; RLS gives per-row
security without writing an API; Realtime pushes friend positions; open source
and self-hostable, so no hard lock-in.
**Cons:** RLS policies are security-critical code we must test; free project
pauses after a quiet week (fine in dev, upgrade before launch).

### Option B: Firebase (Auth + Cloud Firestore)

| Dimension | Assessment |
|-----------|------------|
| Complexity | Low to start; friend graphs and "who can see whom" get awkward in a document store. |
| Cost | Spark (free): 50K auth MAUs, 1 GiB Firestore, 50K reads / 20K writes per day. Cloud Storage and phone auth need the pay-as-you-go Blaze plan. |
| Scalability | Very high. |
| Team familiarity | Security rules are their own language. |

**Pros:** mature mobile SDKs, offline cache built in, never pauses.
**Cons:** per-read billing punishes a live friends map that re-reads often;
relational queries (friends-of, badge leaderboards) need denormalising; harder
to leave.

### Option C: Our own server (Node + Postgres + auth library or Clerk/Auth0)

| Dimension | Assessment |
|-----------|------------|
| Complexity | High. We write and run the API, sessions, email sending, websockets. |
| Cost | A small server + DB is cheap, but our time isn't. |
| Scalability | Whatever we build. |
| Team familiarity | Full control, full responsibility. |

**Pros:** no vendor limits, any design we want.
**Cons:** weeks of plumbing before the first badge; every auth bug is ours.

## Trade-off analysis

The app's hard parts are relationships (friends, visibility, badges) and
privacy, not raw scale. Postgres + RLS expresses "only my accepted friends can
see my live spot" as one policy checked by the database on every read, which is
both less code and harder to get wrong than filtering in an API or in Firestore
rules over denormalised data. Firebase wins on offline-first mobile, but we are
web-first and the per-read pricing fits a live map badly. A custom server buys
control we don't need yet. Supabase is Postgres underneath, so Option C stays
open later without a data migration.

## Data model

All tables live in the `public` schema with RLS **enabled**. `auth.users` is
managed by Supabase; we never write to it.

```sql
-- One row per user, created by a trigger on auth.users insert.
create table profiles (
  id            uuid primary key references auth.users on delete cascade,
  username      text unique not null check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name  text not null,
  rider_type    text not null default 'snowboard' check (rider_type in ('ski','snowboard')),
  home_mountain text,
  avatar        jsonb not null default '{}',  -- layer choices + palette colors, see avatar/avatar.js
  created_at    timestamptz not null default now()
);

-- Account-level preferences that follow the user across devices.
create table preferences (
  user_id        uuid primary key references profiles on delete cascade,
  units          text not null default 'imperial' check (units in ('imperial','metric')),
  profile_public boolean not null default false,  -- can non-friends see profile + badges
  share_default_minutes int not null default 120 check (share_default_minutes between 15 and 480),
  updated_at     timestamptz not null default now()
);

create table friendships (
  requester_id uuid references profiles on delete cascade,
  addressee_id uuid references profiles on delete cascade,
  status       text not null default 'pending' check (status in ('pending','accepted','blocked')),
  created_at   timestamptz not null default now(),
  primary key (requester_id, addressee_id),
  check (requester_id <> addressee_id)
);

-- Badge catalog: written by us (migrations), read by everyone.
create table badges (
  id          text primary key,         -- e.g. 'first-chair', 'powder-day'
  name        text not null,
  description text not null,
  sprite      text not null             -- sprite sheet key
);

-- Earned badges. No client insert policy: only server-side functions award.
create table user_badges (
  user_id   uuid references profiles on delete cascade,
  badge_id  text references badges,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

-- Check-ins: the history friends see and badges are computed from.
create table check_ins (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references profiles on delete cascade,
  mountain   text not null,
  geofence_id text not null,  -- the spot checked into; see geofences in ADR-0003
  created_at timestamptz not null default now()
);

-- Live location: at most ONE row per user, only while sharing.
create table live_locations (
  user_id    uuid primary key references profiles on delete cascade,
  lat        double precision not null,
  lng        double precision not null,
  expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);
```

### Who can read and write what (RLS)

| Table | Read | Write |
|-------|------|-------|
| `profiles` | Self, accepted friends, anyone if `preferences.profile_public` | Self (not `id`) |
| `preferences` | Self | Self |
| `friendships` | Either side | Requester inserts `pending`; addressee answers a `pending` request with `accepted`/`blocked`; either side deletes, but only the blocker can lift a block. `ignored` looks pending to the requester. One row per pair, plus one block each way |
| `badges` | Everyone logged in | Nobody (migrations only) |
| `user_badges` | Same as owner's profile | Nobody from the client; awarded by `security definer` functions |
| `check_ins` | Self; accepted friends for 30 days | Nobody from the client; written by the check-in function after it verifies the location (ADR-0003), which then checks badge rules |
| `live_locations` | Accepted friends, only where `expires_at > now()` | Self upserts/deletes; a trigger rounds points off the mountain and caps `expires_at` at 30 minutes, which each upload renews |

A helper `is_friend(a uuid, b uuid)` (SQL function, `stable`) backs the
friend checks so every policy uses the same definition.

### Login flow

1. User taps **Sign in with Google / Apple** or enters an email and gets a
   one-time code.
2. Supabase Auth creates `auth.users` row; our trigger creates `profiles` and
   `preferences` rows with defaults.
3. First login goes to onboarding: pick username, ski or snowboard, build the
   avatar. Saving writes `profiles`.
4. `supabase-js` stores the session and refreshes it silently. Logout clears
   it. "Delete my account" calls a server function that deletes the
   `auth.users` row; `on delete cascade` removes everything else.

### Live location rules

- Off by default. Turning it on starts a session with `expires_at = now() +
  share_default_minutes`; the app asks again to extend.
- Only the latest point is stored (upsert). No location history table.
- When sharing stops or expires the row is deleted (a scheduled job deletes
  expired rows every few minutes as a backstop).
- Friends subscribe through Supabase Realtime; RLS applies to what they receive.

## Consequences

**Easier**
- No server to run. The front end talks to Supabase with the public anon key;
  RLS is the security boundary.
- Account deletion and data export are a cascade and a `select`.
- Moving off Supabase later is a Postgres dump, not a rewrite.

**Harder**
- RLS policies are the security. A missing policy means "denied", but a wrong
  one leaks data. Each policy needs a test that logs in as a stranger, a
  friend, and the owner.
- The service-role key must never reach the client or the repo.
- Apple sign-in needs an Apple developer account ($99/year) and its setup.

**To revisit**
- **Under-13 users.** US COPPA rules apply to kids under 13. Launch as 13+
  (age gate at signup); revisit with legal advice before allowing kids.
- **Native apps.** If we go native, Supabase has Swift/Kotlin SDKs; the model
  doesn't change.
- **Free-tier pausing.** Move to Pro before real users arrive.
- **Privacy policy** describing location sharing must exist before launch.

## Action items

1. [ ] Create the Supabase project; enable email OTP, Google and Apple providers.
2. [x] Add `supabase/migrations/` with the schema and RLS policies above.
3. [x] Add RLS tests (owner / friend / stranger) that run in CI.
4. [x] Build login + onboarding screens; save avatar choices to `profiles.avatar`.
5. [x] Write badge-award functions and the first badges (e.g. first check-in).
6. [x] Live-location sharing with expiry and the cleanup job.
7. [x] Age gate, privacy policy, account deletion before public launch.
