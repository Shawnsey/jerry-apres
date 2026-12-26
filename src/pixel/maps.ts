// The map pictures and how to place a rider on them (ADR-0003). Art and control
// points come from tools/maps/snap.mjs, through Supabase.
import { Directory, File, Paths } from 'expo-file-system';

import { projector, type ControlPoint, type LatLng } from '../lib/geo';
import { supabase } from '../lib/supabase';

export type TrailMapRow = { id: string; path: string; width: number; height: number; control_points: ControlPoint[] };

const downloads = new Map<string, Promise<string>>();

/** The map's picture on this phone, downloaded the first time. New art has a new path. */
export async function mapFile({ path }: TrailMapRow): Promise<string> {
  const file = new File(Paths.document, 'maps', path);
  if (file.exists) return file.uri;
  let job = downloads.get(path);
  if (!job) {
    job = download(path, file).finally(() => downloads.delete(path));
    downloads.set(path, job);
  }
  return job;
}

async function download(path: string, file: File) {
  new Directory(Paths.document, 'maps').create({ intermediates: true, idempotent: true });
  const { publicUrl } = supabase.storage.from('maps').getPublicUrl(path).data;
  // To the cache first, so a download cut off halfway never passes for the map.
  const done = await File.downloadFileAsync(publicUrl, new File(Paths.cache, path), { idempotent: true });
  await done.move(file);
  return file.uri;
}

/** Where a point lands on the map's art, or null when it is off the edge. */
export function place(map: TrailMapRow, point: LatLng): { x: number; y: number } | null {
  const { x, y } = projector(map.control_points)(point);
  return x >= 0 && y >= 0 && x < map.width && y < map.height ? { x, y } : null;
}
