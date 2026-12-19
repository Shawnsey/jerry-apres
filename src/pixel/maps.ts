// The maps and how to place a rider on them (ADR-0003). Art and control points
// come from tools/maps/snap.mjs.
import { projector } from '../lib/geo';
import data from './maps.json';

export type MapId = keyof typeof data;

const images: Record<MapId, number> = {
  blue: require('../../assets/maps/blue.png'),
  loon: require('../../assets/maps/loon.png'),
  region: require('../../assets/maps/region.png'),
};

export const MAPS = Object.fromEntries(
  (Object.keys(data) as MapId[]).map((id) => [
    id,
    { ...data[id], image: images[id], project: projector(data[id].controlPoints) },
  ]),
) as unknown as Record<MapId, { width: number; height: number; image: number; project: ReturnType<typeof projector> }>;

/** Whether a point lands on the map's art. */
export function onMap(id: MapId, point: { lat: number; lng: number }) {
  const { x, y } = MAPS[id].project(point);
  return x >= 0 && y >= 0 && x < MAPS[id].width && y < MAPS[id].height;
}
