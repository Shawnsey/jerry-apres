# Location declarations for the App Store and Google Play

Drafts for ADR-0003's "before launch" item. Check them against what the app
does at the time of submission; the in-app wording lives in `app.json`,
`src/lib/explain.ts` and `app/privacy.tsx`.

## Why the app needs background location

Two features, both off until the rider turns them on:

1. **Automatic check-ins.** The phone watches the nearest lodges, bases and
   summits and records a check-in on arrival, with the app closed.
2. **Share my spot.** For a chosen time (8 hours at most) accepted friends see
   the rider's live position on a pixel-art trail map. A foreground-service
   notification shows while it runs. Only the latest point is kept.

The "Check in" button needs location only while the app is in use.

## Google Play: background location declaration

- Core feature needing it: automatic resort check-ins and time-limited live
  location sharing with friends.
- Prominent disclosure: shown in-app before the system prompt, and names
  background collection.
- A short video is required: show turning on automatic check-ins or sharing,
  the disclosure, the system prompt, and the feature working.

## Apple: App Privacy answers

- Precise location: collected, linked to the user, used for app functionality,
  not used for tracking.
- Contact info (email), user ID, user content (username, avatar): collected,
  linked, app functionality only.
- No third-party advertising or analytics.
- `UIBackgroundModes: location` is justified by the two features above.
