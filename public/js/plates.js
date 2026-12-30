// The two perforated skins, and what gets through them. Lengths in millimetres, measured on the roof:
// u runs east, v runs up the slope to the north.
//
// The roof is tilted by the latitude, so it faces the noon sun of the equinox squarely. A ray that comes in with
// hour angle H and declination d drifts between the skins by   u = GAP tan H,   v = -GAP tan d / cos H.
// At noon only v changes. So every outer hole owns a straight north-south track on the inner skin, with one place on it
// for each page. If that place is drilled, the hole shines on that page. Tracks that would touch are given different
// lanes, and the order of the lanes is shuffled from column to column. So at noon nothing gets through that
// shouldn't, and at any other time of day the holes read bits of each other's pages and you get stars.
import { W, H, drawFilm } from './film.js';
import { FIRST, LAST, SUN } from './story.js';
const R = Math.PI / 180;
export const GAP = 500, BLUR = GAP * 2 * Math.tan(.2666 * R);          // size of the sun's image on the inner skin
export const STEP = GAP * Math.tan(23.436 * R) / SUN;                  // distance between two pages
export const HOLE = 2.3, LANE = 2 * BLUR, LANES = 8, PITCH = 17 * BLUR; // hole diameter, lane width, pixel pitch
export const PAGES = LAST - FIRST + 1;

export const shiftOf = ({ H, dec }) => [GAP * Math.tan(H * R), -GAP * Math.tan(dec * R) / Math.cos(H * R)];
export const pageOf = dec => GAP * Math.tan(dec * R) / STEP;           // fractional page number for a declination
export const decOfPage = f => Math.atan(f * STEP / GAP) / R;

export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function makePlates(frames) {
  const n = W * H, outer = new Float32Array(n * 2), rand = mulberry(1221);
  // The lane order drifts from column to column by small swaps: neighbours nearly agree, so letters keep their shape at noon,
  // but across the hall the orders have nothing in common, so no other day's page can assemble itself by accident.
  const rough = o => { let c = 0; for (let i = 0; i < LANES; i++) c += (o[i] - o[(i + 1) % LANES]) ** 2; return c; };
  let order = [...Array(LANES).keys()]; for (let i = LANES - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  for (let x = -200; x < W; x++) {
    for (let t = 0; t < 2; t++) { const a = Math.floor(rand() * (LANES - 1)), m = [...order]; m[order.indexOf(a)] = a + 1; m[order.indexOf(a + 1)] = a; if (rand() < Math.exp((rough(order) - rough(m)) / 14)) order = m; }
    if (x >= 0) for (let y = 0; y < H; y++) { const i = y * W + x; outer[2 * i] = (x - W / 2) * PITCH + (PITCH - LANES * LANE) / 2 + (order[y % LANES] + .5) * LANE; outer[2 * i + 1] = (H / 2 - y - .5) * PITCH; }
  }
  let count = 0; for (const f of frames) for (let i = 0; i < n; i++) count += f[i];
  const inner = new Float32Array(count * 2), owner = new Int32Array(count), page = new Int8Array(count); let k = 0;
  frames.forEach((fr, p) => { const v = -(p + FIRST) * STEP; for (let i = 0; i < n; i++) if (fr[i]) { inner[2 * k] = outer[2 * i]; inner[2 * k + 1] = outer[2 * i + 1] + v; owner[k] = i; page[k++] = p + FIRST; } });
  return { outer, inner, owner, page, index: makeIndex(inner) };
}
// Buckets one blur wide, so a ray only has to look at the nine around it.
export function makeIndex(pts, cell = BLUR * 1.05) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const n = pts.length / 2;
  for (let i = 0; i < n; i++) { const x = pts[2 * i], y = pts[2 * i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const nx = Math.floor((x1 - x0) / cell) + 1, ny = Math.floor((y1 - y0) / cell) + 1, start = new Int32Array(nx * ny + 1), key = new Int32Array(n);
  for (let i = 0; i < n; i++) { key[i] = Math.floor((pts[2 * i + 1] - y0) / cell) * nx + Math.floor((pts[2 * i] - x0) / cell); start[key[i] + 1]++; }
  for (let i = 0; i < nx * ny; i++) start[i + 1] += start[i];
  const fill = start.slice(), items = new Int32Array(n); for (let i = 0; i < n; i++) items[fill[key[i]]++] = i;
  return { x0, y0, nx, ny, cell, start, items };
}
// How much of the sun's light passes one outer hole and one inner hole whose alignment is off by r. 1 is a perfect match.
// Worked out once by adding up points across the sun's face; the overlap of the two round holes is exact.
export const overlap = (d, r) => { const c = d / r; return c >= 1 ? 0 : (2 / Math.PI) * (Math.acos(c) - c * Math.sqrt(1 - c * c)); }; // two discs of diameter r, centres d apart
const TN = 256, REACH = BLUR / 2 + HOLE, TABLE = (() => {
  const t = new Float32Array(TN + 1); for (let k = 0; k <= TN; k++) { const off = k / TN * REACH; let s = 0, n = 0; for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) { const x = i / 20 * BLUR / 2, y = j / 20 * BLUR / 2; if (x * x + y * y > BLUR * BLUR / 4) continue; n++; s += overlap(Math.hypot(x + off, y), HOLE); } t[k] = s / n; }
  const top = t[0]; for (let k = 0; k <= TN; k++) t[k] /= top; return t;
})();
export function pass(r) { const k = r / REACH * TN; if (k >= TN) return 0; const i = k | 0; return TABLE[i] + (TABLE[i + 1] - TABLE[i]) * (k - i); }
// Light through every outer hole for a given drift. `near` gets the offset to the inner hole that lets most of it in.
export function shine(pl, su, sv, light, near) {
  const { outer, inner, index: { x0, y0, nx, ny, cell, start, items } } = pl, n = outer.length / 2; let total = 0;
  for (let i = 0; i < n; i++) {
    const x = outer[2 * i] + su, y = outer[2 * i + 1] + sv, cx = Math.floor((x - x0) / cell), cy = Math.floor((y - y0) / cell); let s = 0, best = 1e9;
    for (let b = Math.max(0, cy - 1); b <= Math.min(ny - 1, cy + 1); b++) for (let a = Math.max(0, cx - 1); a <= Math.min(nx - 1, cx + 1); a++) for (let q = start[b * nx + a], e = start[b * nx + a + 1]; q < e; q++) {
      const h = items[q], dx = inner[2 * h] - x, dy = inner[2 * h + 1] - y, r = Math.hypot(dx, dy); if (r < REACH) { s += pass(r); if (r < best) { best = r; if (near) { near[2 * i] = dx; near[2 * i + 1] = dy; } } }
    }
    light[i] = s; total += s;
  }
  return total;
}
export function build() { const frames = []; for (let f = FIRST; f <= LAST; f++) frames.push(drawFilm(f)); return { frames, ...makePlates(frames) }; }
// Every pair of holes that is letting light through right now: which outer hole, how far off, how much.
export function rays(pl, su, sv, out) {
  const { outer, inner, index: { x0, y0, nx, ny, cell, start, items } } = pl, n = outer.length / 2, max = out.pos.length / 2; let k = 0, total = 0;
  for (let i = 0; i < n; i++) {
    const x = outer[2 * i] + su, y = outer[2 * i + 1] + sv, cx = Math.floor((x - x0) / cell), cy = Math.floor((y - y0) / cell);
    for (let b = Math.max(0, cy - 1); b <= Math.min(ny - 1, cy + 1); b++) for (let a = Math.max(0, cx - 1); a <= Math.min(nx - 1, cx + 1); a++) for (let q = start[b * nx + a], e = start[b * nx + a + 1]; q < e; q++) {
      const h = items[q], dx = inner[2 * h] - x, dy = inner[2 * h + 1] - y, l = pass(Math.hypot(dx, dy));
      if (l > .004 && k < max) { out.pos[2 * k] = outer[2 * i]; out.pos[2 * k + 1] = outer[2 * i + 1]; out.off[2 * k] = dx; out.off[2 * k + 1] = dy; out.lum[k] = l; out.id && (out.id[k] = i); k++; total += l; }
    }
  }
  out.count = k; out.total = total; return out;
}
