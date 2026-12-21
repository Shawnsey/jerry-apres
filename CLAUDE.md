# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Jerry Après: a 16-bit style native mobile app (iPhone and Android, React Native + Expo per ADR-0002) where skiers and snowboarders log in, build a pixel avatar, collect badges and see friends on pixel-art trail maps. Everything is pixel art. The app is in `app/` (Expo Router screens), `src/lib/` (Supabase, location, auth) and `src/pixel/` (Skia drawing); the backend is `supabase/`.

## Commands

- `npm run typecheck`, `npm test` (app logic and pixel art, Jest)
- `npm run test:rls`: every RLS policy as owner, friend and stranger; needs `npx supabase start` (Docker)
- `npm run android`: development build; see README.md for the local setup
- See the logo mark or avatar in a browser: `brand/logo-preview.html`, `avatar/preview.html`
- Expo's APIs change every SDK: check the docs for the installed version before using one

## Colors

`brand/colors.js` is the only place brand colors are defined; use its names rather than hex values. Like `avatar.js` it works as a browser global (`BrandColors`) and a CommonJS module, and pages load it before `avatar.js`. `docs/brand/brandkit.png` is the concept board for the look.

The pixel font is `brand/fonts/Silkscreen-Bold.ttf`, sized in multiples of 8px, for headlines, buttons and scores. Long text uses the system font. `brand/fonts.css` applies this to the web preview pages only.

## Avatar

`avatar/avatar.js` is a plain script that works both as a browser global (`Avatar`) and as a CommonJS module.

- Each layer is a pixel map: one string per row, one `PALETTE` key per character, `.` for transparent. Rows in a layer must be the same width. Badge and icon art in `src/pixel/sprites.ts` uses the same format.
- The rider is 96x123. Its layers are generated from shapes by `node tools/make-avatar.mjs`: change the shapes there and rerun, never hand-edit the rows. Every material has five tones (`KEYS`, highlight to deep shadow) derived from the look's three shades. `LAYERS.marker` is the small hand-drawn head for map markers.
- `ORDER` (snowboard) and `orderFor('ski')` are the draw order, back to front. `IDLE.frames` animates by giving a vertical offset per layer, so changing a layer's pixels or colors needs no animation changes.
- A rider's look is color names only (`SHADES`, `SKINS`), stored in `profiles.avatar`. It can come from another user, so read it through `paletteFor`/`normalizeLook`.
- The test checks row widths, palette keys, canvas bounds (including animation offsets) and that the head nod is exactly 2px.

## Architecture decisions

ADRs live in `docs/adr/`, numbered in order. All three are built; README.md lists what still needs accounts or a visit to the mountain.

- [ADR-0001](docs/adr/0001-login-and-user-data.md) (Accepted): login, user data, friends, badges and location privacy. Read before any work on those.
- [ADR-0002](docs/adr/0002-languages-and-tech-stack.md) (Accepted): TypeScript, React Native + Expo, Skia for pixel art, Supabase.
- [ADR-0003](docs/adr/0003-location-geofences-and-trail-maps.md) (Proposed): background location, server-checked geofence badges, pixel-art trail maps made with Higgsfield, starter mountains Blue Mountain (PA) and Loon (NH).

The constraints that shape code:

- Supabase is the whole backend, with no custom API server. Row Level Security is the security boundary, so each policy needs tests as owner, friend and stranger (`supabase/tests/`). Schema changes are new files in `supabase/migrations/`; merging to `main` applies them to the live project.
- Background tasks are defined at import time and imported by `index.js`, not by a screen.
- Login is passwordless. The service-role key never reaches the client or the repo.
- Badges are awarded only by server-side database functions, never inserted by the client. The app only reports a position (button tap or geofence event); one RPC verifies it with PostGIS and is the only writer of `check_ins`.
- Automatic check-ins are opt-in and need "Always" location permission; the Check in button needs only "While using".
- Live location is opt-in, friends-only and expiring. Only the latest point is stored, with no history. Background tracking runs only while sharing.
- Location starts on `expo-location`; Transistorsoft's plugin is the upgrade path if battery or reliability falls short.
- Maps are pixel art, never real street maps. Avatars are placed through each map's landmark control points (`src/pixel/maps.json`, written by `tools/maps/snap.mjs`).
- Animation: no motion on tabs or frequent actions, honor reduced motion (`useMotionReduced`), and follow the `emil` skills.
- Users are 13+ at launch.
