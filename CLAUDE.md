# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Jerry Après: a 16-bit style web app (installable PWA first) where skiers and snowboarders check in and collect badges. So far the repo holds a check-in screen, the brand assets, the avatar sprite and one architecture decision. There is no backend, package manager, build step or linter.

## Commands

- Run the tests: `node avatar/avatar.test.js` , `node brand/logo.test.js` and `node app/checkin.test.js` (plain `assert` scripts)
- Run the app: open `index.html` (the check-in screen; logic in `app/checkin.js`, saved in `localStorage` until there is a backend)
- See the logo mark: open `brand/logo-preview.html`; the mark is a 32x32 pixel map in `brand/logo.js`, same format as the avatar layers
- See the avatar: open `avatar/preview.html` in a browser

## Colors

`brand/colors.js` is the only place brand colors are defined; use its names rather than hex values. Like `avatar.js` it works as a browser global (`BrandColors`) and a CommonJS module, and pages load it before `avatar.js`. `docs/brand/brandkit.png` is the concept board for the look.

Fonts come from `brand/fonts.css`: `--font-pixel` (Silkscreen Bold, sizes in multiples of 8px) for headlines, buttons and scores, `--font-text` for long text.

## Avatar

`avatar/avatar.js` is a plain script that works both as a browser global (`Avatar`) and as a CommonJS module.

- Each layer is a pixel map: one string per row, one `PALETTE` key per character, `.` for transparent. Rows in a layer must be the same width.
- `ORDER` is the draw order, back to front. `IDLE.frames` animates by giving a vertical offset per layer, so changing a layer's pixels or colors needs no animation changes.
- The test checks row widths, palette keys, canvas bounds (including animation offsets) and that the head nod is exactly 2px.

## Architecture decisions

ADRs live in `docs/adr/`, numbered in order. Read [ADR-0001](docs/adr/0001-login-and-user-data.md) before any work on login, user data, friends, badges or location. Its status is Proposed and none of it is built yet. The constraints that shape code:

- Supabase is the whole backend, with no custom API server. Row Level Security is the security boundary, so each policy needs tests as owner, friend and stranger.
- Login is passwordless. The service-role key never reaches the client or the repo.
- Badges are awarded only by server-side database functions, never inserted by the client.
- Live location is opt-in, friends-only and expiring. Only the latest point is stored, with no history.
- Users are 13+ at launch.
