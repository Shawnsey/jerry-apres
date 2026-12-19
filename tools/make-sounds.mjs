// Writes the app's two chiptunes (original): the badge jingle and the music loop.
//   node tools/make-sounds.mjs
import { writeFileSync } from 'node:fs';

const RATE = 22050;
const hz = (semitonesFromA4) => 440 * 2 ** (semitonesFromA4 / 12);

/** notes: [semitones | null, beats]. A square wave with a short fade per note. */
function voice(notes, beat, volume) {
  const out = [];
  for (const [note, beats] of notes) {
    const n = Math.round(beats * beat * RATE);
    for (let i = 0; i < n; i++) {
      const fade = Math.min(1, i / 100, (n - i) / (n * 0.3));
      out.push(note === null ? 0 : (((i * hz(note)) / RATE) % 1 < 0.5 ? 1 : -1) * volume * fade);
    }
  }
  return out;
}

function wav(path, ...voices) {
  const n = Math.max(...voices.map((v) => v.length));
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(RATE, 24); buf.writeUInt32LE(RATE * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const s = voices.reduce((sum, v) => sum + (v[i] ?? 0), 0);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), 44 + i * 2);
  }
  writeFileSync(path, buf);
}

wav('assets/sounds/badge.wav', voice([[3, 1], [7, 1], [10, 1], [15, 3]], 0.09, 0.25));

const lead = [[3, 1], [7, 1], [10, 1], [7, 1], [8, 2], [5, 2], [1, 1], [5, 1], [8, 1], [5, 1], [7, 2], [3, 2],
  [3, 1], [7, 1], [10, 1], [12, 1], [15, 2], [12, 2], [10, 1], [8, 1], [7, 1], [5, 1], [3, 3], [null, 1]];
const bass = [[-21, 4], [-16, 4], [-23, 4], [-21, 4], [-21, 4], [-16, 4], [-14, 4], [-21, 4]];
wav('assets/sounds/loop.wav', voice(lead, 0.18, 0.12), voice(bass, 0.18, 0.12));
