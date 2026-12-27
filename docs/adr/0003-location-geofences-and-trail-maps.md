# ADR-0003: Location, geofence badges and pixel-art trail maps

**Status:** Proposed
**Date:** 2026-12-19
**Deciders:** shawnsey

## Context

ADR-0001 sets the privacy rules for location (opt-in, friends only, latest
point only, deleted on expiry). ADR-0002 picks React Native + Expo and
`expo-location` for background location and geofences. This ADR settles the
rest: how geofence badges are checked, where resort data comes from, what the
map looks like, and which mountains we launch with.

Forces:

- It is a native phone app, so background location and OS geofences are the
  main plan, not an add-on.
- Phones cap geofences: about 20 regions per app on iPhone, about 100 on
  Android.
- Badges must not be grantable by the client (ADR-0001).
- The whole app is pixel art, maps included. No real street map anywhere.

## Decision

### Location library

- Start with **`expo-location` + `expo-task-manager`** (free): background
  updates and geofence enter/exit events. Needs an Expo development build.
- Upgrade path: **Transistorsoft `react-native-background-geolocation`** if
  battery life or missed geofence events become a problem. It adds motion
  detection that pauses GPS when the phone is still and an offline queue. Free
  on iPhone and in debug; Android release builds need a paid license. Only the
  location module changes, since both feed the same Supabase tables.

### Geofence badges (server decides)

1. Resorts, lodges, summits and other spots are **PostGIS polygons** in a
   `geofences` table, each linked to the badge it unlocks.
2. There are two ways to check in. A **Check in button** needs only "While
   using" permission. **Automatic check-ins** are opt-in, off by default, and
   request "Always" permission, which geofencing needs.
3. With automatic check-ins on, on launch and after the user moves far, the
   app asks Supabase for the **nearest ~15 geofences** and registers them as OS
   circles (under the iPhone cap of 20).
4. On a button tap or a geofence enter event, the app sends lat, lng, accuracy
   and time to a Supabase RPC.
5. The RPC rejects poor fixes (accuracy worse than ~100 m), finds the geofence
   with `ST_Contains(polygon, point)`, and rejects impossible speed from the
   previous check-in's spot and time. It then inserts the `check_ins` row and
   any `user_badges`. It is the only way to create either; clients cannot
   insert them. The submitted position is not stored.
6. A push notification and the in-app pop-up announce the badge.

No tracks are recorded: ADR-0001 keeps only the latest position. Speed,
vertical and lift-ride badges would need location history, so they are out of
scope unless a later ADR changes that rule.

### Friend tracking

- Starts only when the user taps "Share my spot" and picks a duration. "Always"
  permission is requested here if automatic check-ins have not already granted
  it.
- One row per user in `live_locations`, updated at most every 15–30 s and
  after 10–25 m of movement. RLS lets only accepted friends read it; a
  scheduled job deletes it on expiry and the app stops tracking.
- Friends receive updates through Supabase Realtime. Stale points show
  "last seen N min ago".

### Resort data

- Ski areas, runs and lifts come from **[OpenSkiMap](https://openskimap.github.io/openskimap-docs/)**
  (OpenStreetMap data, ODbL). Import into PostGIS, refresh each season, and
  credit OpenStreetMap in the app.
- Extra spots (a bar for après badges) are drawn by hand or pulled from OSM.

### Pixel-art trail maps

1. A script draws each resort's runs (coloured by difficulty), lifts and
   lodges from the OpenSkiMap data as a rough base map.
2. That base map is the reference image for **Higgsfield**, which renders the
   detailed pixel-art trail map with runs and lifts in the right places.
3. The result is snapped to the game palette (`brand/colors.js`) and pixel
   grid so it matches the rest of the app.
4. Generated art won't match GPS exactly, so each map stores **4–5 landmark
   control points** (summit, base lodge, top and bottom of a lift) paired with
   real coordinates. Friend avatars are placed through those points, drawn on
   whole pixels.
5. A friend not at a resort shows on a pixel-art region map, or as "not sharing right now".

### Starter mountains

- **Blue Mountain Resort** (Palmerton, Pennsylvania)
- **Loon Mountain** (Lincoln, New Hampshire)

These get the first Higgsfield trail maps, hand-checked geofence polygons
(base area, lodges, summit) and the first resort badges. Other resorts come
later through the same pipeline.

## Options considered

| Option | For | Against |
|---|---|---|
| **Server check with PostGIS** (chosen) | Badges can't be faked by editing the app; no geofence cap on the server | Needs a network call on each entry |
| Trust the phone's geofence event | Simplest | Any modified client could award itself badges |
| Hosted geofence SDK (e.g. Radar) | Unlimited geofences, fake-GPS detection | Paid at scale, another vendor |
| **Pixel-art trail map** (chosen) | Fits the all-pixel look | Art per resort, needs control points |
| Real map (MapLibre, OSM tiles) | Accurate everywhere for free | Breaks the pixel-art look |

## Consequences

- Need PostGIS enabled in Supabase and an import script for OpenSkiMap data.
- Check-ins only work at spots that have a geofence.
- Need a small tool to pick control points on a map image.
- GPS can still be spoofed; accuracy and speed checks only stop casual cheats.
- Continuous background tracking drains battery; it only runs while sharing.
  Automatic check-ins use OS geofencing instead.

## Open items

1. [ ] Confirm Blue Mountain and Loon runs and lifts are complete in OpenStreetMap.
2. [ ] Check Higgsfield's terms allow commercial use of its images in the app.
3. [ ] Test on the mountain that avatars land on the right run.
4. [x] Before launch: write the permission text and the App Store / Play location declarations.
