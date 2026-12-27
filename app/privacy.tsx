// The privacy policy ADR-0001 requires before launch. Plain statements of what
// the code does; have it reviewed before publishing the app.
import { ALWAYS } from '../src/lib/explain';
import { Screen, Txt } from '../src/ui';

const SECTIONS: [string, string][] = [
  ['Who this is for', 'Jerry Après is for people aged 13 and older. We ask your birth month and year once to check this and do not keep them.'],
  ['What we store', 'Your email (or Google or Apple sign-in), username, display name, rider type, home mountain, avatar choices, preferences, friends, check-ins, badges, gear and open trade offers. Sound, motion and auto check-in settings stay on your phone.'],
  ['Check-ins', 'When you tap Check in, or arrive at a watched spot with automatic check-ins on, your position is sent to our server to find the spot. We record the spot and time, not your position. Accepted friends can see your badges, your gear and your check-ins from the last 30 days.'],
  ['Automatic check-ins', `Off unless you turn them on. Your phone watches nearby spots, even when the app is closed, which needs location set to "${ALWAYS}".`],
  ['Sharing your spot', 'Off unless you start it, for the time you pick (8 hours at most). While it runs, your phone sends your position to us, also in the background, and accepted friends can see it. Away from the mountains they only get the rough area, about 11 km wide. We keep only your latest point, with no history. It is deleted when you stop or the time runs out, or within about 35 minutes if your phone has no signal.'],
  ['Notifications', 'If you allow them, we store a push token for your phone so we can tell you when a friend starts sharing.'],
  ['Who else handles data', 'Supabase hosts our database and sign-in. Expo, Google and Apple deliver notifications and sign-ins. We do not sell data or show ads.'],
  ['Your choices', 'You can stop sharing, turn off automatic check-ins, remove or block friends, or delete your account in Settings. Deleting removes your profile, check-ins, badges, gear and friendships. Sign-in logs and backups, which can include your email, are kept for a while after that.'],
  ['Maps', 'Run and lift data © OpenStreetMap contributors, available under the Open Database License.'],
];

export default function Privacy() {
  return (
    <Screen edges={['bottom', 'left', 'right']}>
      {SECTIONS.map(([title, body]) => [
        <Txt key={title} kind="heading">{title}</Txt>,
        <Txt key={`${title}-body`}>{body}</Txt>,
      ])}
    </Screen>
  );
}
