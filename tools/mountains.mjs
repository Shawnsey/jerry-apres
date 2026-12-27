// Mountains added after Blue and Loon: where to check in, and the badges for it.
// `node tools/make-mountains.mjs` writes the migrations and demo/mountains.json.
//
// Places are [longitude, latitude], from OpenStreetMap lift ends and buildings. A spot is a
// square reaching `r` meters each way. The phone watches the circle inside it, so center it
// on the lift tops or lodge people actually reach, and add a second spot rather than one
// big one. Spots with the same `badge` all earn it; a spot without one only checks in.

export const MOUNTAINS = [
  {
    id: 'camelback', name: 'Camelback', place: 'Tannersville, PA', at: [-75.3525, 41.0480],
    spots: [
      { id: 'base', kind: 'base', name: 'Main Lodge & base', at: [-75.3558, 41.0512], r: 250, badge: 'base' },
      { id: 'east-base', kind: 'base', name: 'East base', at: [-75.3490, 41.0511], r: 250, badge: 'base' },
      { id: 'summit', kind: 'summit', name: 'Summit', at: [-75.3565, 41.0438], r: 250, badge: 'summit' },
      { id: 'east-summit', kind: 'summit', name: 'Stevenson Express top', at: [-75.3477, 41.0439], r: 200, badge: 'summit' },
      { id: 'apres', kind: 'lodge', name: 'Trails End Pub', at: [-75.34747, 41.05135], r: 120, badge: 'apres' },
    ],
    badges: {
      base: ['Camelback Base', 'Arrived at the base of Camelback.'],
      summit: ['Camelback Summit', 'Got over the hump at the top of Camelback.'],
      apres: ['Trails End Après', 'Après at the Trails End Pub, Camelback.'],
    },
  },
  {
    id: 'elk', name: 'Elk Mountain', place: 'Union Dale, PA', at: [-75.5570, 41.7195],
    spots: [
      { id: 'base', kind: 'base', name: 'Base area', at: [-75.5536, 41.7230], r: 250, badge: 'base' },
      { id: 'summit', kind: 'summit', name: 'Summit', at: [-75.5607, 41.7160], r: 250, badge: 'summit' },
      { id: 'apres', kind: 'lodge', name: 'Winter Garden', at: [-75.5531, 41.7231], r: 130, badge: 'apres' },
    ],
    badges: {
      base: ['Elk Base', 'Arrived at the base of Elk Mountain.'],
      summit: ['Elk Summit', 'Topped out on Elk Mountain.'],
      apres: ['Winter Garden Après', 'Après at the Winter Garden, Elk Mountain.'],
    },
  },
  {
    id: 'creek', name: 'Mountain Creek', place: 'Vernon, NJ', at: [-74.5160, 41.1780],
    spots: [
      { id: 'base', kind: 'base', name: 'Red Tail Lodge & base', at: [-74.5053, 41.1906], r: 250, badge: 'base' },
      { id: 'south-base', kind: 'base', name: 'South Lodge', at: [-74.5309, 41.1785], r: 250, badge: 'base' },
      { id: 'summit', kind: 'summit', name: 'Vernon Peak', at: [-74.5033, 41.1807], r: 250, badge: 'summit' },
      { id: 'granite', kind: 'summit', name: 'Granite Peak', at: [-74.5108, 41.1763], r: 200, badge: 'summit' },
      { id: 'south', kind: 'summit', name: 'South Peak', at: [-74.5229, 41.1644], r: 200, badge: 'summit' },
      { id: 'bear', kind: 'summit', name: 'Bear Peak', at: [-74.5305, 41.1693], r: 200, badge: 'summit' },
      { id: 'apres', kind: 'lodge', name: 'Schuss', at: [-74.5052, 41.1907], r: 120, badge: 'apres' },
    ],
    badges: {
      base: ['Mountain Creek Base', 'Arrived at the base of Mountain Creek.'],
      summit: ['Mountain Creek Summit', 'Topped out on one of Mountain Creek’s four peaks.'],
      apres: ['Schuss Après', 'Après at Schuss in the Red Tail Lodge, Mountain Creek.'],
    },
  },
  {
    id: 'attitash', name: 'Attitash', place: 'Bartlett, NH', at: [-71.2360, 44.0745],
    spots: [
      { id: 'base', kind: 'base', name: 'Base area', at: [-71.2304, 44.0825], r: 300, badge: 'base' },
      { id: 'bear-base', kind: 'base', name: 'Bear Peak base', at: [-71.2490, 44.0783], r: 250, badge: 'base' },
      { id: 'summit', kind: 'summit', name: 'Attitash summit', at: [-71.2197, 44.0687], r: 250, badge: 'summit' },
      { id: 'bear', kind: 'summit', name: 'Bear Peak', at: [-71.2442, 44.0651], r: 250, badge: 'summit' },
      { id: 'apres', kind: 'lodge', name: 'Ptarmigan’s Pub', at: [-71.2294, 44.0828], r: 120, badge: 'apres' },
    ],
    badges: {
      base: ['Attitash Base', 'Arrived at the base of Attitash.'],
      summit: ['Attitash Summit', 'Topped out on Attitash or Bear Peak.'],
      apres: ['Ptarmigan’s Après', 'Après at Ptarmigan’s Pub, Attitash.'],
    },
  },
  {
    id: 'killington', name: 'Killington', place: 'Killington, VT', at: [-72.7900, 43.6110], radius: 3500,
    spots: [
      { id: 'base', kind: 'base', name: 'K-1 base', at: [-72.8031, 43.6175], r: 250, badge: 'base' },
      { id: 'snowshed', kind: 'base', name: 'Snowshed & Ramshead', at: [-72.7975, 43.6257], r: 300, badge: 'base' },
      { id: 'bear-base', kind: 'base', name: 'Bear Mountain base', at: [-72.7838, 43.6023], r: 250, badge: 'base' },
      { id: 'skyeship', kind: 'base', name: 'Skyeship base', at: [-72.7567, 43.6144], r: 200, badge: 'base' },
      { id: 'summit', kind: 'summit', name: 'Killington Peak', at: [-72.8190, 43.6050], r: 300, badge: 'summit' },
      { id: 'skye', kind: 'summit', name: 'Skye Peak', at: [-72.8010, 43.6077], r: 250 },
      { id: 'snowdon', kind: 'summit', name: 'Snowdon Peak', at: [-72.8197, 43.6163], r: 200 },
      { id: 'ramshead', kind: 'summit', name: 'Ramshead Peak', at: [-72.8199, 43.6255], r: 200 },
      { id: 'bear', kind: 'summit', name: 'Bear Mountain', at: [-72.7939, 43.6019], r: 200 },
      { id: 'apres', kind: 'lodge', name: 'K-1 Lodge', at: [-72.8032, 43.6170], r: 130, badge: 'apres' },
    ],
    badges: {
      base: ['Killington Base', 'Arrived at the Beast of the East.'],
      summit: ['Killington Summit', 'Stood on Killington Peak, 4,241 feet up.'],
      apres: ['K-1 Après', 'Après at the K-1 Lodge, Killington.'],
    },
  },
  {
    id: 'hunter', name: 'Hunter Mountain', place: 'Hunter, NY', at: [-74.2250, 42.2030],
    spots: [
      { id: 'base', kind: 'base', name: 'Base Lodge', at: [-74.2100, 42.2044], r: 250, badge: 'base' },
      { id: 'north-base', kind: 'base', name: 'Hunter North base', at: [-74.2392, 42.2103], r: 200, badge: 'base' },
      { id: 'summit', kind: 'summit', name: 'Colonel’s Chair', at: [-74.2308, 42.2010], r: 350, badge: 'summit' },
      { id: 'apres', kind: 'lodge', name: 'Base Lodge bar', at: [-74.21085, 42.20454], r: 120, badge: 'apres' },
    ],
    badges: {
      base: ['Hunter Base', 'Arrived at the base of Hunter Mountain.'],
      summit: ['Hunter Summit', 'Took a seat at the Colonel’s Chair, Hunter Mountain.'],
      apres: ['Hunter Après', 'Après at the Base Lodge, Hunter Mountain.'],
    },
  },
];

const METERS = 111_195; // in one degree of latitude, on the sphere geo.ts uses
/** A spot's square: { west, south, east, north }. */
export const square = ({ at: [lng, lat], r }) => {
  const up = r / METERS, across = up / Math.cos((lat * Math.PI) / 180);
  return Object.fromEntries(Object.entries({ west: lng - across, south: lat - up, east: lng + across, north: lat + up }).map(([k, v]) => [k, +v.toFixed(6)]));
};
