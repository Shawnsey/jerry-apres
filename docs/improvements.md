# Improvements

Found while testing avatar customization on the Android emulator, 2026-12-21
(`main` at 10e0bec).

Tick an item when its **Done when** checks pass, `npm run typecheck` and
`npm test` pass, and the change is merged. "Emulator" means the `jerry` AVD.

## Fix

- [x] **Keep the rider preview in view.** Picking boots, board or skin scrolls
  the preview and Save button off screen (`app/(tabs)/avatar.tsx`; onboarding
  shares the picker).
  **Done when:** on the Avatar tab, scrolled to the Skin row, the whole rider and
  the Save button are visible, at the emulator's normal size and after
  `adb shell wm size 720x1280` (undo with `adb shell wm size reset`). Every
  color row can still be reached and tapped. In onboarding the rider is visible
  while picking skin, and the name fields stay visible with the keyboard up.

- [x] **Keep the board and ski graphics visible on magenta.** The graphic is
  always magenta (`paletteFor` in `avatar/avatar.js`).
  **Done when:** a test in `avatar/avatar.test.js` checks all six board colors
  and fails if the graphic's colors match the board's, and the graphic shows on a
  magenta snowboard and magenta skis on the emulator.

- [x] **Make the selected swatch stand out.** The yellow selection outline barely
  shows on the yellow swatch (`Choices` in `src/ui/index.tsx`).
  **Done when:** for all six colors and four skin tones, a screenshot shows which
  swatch is selected even ignoring the checkmark, with at least 3:1 contrast
  between the selection marker and what surrounds it.

- [x] **Sign-in: use SHA-256 for the PKCE code challenge.** WebCrypto is missing,
  so the challenge method falls back to `plain`. Do this before launch.
  **Done when:** the "WebCrypto API is not supported" warning is gone from the
  app log; after requesting a sign-in email on the local stack,
  `select code_challenge_method from auth.flow_state order by created_at desc limit 1`
  returns `s256`; and both the emailed code and the emailed link sign you in.

- [x] **Give skiers a second pole.** Both poles in the free hand
  (`tools/make-avatar.mjs`).
  **Done when:** a skier shows two poles on the emulator.

## Decide

Each is done when the answer is written here. A "change it" answer adds a new
item under Fix with its own **Done when**.

- [x] **Map markers:** they are still the small head, showing only helmet,
  goggles and skin. Keep, or redraw to match the new riders?
  **Answer (2026-12-21):** keep the head.
- [x] **Ski poles:** skiers show only one. Intended?
  **Answer (2026-12-21):** no, draw a second one (under Fix).
