# ADR-0002: Languages and tech stack (native mobile app)

**Status:** Accepted
**Date:** 2026-12-19
**Deciders:** shawnsey

## Context

Jerry Après is a **native mobile app** for iPhone and Android, not a website.
ADR-0001 picks Supabase for login, data and live updates. The avatar code
(`avatar/avatar.js`) is plain JavaScript pixel maps drawn on a canvas.

What the app needs from the phone:

- **Background location.** Friends can see where you are while you choose to
  share, even with your phone in your pocket and the screen off.
- **Geofences.** The phone tells the app when you enter or leave a place (a
  resort, a lift, a lodge), even when the app is closed. This drives check-ins
  and badges.
- **Push notifications.** "You earned a badge!", "Sam started sharing".
- **Screens:** avatar, badges, friends, map, settings, plus a "new badge!"
  pop-up over any screen.
- **Everything looks 16-bit, with more detail** than the old consoles.

Other forces:

- **One developer.** As few languages and tools as possible.
- **Test without the $99/yr Apple account** for as long as possible.

## Decision

**One language for the app: TypeScript.** SQL for the database.

Build with **React Native using [Expo](https://expo.dev)**.

| Layer | Choice | Language |
|---|---|---|
| App framework | React Native + Expo (development builds, not Expo Go) | TypeScript |
| Screens and navigation | Expo Router: one file per screen | TypeScript |
| Pixel art (avatar, badges, map) | `@shopify/react-native-skia` canvas, nearest-neighbour scaling | TypeScript |
| Background location | `expo-location` + `expo-task-manager` | TypeScript |
| Geofences | `expo-location` geofencing | TypeScript |
| Push notifications | `expo-notifications` | TypeScript |
| Backend data, rules, badge awards | Supabase Postgres: tables, Row Level Security, triggers, functions | SQL |
| Talking to the backend | `@supabase/supabase-js` | TypeScript |
| Rare server code (sending pushes) | Supabase Edge Functions | TypeScript |
| Local backend | Supabase CLI (`supabase start`, needs Docker) | |
| Tests | Jest (logic), Maestro (a few on-phone flows), later | TypeScript / YAML |
| Store builds (later) | EAS Build and Submit, or Xcode / Android Studio | |

Why each:

- **React Native + Expo** gives real iPhone and Android apps from one
  TypeScript codebase. Expo's own packages cover background location,
  geofences and push, so we don't write Swift or Kotlin. Supabase has a guide
  and SDK for it.
- **Expo Router** gives each screen its own file (`app/avatar.tsx`,
  `app/badges.tsx`, `app/friends.tsx`...). A shared root layout holds the tab
  bar and the "new badge!" pop-up, so it shows on every screen.
- **Skia** draws the pixel art. Drawing with nearest-neighbour sampling keeps
  every pixel crisp when scaled up to the phone's screen. The existing avatar
  pixel maps move over almost as they are.
- **SQL in the database** is where ADR-0001 keeps the rules that matter (who
  sees whom, badges only awarded by the server), so there's no API server to
  write or run.

## The whole app looks 16-bit

This doesn't change the language; it's art and styling:

- **Pixel UI pieces.** Buttons, panels and dialogs use small pixel-art frames
  (9-slice images) so corners stay crisp at any size.
- **Pixel font** bundled with the app (`expo-font`), sized in whole multiples.
- **Integer scaling.** Art is drawn on a small pixel grid and scaled by whole
  numbers (2x, 3x, 4x) so no pixel is blurry or uneven.
- **"More detail" means bigger sprites and more colours,** not a different
  engine: 32x40 or larger characters, extra shading, dithering, more animation
  frames.
- **Real text stays real text.** Text boxes are normal phone inputs, styled to
  look pixelated, so the keyboard, sign-in code autofill and accessibility work.

## Location, geofences and badges

- **Live sharing** starts a background location task only while the user is
  sharing, and stops it when sharing ends or expires (ADR-0001 rules: friends
  only, latest point only, deleted on expiry).
- **Geofences** cover the user's current resort and its key spots. The phone
  OS limits how many an app can watch at once (about 20 on iPhone), so we
  swap in the nearest ones as the user moves.
- **Badges stay server-awarded.** A geofence event only *reports* a check-in;
  the database checks the point is really inside the place and the timing
  makes sense, then awards the badge. A spoofed GPS can still fool this, which
  is acceptable for a fun app.
- **Permissions** ask for "While using" first, and "Always" only when someone
  turns on sharing or auto check-ins, with a plain reason. Apple and Google
  review apps that use background location, so the reason has to be clear in
  the app and the store listing.

## Testing without the Apple account

- **Android phone:** free. Build and install directly.
- **iPhone, with a Mac:** free. `npx expo run:ios --device` builds a
  development build with a free Apple ID. Expo's docs say building locally is
  the only way to put one on an iPhone without the paid account. Free builds
  expire after about a week and need re-installing.
- **iPhone, without a Mac:** needs the $99/yr account (cloud builds with EAS).
- **Expo Go** (the quick-preview app) is fine for screens and pixel art, but it
  can't run background location or geofences on iPhone, so we use development
  builds for those.
- **Supabase** runs on the laptop with `supabase start`; the phone reaches it
  over Wi-Fi.

## Options considered

### App framework

| Option | For | Against |
|---|---|---|
| **React Native + Expo** (chosen) | One TypeScript codebase for both phones; background location, geofences and push built in; huge ecosystem; same language as Edge Functions | Background location needs development builds; React is a bit more code than Svelte |
| Flutter (Dart) | One codebase; smooth graphics; Flame engine for pixel games | A second language (Dart) next to TypeScript Edge Functions; the most capable background location plugin is paid |
| Swift (iPhone) + Kotlin (Android) | Best access to the phone; best battery control | Two whole apps to build and keep in step |
| Capacitor (wrap a Svelte web app) | Reuses web skills | Background location and geofences rely on community or paid plugins; feels less native |

### Pixel art

| Option | For | Against |
|---|---|---|
| **React Native Skia** (chosen) | Fast canvas drawing; crisp pixel scaling; works with normal screens | One more native library |
| A game engine (Flame, Phaser in a web view) | Sprites, tweens built in | It's an app with game-like art, not a game; fights with normal screens |
| Plain images | Nothing to add | Hard to recolour avatar outfits and animate layers |

## Consequences

**Easier**

- One language for the app and server code.
- Real background location, geofences and push on both phones.
- No API server to run.

**Harder / watch out**

- **Sign in with Apple becomes required at launch.** Apple asks apps that
  offer Google sign-in to also offer Sign in with Apple, so the $99/yr account
  is needed before the App Store, not optional. Not needed for testing.
- Background location drains battery. Only run it while sharing, and use
  geofences (which are cheap) for check-ins.
- iPhone testing without a Mac needs the paid account.
- Device-only settings move from `localStorage` (ADR-0001) to on-device
  storage (`AsyncStorage`); the login session goes in the phone's secure
  storage.

**Repo layout (once scaffolding starts)**

```
app/            Expo Router screens: avatar, badges, friends, map, settings
src/pixel/      Skia drawing: avatar (from avatar/avatar.js), badges, map
src/lib/        Supabase client, location and geofence tasks
supabase/       migrations (SQL), seed data, edge functions
```

## Action items

1. [x] Confirm this stack.
2. [x] Scaffold with `npx create-expo-app` (TypeScript, Expo Router).
3. [x] Move the avatar pixel maps into `src/pixel/` and draw them with Skia;
       keep the row-width test.
4. [x] `supabase init`, first migration with the ADR-0001 tables.
5. [ ] First development build on a phone (Android, or iPhone via a Mac).
6. [x] Spike: one geofence + check-in badge end to end.
