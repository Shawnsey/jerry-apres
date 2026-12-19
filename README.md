# jerry-apres
16 bit app for skier / snowboarder check in badge collection

## Docs

- [ADR-0001: Login, user info and preferences](docs/adr/0001-login-and-user-data.md):
  Supabase for auth and data, passwordless login, the data model, who can see
  what, and how live location sharing stays private.
- [ADR-0002: Languages and tech stack](docs/adr/0002-languages-and-tech-stack.md):
  native mobile app in TypeScript with React Native + Expo, Skia pixel art,
  background location and geofences.
- [ADR-0003: Location, geofence badges and trail maps](docs/adr/0003-location-geofences-and-trail-maps.md):
  server-checked check-ins and badges, friend tracking, pixel-art trail maps.

Architecture decisions live in [`docs/adr/`](docs/adr/), numbered in order.
