// Turns a distance function into a smooth mesh (naive surface nets).
import * as T from '../vendor/three.js';
export function mesh(f, box, step) {
  const [x0, y0, z0, x1, y1, z1] = box, nx = Math.ceil((x1 - x0) / step) + 1, ny = Math.ceil((y1 - y0) / step) + 1, nz = Math.ceil((z1 - z0) / step) + 1;
  const v = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  let q = 0;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[q++] = f(x0 + i * step, y0 + j * step, z0 + k * step);
  const sx = 1, sy = nx, sz = nx * ny, C = [0, sx, sy, sx + sy, sz, sz + sx, sz + sy, sz + sx + sy];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + j * sy + k * sz; let m = 0;
    for (let c = 0; c < 8; c++) if (v[o + C[c]] < 0) m++;
    if (!m || m === 8) continue;
    let a = 0, b = 0, c = 0, n = 0;
    for (const [p, r] of E) {
      const u = v[o + C[p]], w = v[o + C[r]]; if ((u < 0) === (w < 0)) continue;
      const t = u / (u - w); n++;
      a += (p & 1) + ((r & 1) - (p & 1)) * t; b += (p >> 1 & 1) + ((r >> 1 & 1) - (p >> 1 & 1)) * t; c += (p >> 2) + ((r >> 2) - (p >> 2)) * t;
    }
    id[o] = pos.length / 3; pos.push(x0 + (i + a / n) * step, y0 + (j + b / n) * step, z0 + (k + c / n) * step);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = i + j * sy + k * sz, s = v[o] < 0;
    if (s !== v[o + sx] < 0) quad(id[o - sy - sz], id[o - sz], id[o], id[o - sy], !s);
    if (s !== v[o + sy] < 0) quad(id[o - sx - sz], id[o - sx], id[o], id[o - sz], !s);
    if (s !== v[o + sz] < 0) quad(id[o - sx - sy], id[o - sy], id[o], id[o - sx], !s);
  }
  const nor = new Float32Array(pos.length), e = step * 0.5;
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]];
    let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(a, b, c) || 1;
    nor[i] = a / l; nor[i + 1] = b / l; nor[i + 2] = c / l;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const sph = (x, y, z, r) => Math.hypot(x, y, z) - r;
export const ell = (x, y, z, a, b, c) => { const k = Math.hypot(x / a, y / b, z / c), l = Math.hypot(x / a / a, y / b / b, z / c / c); return l < 1e-9 ? -Math.min(a, b, c) : k * (k - 1) / l; };
export const cap = (x, y, z, ax, ay, az, bx, by, bz, r, r2 = r) => { const dx = bx - ax, dy = by - ay, dz = bz - az, px = x - ax, py = y - ay, pz = z - az; const t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz))); return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - (r + (r2 - r) * t); };
export const rbox = (x, y, z, a, b, c, r) => { const p = Math.abs(x) - a + r, q = Math.abs(y) - b + r, s = Math.abs(z) - c + r; return Math.hypot(Math.max(p, 0), Math.max(q, 0), Math.max(s, 0)) + Math.min(Math.max(p, q, s), 0) - r; };
