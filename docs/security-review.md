# Security review, 2026-12-27

A security reviewer argued against the design and attacked a local copy as a
stranger, an ex-friend, someone who knows a victim's email, a cheat and a
spammer. The fixes are in `supabase/migrations/20261227000001_security.sql` and
the app; `supabase/tests/rls.test.js` repeats the attacks.

## Fixed

| Attack | Fix |
| --- | --- |
| Sign up with someone's email and a password, wait for them to confirm: the password kept working | A trigger on `auth.users` never stores a password |
| Set a password or a new email from a borrowed phone, and keep access after "Log out" | Same trigger refuses both |
| New tables and functions were open to people not logged in | Default grants removed; a test checks every table and function |
| "Stop sharing" with no signal left the spot live for up to 8 hours | A spot lasts 30 minutes unless renewed; the stop is retried and the app says so |
| Friends could read an exact home address while sharing off the mountain | Rounded to about 11 km outside the ski area |
| Friends could read every check-in ever | Last 30 days |
| A blocked rider could see the block, read a public profile, or cancel your block by blocking first | Blocks are hidden, cover public profiles, and each side has its own |
| Ignored requests could be sent again without end | Ignoring keeps a hidden row; 50 requests waiting at most |
| Anyone logged in heard when any rider stopped sharing | Realtime no longer sends deletes |
| 6-digit codes, valid an hour, no limit on guesses | 8 digits, 15 minutes |
| Email links could be opened by a mail scanner or caught by another app | Emails carry only the code |
| Names with invisible or reversed text, usernames like `admin` | Refused |
| Unlimited junk in push tokens and account metadata | Format, count and size limits |

## Accepted

- A copied access token can read what its owner could for up to an hour after
  they log out. Shorter tokens would log riders out on lifts with no signal.
- Fake GPS can't be stopped. Badges and gear must never be worth money.
- The Auth API tells whether an email has an account.
- A refused friend request hints at a block.
- The 13+ answer is only the rider's word.

## Needs an account owner

See "Put it on the hosted project" and "Set up by hand before launch" in the
README: push the auth settings, own SMTP and captcha.
