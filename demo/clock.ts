// Moves today's date for the whole page, so a tester can visit any of the five years.
// Imported first, before anything reads the time.
const KEY = 'demo-clock';
const Real = Date;
let ahead = 0;
try { ahead = Number(localStorage.getItem(KEY)) || 0; } catch { /* starts at the real date */ }

const now = () => Real.now() + ahead;
globalThis.Date = new Proxy(Real, {
  construct: (target, args, self) => Reflect.construct(target, args.length ? args : [now()], self),
  apply: () => new Real(now()).toString(),
  get: (target, key) => (key === 'now' ? now : Reflect.get(target, key)),
});

function set(time: number) {
  ahead = time - Real.now();
  try { localStorage.setItem(KEY, String(ahead)); } catch { /* until the page closes */ }
}

/** `day` is '2027-01-16', `time` is '10:00', both on this device's clock. */
export const jumpTo = (day: string, time = '10:00') => set(new Real(`${day}T${time}`).getTime());

export function nextMorning() {
  const d = new Real(now());
  set(new Real(d.getFullYear(), d.getMonth(), d.getDate() + 1, 7).getTime());
}
