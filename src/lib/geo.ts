// Pure location and time helpers, so they can be tested without a phone.

export type LatLng = { lat: number; lng: number };
export type ControlPoint = LatLng & { x: number; y: number };
export type Units = 'imperial' | 'metric';

export function distanceMeters(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

export function formatDistance(meters: number, units: Units): string {
  if (units === 'metric') {
    return meters < 950 ? `${Math.round(meters / 10) * 10} m` : `${(meters / 1000).toFixed(1)} km`;
  }
  const feet = meters * 3.28084;
  return feet < 950 ? `${Math.round(feet / 10) * 10} ft` : `${(meters / 1609.344).toFixed(1)} mi`;
}

/** Solves a 3x3 system by Cramer's rule; null when the points are in a line. */
function solve3(m: number[][], v: number[]): number[] | null {
  const det = (a: number[][]) =>
    a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) -
    a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) +
    a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
  const d = det(m);
  if (Math.abs(d) < 1e-18) return null;
  return [0, 1, 2].map((col) => det(m.map((row, i) => row.map((c, j) => (j === col ? v[i] : c)))) / d);
}

/**
 * Least-squares affine fit from lat/lng to art pixels through a map's control
 * points (ADR-0003). Returns whole pixels.
 */
export function projector(points: ControlPoint[]): (p: LatLng) => { x: number; y: number } {
  // Centre the coordinates: degrees differ only far down the decimals.
  const lat0 = points.reduce((s, p) => s + p.lat, 0) / points.length;
  const lng0 = points.reduce((s, p) => s + p.lng, 0) / points.length;
  const rows = points.map((p) => [p.lng - lng0, p.lat - lat0, 1]);
  const m = [0, 1, 2].map((i) => [0, 1, 2].map((j) => rows.reduce((s, r) => s + r[i] * r[j], 0)));
  const fit = (key: 'x' | 'y') => solve3(m, [0, 1, 2].map((i) => rows.reduce((s, r, k) => s + r[i] * points[k][key], 0)));
  const fx = fit('x');
  const fy = fit('y');
  if (!fx || !fy) throw new Error('control points must not be in a straight line');
  return ({ lat, lng }) => ({
    x: Math.round(fx[0] * (lng - lng0) + fx[1] * (lat - lat0) + fx[2]),
    y: Math.round(fy[0] * (lng - lng0) + fy[1] * (lat - lat0) + fy[2]),
  });
}

export function resortAt<T extends LatLng & { radius_m: number }>(point: LatLng, resorts: T[]): T | null {
  return resorts.find((r) => distanceMeters(point, r) <= r.radius_m) ?? null;
}

export function ago(iso: string, now = Date.now()): string {
  const minutes = Math.floor((now - Date.parse(iso)) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} h ago`;
  const days = Math.floor(minutes / (60 * 24));
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

/** A live point older than this is shown as "last seen". */
export const STALE_MS = 2 * 60 * 1000;

/**
 * The 13+ gate (ADR-0001). Asks only month and year, and treats a birthday that
 * might still be ahead this month as not reached.
 */
export function isThirteen(year: number, month: number, now = new Date()): boolean {
  const age = now.getFullYear() - year - (month >= now.getMonth() + 1 ? 1 : 0);
  return age >= 13;
}

/**
 * Live sharing uploads at most every 15 s, after 15 m of movement (ADR-0003), or
 * every 10 minutes when lying still: the server drops a spot not renewed for 30.
 */
export function shouldUpload(last: (LatLng & { at: number }) | null, point: LatLng, now: number): boolean {
  return !last || (now - last.at >= 15_000 && distanceMeters(last, point) >= 15) || now - last.at >= 10 * 60_000;
}

/** When to ask "keep sharing?". */
export const endingSoon = (expiresAt: number, now: number) => expiresAt - now <= 5 * 60_000;
