# jerry-apres

16-bit app for skiers and snowboarders: check in at lodges, bases and summits,
collect badges, and see friends on pixel-art trail maps. React Native + Expo,
with Supabase as the whole backend.

## Run it locally

Needs Node 22+, Docker, and for Android a JDK 17 plus the Android SDK.

```bash
npm install
npx supabase start          # local database, auth, realtime, functions
cp .env.example .env.local  # paste ANON_KEY from: npx supabase status -o env
npm run android             # development build on an emulator or phone
```

- Android builds need `JAVA_HOME` (a JDK 17) and `ANDROID_HOME` set. On Windows
  the native build folders go to `~/.cxx-ja` to stay under the 260-character
  path limit (`plugins/withShortWindowsPaths.js`).
- iOS has not been built yet: it needs a Mac, or the paid Apple account.
- Sign-in emails land in the local mail viewer at <http://127.0.0.1:54324>.
- `.env.example` points at `10.0.2.2`, which is the host as the Android emulator
  sees it. On a real phone use your computer's Wi-Fi address.
- `node tools/seed-local.mjs <your email>` adds a few test friends.
- Fake a position on the emulator: `adb emu geo fix -75.51364 40.82202`
  (longitude first) is the Valley Lodge at Blue Mountain.
- To test automatic check-ins with the app in the background, open Google Maps
  on the emulator, allow it precise location and resend the fix for a minute or
  two. Otherwise the phone's location never updates and no geofence fires.

On Windows, set the Android variables for the current PowerShell window (use
your own JDK folder):

```powershell
$env:JAVA_HOME = "C:\path\to\jdk-17"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:ANDROID_HOME\emulator;$env:Path"
```

To use the app without editing it, install a release build you already have
(made with `npx expo run:android --variant release`) on a running emulator. It
talks to whichever backend `.env.local` named when it was built.

```powershell
adb install -r android\app\build\outputs\apk\release\app-release.apk
```

## Playable demo

`npm run demo` builds the app for a browser into `dist/`: the real screens with
sample friends, a made-up backend and a bar to pick where you are. Nothing
leaves the page. `npx expo start --web` runs the same thing live. The web build
is only this demo; `metro.config.js` swaps in the stand-ins from `demo/`.

## Check it

```bash
npm run typecheck
npm test            # app logic, pixel art
npm run test:rls    # every access policy as owner, friend and stranger
```

## Put it on the hosted project

1. **Database.** The Supabase GitHub integration applies `supabase/migrations/`
   when this is merged to `main`. To do it by hand:
   `npx supabase link --project-ref <ref>` then `npx supabase db push`.
2. **Map pictures.** `supabase/maps/` goes in the public `maps` storage bucket.
   If a map says its picture didn't load after a merge, upload them by hand:
   `npx supabase link --project-ref <ref>` then `npx supabase seed buckets --remote`.
   Do this before installing an app build that needs them.
3. **Email codes and redirect URLs.** `npx supabase config push` sends the
   `auth` block of `supabase/config.toml`. Without it, emails carry only a link.
   Check afterwards in Dashboard > Authentication that
   phone, anonymous and passkey sign-in, MFA and manual linking are off.
4. **Push function.** `npx supabase functions deploy notify-sharing`.
5. **App keys.** Put the project URL and anon key (Dashboard > Project Settings >
   API) in `.env.local`. Never the service role key.

## Set up by hand before launch

| What | Why | Without it |
| --- | --- | --- |
| Google provider in Supabase (Google Cloud OAuth client) | "Sign in with Google" | The button stays hidden |
| Apple provider (needs the $99/yr account) | Required by the App Store if Google is offered | The button stays hidden |
| `npx eas init`, plus FCM credentials for Android | "A friend started sharing" pushes | Badge notifications still work; friend pushes don't |
| Your own SMTP server, with a raised email rate limit, plus captcha (Dashboard > Authentication; the sign-in screen then has to send its token) | The built-in mail limit is shared by everyone, so one script asking for codes can lock all riders out | Fine for testing only |
| Supabase Pro | Free projects pause after a quiet week | |
| Walk the geofences on all eight mountains | They are drawn from map data, not yet checked on site | Some check-ins may miss |
| Check Higgsfield's terms for commercial use | The trail maps are generated art | |
| Legal review of the privacy text (`app/privacy.tsx`), whether to keep a record of the 13+ answer, and store location declarations | Background location is reviewed by Apple and Google | |

## Tools

| Script | Does |
| --- | --- |
| `tools/import-openskimap.mjs` | Rebuilds run and lift data for Blue and Loon |
| `tools/import-overture.py` | The same for the other six, from Overture Maps |
| `tools/make-mountains.mjs` | Writes the migrations for the mountains in `tools/mountains.mjs`: spots, badges, runs and lifts |
| `tools/maps/draw-trailmap.mjs` | Draws a trail map from the run and lift data, ready for `snap.mjs` |
| `tools/maps/draw-basemap.mjs` | Draws the reference image for each trail map |
| `tools/maps/snap.mjs` | Snaps the generated art to the palette, writes the map pictures and the migration with their control points |
| `tools/make-badges.mjs` | Draws the badges and writes the migration that stores them |
| `tools/make-seasons.mjs` | Draws the five seasons of dated badges in `tools/seasons.mjs` and writes their migration |
| `tools/make-gear.mjs`, `tools/gear-sheet.mjs` | Draws a gear pack and writes its migration, then a picture of every piece worn |
| `tools/maps/control-points.html` | Re-pick landmark points on a map by clicking |
| `tools/make-logo.mjs`, `tools/make-icons.mjs` | The logo pixels in `brand/logo.js`, then the app icons drawn from them |
| `tools/make-sounds.mjs` | The two chiptunes |

Run and lift data © OpenStreetMap contributors (ODbL).

## Docs

- [Security review](docs/security-review.md): what was attacked, fixed and accepted.
- [ADR-0001: Login, user info and preferences](docs/adr/0001-login-and-user-data.md):
  Supabase for auth and data, passwordless login, the data model, who can see
  what, and how live location sharing stays private.
- [ADR-0002: Languages and tech stack](docs/adr/0002-languages-and-tech-stack.md):
  native mobile app in TypeScript with React Native + Expo, Skia pixel art,
  background location and geofences.
- [ADR-0003: Location, geofence badges and trail maps](docs/adr/0003-location-geofences-and-trail-maps.md):
  server-checked check-ins and badges, friend tracking, pixel-art trail maps.

Architecture decisions live in [`docs/adr/`](docs/adr/), numbered in order.
