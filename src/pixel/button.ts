// The button frame, drawn to fit: fixed detail at the edges, a plain middle that stretches.
import art from '../../avatar/avatar';

/** Rows the face sinks when pressed; the label moves with it. */
export const PRESS = 2;
const LIP = 3; // the thick bottom side, in shadow
const CORNER = [4, 2, 1, 1];

/** Palette for `buttonRows`: a to e are highlight to deep shadow, as on the avatar. */
export const buttonPalette = (shades: string[]): Record<string, string> => {
  const [a, b, c, d, e] = art.tones(shades);
  return { a, b, c, d, e, z: art.PALETTE.z };
};

const inside = (x: number, y: number, w: number, h: number) => {
  if (y < 0 || y >= h) return false;
  const cut = CORNER[Math.min(y, h - 1 - y)] ?? 0;
  return x >= cut && x < w - cut;
};
const edge = (x: number, y: number, w: number, h: number) =>
  !inside(x - 1, y, w, h) || !inside(x + 1, y, w, h) || !inside(x, y - 1, w, h) || !inside(x, y + 1, w, h);

/** One tone of the raised face, inside its outline. */
function face(x: number, y: number, w: number, h: number, pressed: boolean) {
  const odd = (x + y) % 2 === 1;
  const up = h - 2 - y; // rows from the face's bottom edge
  if (pressed) return y <= 2 || (y === 3 && odd) ? 'd' : 'c';
  if (edge(x, y - 1, w, h - 2) && y < h / 2 && y <= 4) return 'a';
  if (up === 0 || x === w - 2) return 'd';
  if (y <= 3 || x === 1) return 'b';
  // Checkered pixels blend one tone into the next.
  if (y === 4 && odd) return 'b';
  if (up === 1 && odd) return 'd';
  return 'c';
}

export function buttonRows(w: number, h: number, pressed: boolean): string[] {
  const top = pressed ? PRESS : 0;
  const faceH = h - LIP;
  return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => {
    const fy = y - top;
    if (inside(x, fy, w, faceH) && !edge(x, fy, w, faceH)) return face(x, fy, w, faceH, pressed);
    if (!inside(x, fy, w, h - top)) return '.';
    return edge(x, fy, w, h - top) || fy < faceH / 2 ? 'z' : 'e';
  }).join(''));
}
