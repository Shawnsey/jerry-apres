# ADR-0004: Letting users request a mountain

**Status:** Proposed
**Date:** 2026-12-23
**Deciders:** shawnsey

## The question

A rider asks for a mountain that isn't in the app. We want a workflow that
collects the data, draws the trail map and makes the badges, using Claude and
possibly Higgsfield. No custom server: only Supabase, this repo and the
accounts we already have.

This is research. Nothing here is built.

## Short answer

Both ways need the same groundwork first: **the app must read mountains from
Supabase instead of from its own code**. After that:

| | Way 1: Claude opens a pull request | Way 2: Supabase runs the steps |
|---|---|---|
| Who does the work | A Claude Code scheduled task, started by Supabase | Supabase Edge Functions calling the Claude and Higgsfield APIs |
| How you approve | Merge the pull request | Set a request to `approved` in the Supabase dashboard |
| Reuses today's scripts | As they are, with small edits | Parts are moved into Edge Functions |
| New accounts | None | Claude API and Higgsfield API, both prepaid |
| Cost per mountain | Claude plan usage plus about 1 to 3 Higgsfield credits | About $2 (estimate below) |
| Main risk | The trigger is a research preview, tied to your own Claude account | Higgsfield's API may not offer the image model that drew our maps |
| Good for | A few mountains a week | Many requests, no developer in the loop |

**Recommendation:** do the groundwork, then Way 1. Move to Way 2 only if
accepted requests outgrow what you can review as pull requests. The database
tables, the catalog and the app changes carry over.

## What a mountain is made of

Found by following Blue and Loon through the code.

| Piece | Where it lives now | Where a new one can come from |
|---|---|---|
| Name, place, center, time zone | `mountains` table | OpenSkiMap; time zone looked up from the center |
| Runs, lifts, boundary | `ski_features` table, `tools/data/resorts.json` | OpenSkiMap, through `tools/import-openskimap.mjs` |
| Trail map picture | `assets/maps/*.png`, in the app | `draw-basemap.mjs`, then Higgsfield, then `snap.mjs` |
| Control points (GPS to pixels) | `src/pixel/maps.json`, in the app | Computed: `draw-basemap.mjs` already projects them |
| Base, summit and lodge areas | `geofences` table | Lift ends and elevation; lodge buildings from OpenStreetMap |
| Three badges: name and text | `badges` table | Claude writes them |
| Three badges: art | `src/pixel/badges.json`, in the app | Claude designs them, our renderer draws them |
| Entry in the pickers | `MOUNTAINS` in `src/lib/profile.ts`, in the app | Read from the `mountains` table |

### Badge art doesn't need file storage

A badge is text: 64 rows of 64 characters, about 4.3 KB. It fits in a column on
`badges`. `check_in` returns the whole badge row, so the badge pop-up would
receive new art with no change to that function. Only the trail map (200 to 260 KB) is a real
image, and that belongs in Supabase Storage.

### What Claude should and shouldn't decide

- **Claude decides:** the badge theme (local bird, landmark, lodge), names and
  descriptions, badge drawings, and whether the finished map looks right.
- **Code decides:** every coordinate. Geofences award badges, so positions come
  from map data, never from a model's memory.
- **A person decides:** whether it goes live. Lodge areas especially need a look.

## Groundwork both ways need

```mermaid
flowchart LR
  subgraph now["Today: fixed in the app build"]
    A1["Mountain list"]
    A2["Trail map PNG and control points"]
    A3["Badge art"]
  end
  subgraph later["After: read from Supabase"]
    B1["mountains table"]
    B2["Storage bucket: maps<br/>+ mountains.map"]
    B3["badges.art column"]
  end
  A1 --> B1
  A2 --> B2
  A3 --> B3
  B1 & B2 & B3 --> P["Phone downloads once,<br/>keeps a copy for no signal"]
```

1. **Pick from a catalog.** Load the names and centers of real ski areas from
   OpenSkiMap into a `ski_areas` table. Riders choose from it, so there are no
   typos or duplicates, and no user-written text ever reaches Claude.
2. **Take requests.** One database function, `request_mountain(area_id)`, adds a
   request or, if one exists, a vote. It limits how many each rider can open.
   Votes show you what to build first.
3. **Show mountains from data.** Add `mountains.map` (file path, size, control
   points) and `badges.art`. Blue, Loon and the general badges can stay bundled
   as the fallback.
4. **Keep a copy on the phone.** Maps work with no signal today. A downloaded map
   must be saved on the device or that is lost.

```mermaid
erDiagram
  ski_areas ||--o| mountain_requests : "is requested as"
  mountain_requests ||--|{ mountain_votes : "collects"
  profiles ||--o{ mountain_votes : "casts"
  mountain_requests |o--o| mountains : "becomes"
  mountains ||--|{ geofences : "has"
  geofences }o--o| badges : "awards"

  ski_areas {
    text id PK "OpenSkiMap id"
    text name
    text place
    float lat
    float lng
  }
  mountain_requests {
    bigint id PK
    text area_id FK "unique"
    text status
    jsonb draft "Way 2 only"
    text error
  }
  mountain_votes {
    bigint request_id PK
    uuid user_id PK "deleted with the account"
  }
  mountains {
    text id PK
    jsonb map "new: path, size, control points"
    int radius_m "new"
  }
  badges {
    text id PK
    jsonb art "new: 64 rows"
  }
```

A rider can read only their own votes; everyone signed in can read requests and
counts. Each new policy needs the usual owner, friend and stranger tests.

### Things in the code that assume two mountains

These break or go wrong with a third mountain, whichever way we pick:

- **East Coast Tour** says "Rode both Blue and Loon", but `check_in` awards it for
  any two mountains. It must name the two, or change its text.
- **"At the resort"** means within 3 km of the center (`RESORT_RADIUS_M`). Bigger
  resorts need their own radius, which the boundary data gives.
- **Map direction:** `draw-basemap.mjs` turns every map 180 degrees because Blue
  and Loon face north. It must turn by the direction from summit to base.
- **The region map** covers only 39.4 to 45.4 N and 77 to 69.5 W. Limit the first
  requests to that area, or draw more regions.
- **`import-openskimap.mjs`** deletes all of `ski_features` and rewrites it. It
  needs to work one mountain at a time.
- **Pickers** show every mountain as a button. That needs a search list later.
- **Badge frames:** each mountain has its own frame shape, and we have three
  shapes. Later mountains have to share a shape and differ by color and
  landmark, or each needs a new shape.

## Way 1: Claude opens a pull request

A Claude Code scheduled task (formerly called a routine) can be
[started by an HTTP call](https://code.claude.com/docs/en/routines). It gets this repo
and your connectors, so it can run our scripts and use the Higgsfield connector
that made the current maps.

```mermaid
sequenceDiagram
  actor R as Rider
  participant S as Supabase
  actor Y as You
  participant C as Claude task
  participant H as Higgsfield connector
  participant G as GitHub

  R->>S: Request a mountain (or vote)
  Y->>S: Accept the request
  S->>C: HTTP call with the ski area id
  C->>C: Import runs and lifts, draw the base map
  C->>H: Redraw the base map as pixel art
  H-->>C: Trail map
  C->>C: Snap to palette, compare with the base map
  C->>C: Look up the mountain, design three badges
  C->>G: Pull request with migration, map, badges, preview
  G->>G: Run the existing tests
  Y->>G: Look at the preview and merge
  G->>S: Migration applied, map uploaded
  S-->>R: Mountain appears in the app
```

**How the pieces connect**

- A database trigger on `accepted` calls the task's address with `pg_net`. The
  task's token sits in Supabase Vault, never in the app or repo.
- The call sends only the ski area id and the request id. This repo is public,
  so nothing about the requester goes into it.
- The saved prompt points to a checklist in the repo that lists the scripts in
  order and what the pull request must contain.
- Merging to `main` already applies migrations. A small GitHub workflow has to
  upload the map file to Storage.

**What to build:** the groundwork, one trigger, the task and its checklist, the
upload workflow, and edits so the map and badge scripts take one mountain.

**Costs**

- Claude: counts against your existing plan's usage.
- Higgsfield: 0.75 credits per 2K image at today's quote. The account has 54
  credits, or 72 images. Expect 1 to 4 tries per map.

**Limits and risks**

- The feature is a research preview and its API is marked experimental.
- It runs as you, on your plan. That is why it starts when you accept a request, not
  straight from a rider's tap.
- A repeated call starts a second run, and each task accepts 30 calls an hour.
  The trigger must fire only on the change to `accepted`. `pg_net` gives up after
  2 seconds by default and its docs mention no retries, so set a longer timeout
  and record failures on the request.
- The task's environment must allow `tiles.openskimap.org` and Higgsfield's
  upload and download hosts. OpenSkiMap is blocked in the environment used for
  this research.

## Way 2: Supabase runs the steps

Everything happens inside the Supabase project. Once a minute the database's
own scheduler wakes one Edge Function, which moves one request one step forward.
Results collect in `draft` and go live only when you approve.

```mermaid
flowchart TD
  R["Rider requests or votes"] --> Q[("mountain_requests")]
  Q --> O{"You accept it?"}
  O -- yes --> W["Edge Function: one step per run<br/>woken by pg_cron"]
  W --> D1["1. Collect: runs, lifts, elevation<br/>from preloaded OpenSkiMap data"]
  D1 --> D2["2. Research: Claude with web search<br/>theme, names, sources"]
  D2 --> D3["3. Base map: draw-basemap code"]
  D3 --> D4["4. Trail map: Higgsfield API<br/>submit, then check back"]
  D4 --> D5["5. Snap to palette,<br/>compare with base map"]
  D5 --> D6["6. Badges: Claude returns shapes,<br/>our renderer draws them"]
  D6 --> D7["7. Claude checks the pictures"]
  D7 -- "redo, 3 tries at most" --> D4
  D7 --> V["Draft in a private bucket"]
  V --> A{"You approve?"}
  A -- yes --> P["publish_mountain():<br/>one transaction"]
  A -- no --> X["Rejected, with a reason"]
  P --> N["Push to everyone who voted"]
```

```mermaid
stateDiagram-v2
  [*] --> requested
  requested --> building: you accept
  requested --> declined: you decline
  building --> building: next step saved in draft
  building --> failed: 3 failed tries
  failed --> building: you retry
  building --> review: all steps done
  review --> building: redo one step
  review --> approved: you approve
  review --> declined: you decline
  approved --> live: publish_mountain
  live --> [*]
  declined --> [*]
```

**How the pieces connect**

- **Short steps.** An Edge Function gets
  [150 seconds on the free plan, 2 seconds of processor time and 256 MB](https://supabase.com/docs/guides/functions/limits).
  Slow work is submitted in one run and collected in a later one: Claude through
  its batch API, Higgsfield by checking the job.
- **Resort data is loaded ahead of time,** once a season, by the import script.
  The world files are too big for an Edge Function. Blue and Loon take 51 and 59
  KB each, so 500 mountains would be under 30 MB. The public OpenStreetMap query
  service [asks apps not to use it as their backend](https://dev.overpass-api.de/overpass-doc/en/preface/commons.html).
- **Claude never sends code to run.** It fills in a fixed form: shapes, points, and
  materials from our list. The function checks it, then draws it with
  `tools/pixel-layer.mjs`, which is plain JavaScript with no imports.
- **Publishing is one database function** callable only by the service role. It
  adds the mountain, features, geofences and badges together or not at all.
- API keys are Edge Function secrets. A monthly cap on accepted requests keeps
  spending bounded.

**What to build:** the groundwork, the worker function and its seven steps, the
form Claude fills in, the publish function, and tests for each. This is clearly
more work than Way 1.

**Costs per mountain (estimate, not measured)**

| Item | Assumption | Cost |
|---|---|---|
| Claude Opus 5.6 | 118K tokens in at $4 per million, 56K out at $20 per million | $1.59 |
| Web search | 8 searches at $10 per 1,000 | $0.08 |
| Higgsfield API | 3 tries at $0.01 to $0.10 each | $0.03 to $0.30 |
| **Total** | | **about $2** |

Work sent through Claude's batch API costs half. Higgsfield's API is
[billed separately from your plan](https://higgsfield.ai/creator-hub/help-center/integrations/what-is-the-higgsfield-api),
with a $5 minimum top-up. Supabase Pro ($25 a month) is already on the launch
list, because free projects pause after a quiet week and the worker would stop.

**Limits and risks**

- **The image model is unconfirmed.** Nano Banana 3 drew our maps from a
  reference picture. Higgsfield's public API pages don't list it. Test this first:
  without a model that follows a reference image, Way 2 needs another provider.
- **Processor time is tight.** Snapping a full-size 2496x1664 picture took about
  0.8 seconds on a cloud machine, against a limit of 2. An Edge Function may be slower,
  so drawing, snapping and badges must be separate steps.
- There is no pull request, so no tests or history for each mountain. The checks below
  must run inside the function.

## Checks before a mountain goes live

The same list for both ways. Any failure sends it back or to you.

- At least 4 control points, not in a line, and spread across the map.
- The run and lift colors in the finished picture line up with the base map. Image
  models sometimes move a trail, and then riders appear in the wrong place.
- Base and summit areas contain a real lift end; a lodge area contains a real
  building. No lodge found means no après badge until someone adds it.
- Badge art is 64x64 and uses only known colors (the test already exists).
- Badge names aren't already taken.
- A person has seen the map and all three badges at game size.

If Higgsfield fails three times, the base map run through `snap.mjs` is an
accurate, plainer map that costs nothing.

## Rights

- **Map data:** OpenStreetMap, under the ODbL. The credit on the map screen
  stays. [Its guidance](https://osmfoundation.org/wiki/Licence/Community_Guidelines/Produced_Work_-_Guideline)
  treats our pictures as produced works, and says the underlying database must be
  published too. Way 1 does that by keeping the data in this public repo; Way 2
  needs a download.
- **Higgsfield images:** its [help page](https://higgsfield.ai/creator-hub/help-center/account-and-privacy/who-owns-my-generations-and-can-i-use-them-commercially)
  says commercial use is allowed and isn't tied to a plan. Read the terms
  themselves before launch.
- **Resorts:** use names as plain facts. Never use a resort's logo, and never give
  its official trail map to an image model as a reference.

## Other options

| Option | Why not |
|---|---|
| Expo over-the-air updates | They can ship new pictures without a store release, but every phone downloads every mountain, and the app doesn't include the library yet |
| Claude Managed Agents | Could replace steps 2, 6 and 7 of Way 2. More moving parts than single calls need |
| GitHub Actions calling the Claude API | Close to Way 1, without the preview feature. Needs a Claude API key and a Higgsfield API key. The fallback if the scheduled task falls short |
| Publishing with no review | A wrong geofence hands out badges in the wrong place |

## The map prompt that worked

Both current maps came from one Higgsfield request each: `nano_banana_3`, 2K, 3:2,
with the base map as the reference image. It wasn't written down in the repo until
now. Change the number of lodges for each mountain.

> Redraw this ski resort map as a detailed 16-bit SNES-style pixel art trail map,
> seen straight from above. Keep the exact same layout: every ski run stays in the
> same position and shape with the same trail colour (green, blue, black, red),
> every dashed magenta lift line stays where it is (draw them as chairlift cables
> with small chairs and towers), and both lodges stay at the same spots (draw them
> as small wooden pixel lodges with yellow roofs). Do not move, rotate, crop, add
> or remove runs, lifts or buildings. Fill the forest with tiny pixel pine trees,
> shade the snow with soft blue dithering. Crisp square pixels, limited palette of
> deep navy, teal, hot magenta, sunny yellow, cream white and pine green. No text,
> no labels, no legend, no border, no compass.

## Suggested order

1. [ ] Decide: Way 1, Way 2, or neither for now.
2. [ ] Fix the two-mountain assumptions and move mountains, maps and badge art to Supabase.
3. [ ] Add a third mountain by hand through the edited scripts. This shows how much
   of the work is really automatic.
4. [ ] Add the catalog, requests and votes.
5. [ ] Connect the chosen way.

## Not checked

- Higgsfield API image models, prices for editing a reference image, and how its
  completion callbacks are signed.
- The size of today's OpenSkiMap files, and whether they include elevation in the form we need.
- The scripts inside an Edge Function. Times above are from Node.
- Whether Supabase's GitHub integration can upload Storage files by itself.

Prices, limits and quotes were read on 2026-12-23.
