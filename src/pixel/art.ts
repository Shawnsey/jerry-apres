// Pixel maps: one string per row, one palette key per character, '.' for transparent.

export type Run = { x: number; y: number; w: number; key: string };

/** Merges neighbouring pixels of one color, so a sprite is a few hundred rects, not thousands. */
export function runs(rows: string[]): Run[] {
  const out: Run[] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      let end = x + 1;
      while (row[end] === row[x]) end++;
      if (row[x] !== '.') out.push({ x, y, w: end - x, key: row[x] });
      x = end;
    }
  });
  return out;
}

/**
 * The size of one art pixel, in layout units, that fills `target` with a whole
 * number of screen pixels per art pixel (ADR-0002: integer scaling).
 */
export function pixelSize(target: number, artSize: number, density: number): number {
  return Math.max(1, Math.floor((target * density) / artSize)) / density;
}

/** Moves name tags down until none covers another. Points are in layout units. */
export function stackTags(points: { x: number; y: number }[], width = 120, height = 16): { x: number; y: number }[] {
  const placed: { x: number; y: number }[] = [];
  for (const p of points) {
    let y = p.y;
    let hit;
    while ((hit = placed.find((q) => Math.abs(q.x - p.x) < width && Math.abs(q.y - y) < height))) y = hit.y + height;
    placed.push({ x: p.x, y });
  }
  return placed;
}
