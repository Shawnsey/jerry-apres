// Shaded pixel-art shapes, shared by the tools that generate sprites.
// Each shape is shaded from a fake 3D normal with light from the upper left,
// then shapes in front cast a 1px shadow on shapes behind, and each layer gets
// a dark outline with a rim light inside its right edge. Detail lines (seams, folds, vents) darken or lighten pixels.

const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const LIGHT = unit([-0.6, -0.5, 0.65]);
const toneOf = (n) => {
  const i = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
  return i > 0.97 ? 0 : i > 0.72 ? 1 : i > 0.42 ? 2 : i > 0.16 ? 3 : 4;
};

// Counts parts across every layer a tool draws, so a part name used twice keeps its first place.
const shared = { drawn: 0, order: new Map() };

export class Layer {
  px = new Map();
  /** Marks the pixels drawn from here on, so rows() can pick them out of a finished scene. */
  slot = '';
  /** W and H: canvas size in art pixels. KEYS: five palette keys, highlight to deep shadow, per material. */
  constructor({ W, H, KEYS }, stack = shared) {
    Object.assign(this, { W, H, KEYS, stack });
  }
  partOf(opt) {
    const part = opt.part ?? `shape${this.stack.drawn}`;
    if (!this.stack.order.has(part)) this.stack.order.set(part, this.stack.drawn);
    this.stack.drawn++;
    return part;
  }
  put(x, y, mat, tone, part) {
    if (x >= 0 && y >= 0 && x < this.W && y < this.H) this.px.set(y * this.W + x, { x, y, mat, tone, part, slot: this.slot });
  }
  ellipse(cx, cy, rx, ry, mat, opt = {}) {
    const part = this.partOf(opt);
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, d = dx * dx + dy * dy;
        if (d > 1) continue;
        this.put(x, y, mat, opt.tone ?? toneOf(unit([dx, dy, Math.sqrt(1 - d) + (opt.flat ?? 0)])), part);
      }
    }
    return this;
  }
  // Scanline fill. Shaded as a cylinder across each row; `ny` tilts it to face up (-) or down (+).
  poly(pts, mat, opt = {}) {
    const part = this.partOf(opt);
    const ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
      const sy = y + 0.5, xs = [];
      pts.forEach(([x0, y0], i) => {
        const [x1, y1] = pts[(i + 1) % pts.length];
        if ((y0 <= sy && y1 > sy) || (y1 <= sy && y0 > sy)) xs.push(x0 + ((sy - y0) / (y1 - y0)) * (x1 - x0));
      });
      xs.sort((a, b) => a - b);
      const left = xs[0], right = xs[xs.length - 1];
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) {
          const nx = ((x + 0.5 - left) / (right - left) * 2 - 1) * (opt.round ?? 0.92);
          this.put(x, y, mat, opt.tone ?? toneOf(unit([nx, opt.ny ?? 0, Math.sqrt(1 - nx * nx)])), part);
        }
      }
    }
    return this;
  }
  // Walks a polyline over existing pixels: darken (+) or lighten (-) by `delta`, or set `to` a material and tone.
  line(pts, { delta = 1, to, tone } = {}) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let s = 0; s <= steps; s++) {
        const p = this.px.get(Math.round(y0 + ((y1 - y0) * s) / steps) * this.W + Math.round(x0 + ((x1 - x0) * s) / steps));
        if (!p) continue;
        if (to) { p.mat = to; p.tone = tone ?? p.tone; } else p.tone = Math.max(0, Math.min(4, p.tone + delta));
      }
    }
    return this;
  }
  // Recolors one material to another inside rows y0..y1, keeping the shading.
  band(y0, y1, from, to) {
    for (const p of this.px.values()) if (p.y >= y0 && p.y <= y1 && p.mat === from) p.mat = to;
    return this;
  }
  /** Recolors one material pixel by pixel, keeping the shading: `pick(x, y)` returns a material, or nothing to leave it. */
  pattern(from, pick) {
    for (const p of this.px.values()) if (p.mat === from && p.slot === this.slot) p.mat = pick(p.x, p.y) ?? from;
    return this;
  }
  /** Shadows between shapes, then the outline and rim light. */
  shade({ outline = true } = {}) {
    const { order } = this.stack;
    const at = (x, y) => this.px.get(y * this.W + x);
    const near = (p) => [at(p.x - 1, p.y), at(p.x + 1, p.y), at(p.x, p.y - 1), at(p.x, p.y + 1)];
    const shadowed = [...this.px.values()].filter((p) => near(p).some((q) => q && order.get(q.part) > order.get(p.part)));
    for (const p of shadowed) p.tone = Math.min(4, p.tone + 2);
    if (outline) {
      const edge = [...this.px.values()].filter((p) => near(p).some((q) => !q));
      // Rim light: a lit line just inside the outline on the right, away from the key light.
      const rim = [...this.px.values()].filter((p) => !edge.includes(p) && edge.includes(at(p.x + 1, p.y)) && !edge.includes(at(p.x, p.y - 1)));
      for (const p of rim) p.tone = Math.max(0, Math.min(p.tone, 4) - 3);
      for (const p of edge) p.mat = 'outline';
    }
    return this;
  }
  /** The pixel map of what is drawn, or of the pixels `keep` picks, cropped to fit. */
  rows(keep = () => true) {
    const all = [...this.px.values()].filter(keep);
    const drawn = new Map(all.map((p) => [p.y * this.W + p.x, p]));
    const x0 = Math.min(...all.map((p) => p.x)), x1 = Math.max(...all.map((p) => p.x));
    const y0 = Math.min(...all.map((p) => p.y)), y1 = Math.max(...all.map((p) => p.y));
    const rows = [];
    for (let y = y0; y <= y1; y++) {
      let row = '';
      for (let x = x0; x <= x1; x++) {
        const p = drawn.get(y * this.W + x);
        row += !p ? '.' : p.mat === 'outline' ? 'z' : p.mat === 'shadow' ? '~' : this.KEYS[p.mat][p.tone];
      }
      rows.push(row);
    }
    return { x: x0, y: y0, rows };
  }
  finish(options) {
    return this.shade(options).rows();
  }
}
