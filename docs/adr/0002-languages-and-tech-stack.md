# ADR-0002: Languages and tech stack

**Status:** Proposed
**Date:** 2026-12-18
**Deciders:** shawnsey

## Context

ADR-0001 (PR #2) picks Supabase for login, data and live updates, and a web app
/ installable PWA first. The avatar code (PR #1) is plain JavaScript drawing on
a `<canvas>`, with no build step. Now we pick the languages and tools for the
rest of the app.

Forces at play:

- **One developer.** As few languages and tools as possible. Every tool is one
  more thing to learn and upgrade.
- **Mostly screens, some pixels.** Login, profile, friends, badges and settings
  are ordinary app screens. The avatar, badges and mountain map are pixel art
  on a canvas. The app is not a real-time game, so it doesn't need a game engine.
- **Phones on a chairlift.** Small download, fast start on bad signal, works
  from the home screen, big tap targets for gloves.
- **Test locally, no Apple account.** Everything must run on a laptop and on an
  iPhone over Wi-Fi without paid accounts.
- **Native later, maybe.** If we ship to the App Store one day, we should not
  have to rewrite the app.

## Decision

**One language for the app: TypeScript.** SQL for the database.

| Layer | Choice | Language |
|---|---|---|
| App screens | [Svelte](https://svelte.dev) 5 with SvelteKit, built as a static single-page app (`adapter-static`) | TypeScript |
| Build and dev server | [Vite](https://vite.dev) | config in TypeScript |
| Pixel art (avatar, badges, map) | Plain `<canvas>` 2D, code from PR #1 | TypeScript |
| Installable app / offline shell | `vite-plugin-pwa` (web manifest + service worker) | |
| Backend data, rules, badge awards | Supabase Postgres: tables, Row Level Security, triggers, functions | SQL (PL/pgSQL) |
| Talking to the backend | `@supabase/supabase-js` | TypeScript |
| Rare server code (push notifications, calling other APIs) | Supabase Edge Functions, only when needed | TypeScript (Deno) |
| Local backend | Supabase CLI (`supabase start`, runs in Docker) | |
| Tests | Vitest (logic), Playwright (a few end-to-end flows) | TypeScript |
| Hosting | Any free static host (Cloudflare Pages, Netlify, Vercel) | |
| Native app later | [Capacitor](https://capacitorjs.com) wraps the same web build | |

Why each:

- **TypeScript** is JavaScript with types. It's what Supabase, Vite, Svelte and
  Capacitor all document first, and `supabase gen types` turns our database
  tables into TypeScript types, so a renamed column becomes a compile error
  instead of a bug on the mountain. The PR #1 avatar code moves over by renaming
  the file and adding a few types.
- **Svelte** compiles away, so the download stays small, and its components are
  close to plain HTML/CSS, which suits a hand-styled 16-bit look. It handles the
  boring parts (forms, lists, screen changes) that would be tedious in plain JS.
- **SvelteKit for the screens.** Each screen is a folder: `src/routes/avatar`,
  `src/routes/badges`, `src/routes/friends`, and so on, with the back button and
  shareable links working for free. A shared layout holds the bottom tab bar and
  the "new badge!" pop-up, so it shows on every screen. Built with
  `adapter-static`, it is still just static files, no server.
- **New-badge pop-up.** The layout listens to Supabase Realtime for new rows in
  `user_badges` and plays the pop-up wherever the user is. When the app is
  closed, a web push notification does the job (home-screen app on iOS).
- **Canvas, not a game engine.** The pixel art is drawn from small layered pixel
  maps (see PR #1). Canvas plus `image-rendering: pixelated` gives crisp 16-bit
  pixels at any screen size for zero extra code.
- **SQL in the database** is where ADR-0001 already puts the important rules
  (who sees whom, badges only awarded by the server). Keeping them there means
  there is no API server to write or run.

## The whole app looks 16-bit

The goal is that every screen looks 16-bit, with more detail than the classic
consoles allowed. That doesn't change the languages. It's done with art and
CSS on top of the same stack:

- **Pixel UI chrome in CSS.** Buttons, panels and dialogs are drawn as small
  pixel-art PNG frames stretched with CSS `border-image` (9-slice), so they keep
  crisp corners at any size. `image-rendering: pixelated` everywhere.
- **Pixel font.** A free bitmap-style web font (e.g. from Google Fonts or a
  CC0 pixel font) for all text, sized in whole multiples so it stays sharp.
- **Integer scaling.** Art is drawn on a small pixel grid and scaled by whole
  numbers (2x, 3x, 4x) to fit the phone, so no pixel is ever blurry or uneven.
- **"More detail" = bigger sprites and a bigger palette,** not a different
  engine. Classic 16-bit used ~16x32 characters and 16 colours per sprite; we
  can use 32x40 (PR #1) or larger, more colours per sprite, extra shading ramps,
  dithering and a few animation frames. All of that is just bigger pixel maps
  or PNG sprite sheets drawn on the same canvas.
- **Real text stays real text.** Forms, names and chat are HTML styled to look
  pixelated, not painted on a canvas, so the phone keyboard, autofill (for sign-in
  codes), copy/paste and screen readers keep working.

Considered and rejected: drawing the entire app inside one canvas like a game.
It looks the most "console", but text input, scrolling, accessibility and
sign-in autofill would all have to be rebuilt by hand.

## Options considered

### App language

| Option | For | Against |
|---|---|---|
| **TypeScript** (chosen) | One language front to back; types generated from the database; best docs for every tool here | A build step (Vite makes it near-instant) |
| Plain JavaScript | No build step; what PR #1 uses | No help catching mistakes as the app grows; no generated database types |
| Dart (Flutter) | One codebase for iOS, Android, web | Web builds are large and slow to start on bad signal; second language for Edge Functions; native needs the Apple account sooner |
| Swift + Kotlin (native) | Best feel on each phone | Two apps to build; needs the Apple account from day one; can't share a link to try it |

### Screens framework

| Option | For | Against |
|---|---|---|
| **Svelte** (chosen) | Smallest download; least code; close to HTML | Smaller ecosystem than React |
| React | Biggest ecosystem; most examples | Larger download; more boilerplate |
| No framework | Nothing to learn | Hand-writing screen updates and routing; gets messy past a few screens |

### Pixel art

| Option | For | Against |
|---|---|---|
| **Canvas 2D** (chosen) | Already works in PR #1; no dependency | We write our own simple animation loop (already done for the avatar) |
| Phaser (game engine) | Sprites, tweens, physics built in | ~1 MB of engine for an app that isn't a game; fights with normal app screens |
| Pixi.js | Fast sprite rendering | Not needed at our sprite counts |

### Native apps later

| Option | For | Against |
|---|---|---|
| **Capacitor** (chosen, later) | Wraps the same web build; adds native GPS, push and the App Store | Needs the $99/yr Apple account when we get there |
| React Native / Flutter | Truly native UI | A rewrite |

## Consequences

**Easier**

- One language to learn. Claude, the docs and the tools all speak it.
- No server to run. The app is static files; the backend is Supabase.
- Local testing is free: `npm run dev` for the app, `supabase start` for the
  backend, open the laptop's address on the iPhone over Wi-Fi.
- App Store later without a rewrite.

**Harder / watch out**

- Live location in the browser needs **https** and the tab open. Testing on a
  phone needs a tunnel or the free hosted Supabase plan plus a free static host.
  Background location (screen off, app closed) only works once wrapped in
  Capacitor.
- iOS web push only works for an app added to the home screen. Fine for a beta;
  Capacitor fixes it later.
- `supabase start` needs Docker on the laptop.

**Repo layout (once scaffolding starts)**

```
src/routes/     one folder per screen: avatar, badges, friends, map, settings
src/lib/        shared components (pixel buttons, badge pop-up) and Supabase client
src/lib/pixel/  canvas code: avatar, badges, map (PR #1 moves here)
supabase/       migrations (SQL), seed data, edge functions
tests/          Playwright flows
```

## Action items

1. [ ] Confirm this stack (and ADR-0001).
2. [ ] Scaffold: `npx sv create` (SvelteKit + TypeScript), `adapter-static`, add
       `vite-plugin-pwa`, `@supabase/supabase-js`, Vitest.
3. [ ] Move the avatar from PR #1 into `src/lib/pixel/` as TypeScript and keep its
       test.
4. [ ] `supabase init`, first migration with the ADR-0001 tables, generate types.
