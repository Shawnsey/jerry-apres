// A pretend phone: GPS that is wherever the demo bar says, with working
// geofences and background updates, and notifications that go nowhere.
import added from './mountains.json';

type Task = (body: { data: unknown; error: null }) => Promise<void>;
type Region = { identifier: string; latitude: number; longitude: number; radius: number };

export const PLACES = [
  { id: 'home', group: 'Away', name: 'At home', lat: 40.27, lng: -76.88 },
  { id: 'blue-base', group: 'Blue Mountain', name: 'Valley Lodge', lat: 40.82202, lng: -75.51364 },
  { id: 'blue-run', group: 'Blue Mountain', name: 'Halfway down a run', lat: 40.8155, lng: -75.512 },
  { id: 'blue-summit', group: 'Blue Mountain', name: 'Summit', lat: 40.809837, lng: -75.508297 },
  { id: 'blue-apres', group: 'Blue Mountain', name: 'Slopeside Pub', lat: 40.81092, lng: -75.52025 },
  { id: 'loon-base', group: 'Loon', name: 'Base area', lat: 44.055, lng: -71.632 },
  { id: 'loon-summit', group: 'Loon', name: 'Summit', lat: 44.03778, lng: -71.62729 },
  { id: 'loon-apres', group: 'Loon', name: 'Octagon Lodge', lat: 44.0565, lng: -71.6297 },
  ...added.geofences.map((g) => ({
    id: g.id, group: added.mountains.find((m) => m.id === g.mountain)!.name, name: g.name, lat: (g.south + g.north) / 2, lng: (g.west + g.east) / 2,
  })),
];

let here = PLACES[1];
let always = false;
let regions: Region[] = [];
const tasks = new Map<string, Task>();
const running = new Map<string, ReturnType<typeof setInterval> | null>();

const fix = () => ({ coords: { latitude: here.lat, longitude: here.lng, accuracy: 8 }, timestamp: Date.now() });
const run = (name: string, data: unknown) => tasks.get(name)?.({ data, error: null });
const sendLocation = (name: string) => run(name, { locations: [fix()] });
const inside = (r: Region) => Math.hypot((r.latitude - here.lat) * 111_000, (r.longitude - here.lng) * 111_000 * Math.cos((here.lat * Math.PI) / 180)) <= r.radius;

export const place = () => here.id;

export function moveTo(id: string) {
  const before = new Set(regions.filter(inside).map((r) => r.identifier));
  here = PLACES.find((p) => p.id === id)!;
  for (const name of running.keys()) {
    if (running.get(name)) sendLocation(name);
    else {
      for (const region of regions) {
        const now = inside(region);
        if (now !== before.has(region.identifier)) run(name, { eventType: now ? GeofencingEventType.Enter : GeofencingEventType.Exit, region });
      }
    }
  }
}

/* expo-task-manager */
export const defineTask = (name: string, task: Task) => void tasks.set(name, task);

/* expo-location */
export const Accuracy = { High: 4 };
export const GeofencingEventType = { Enter: 1, Exit: 2 };
const yes = async () => ({ granted: true });
export const getForegroundPermissionsAsync = yes;
export const requestForegroundPermissionsAsync = yes;
export const getBackgroundPermissionsAsync = async () => ({ granted: always });
export const requestBackgroundPermissionsAsync = async () => ({ granted: (always = true) });
export const hasServicesEnabledAsync = async () => true;
export const getCurrentPositionAsync = async () => fix();
export const getLastKnownPositionAsync = async () => fix();
export const startGeofencingAsync = async (name: string, next: Region[]) => { regions = next; running.set(name, null); };
export const hasStartedGeofencingAsync = async (name: string) => running.has(name);
export const stopGeofencingAsync = async (name: string) => { regions = []; running.delete(name); };
export const hasStartedLocationUpdatesAsync = async (name: string) => running.has(name);
export const stopLocationUpdatesAsync = async (name: string) => { clearInterval(running.get(name) ?? undefined); running.delete(name); };
export const startLocationUpdatesAsync = async (name: string) => {
  clearInterval(running.get(name) ?? undefined);
  running.set(name, setInterval(() => sendLocation(name), 20_000));
};

/* expo-notifications */
const nothing = async () => {};
export const SchedulableTriggerInputTypes = { DATE: 'date' };
export const setNotificationHandler = () => {};
export const getPermissionsAsync = yes;
export const requestPermissionsAsync = yes;
export const scheduleNotificationAsync = nothing;
export const cancelScheduledNotificationAsync = nothing;
export const cancelAllScheduledNotificationsAsync = nothing;
