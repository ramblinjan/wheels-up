// The ten body plans. Units: a body is about 1 high, faces +z, stands on y = 0.
import { rng } from './util.js';
import { smin, sph, ell, cap, rbox } from './mesher.js';
export function shapeOf(g) {
  const r = rng(g.seed), w = r.range(0.9, 1.12), h = r.range(0.92, 1.12); let f, H, R, box, faceY, long = false;
  const upright = g.cover === 'paper';
  switch (g.shape) {
    case 'ball': R = 0.5 * w; H = 1.0; f = (x, y, z) => ell(x, y - 0.5, z, R, 0.5, R); faceY = 0.56; break;
    case 'drop': { const t = r.range(0.2, 0.29), up = 0.86 * h; R = 0.46 * w; H = up + t; f = (x, y, z) => smin(ell(x, y - 0.42, z, R, 0.42, R * 0.95), sph(x, y - up, z - 0.02, t), 0.42); faceY = 0.62; break; }
    case 'lump': {
      const b = []; for (let i = 0; i < 4; i++) { const a = i * 1.7 + r() * 1.2; b.push([Math.cos(a) * 0.24 * w, 0.32 + i * 0.13 * h, Math.sin(a) * 0.2, r.range(0.3, 0.36)]); }
      R = 0.56; H = 1.02; f = (x, y, z) => { let d = ell(x, y - 0.4, z, 0.46 * w, 0.4, 0.44); for (const s of b) d = smin(d, sph(x - s[0], y - s[1], z - s[2], s[3]), 0.2); return d; }; faceY = 0.55; break;
    }
    case 'loaf': R = 0.38 * w; H = 0.82; long = true; f = (x, y, z) => smin(cap(x, y, z, 0, 0.36, -0.36, 0, 0.36, 0.26, 0.34 * w), sph(x, y - 0.5, z - 0.3, 0.32), 0.25); box = [-0.6, -0.1, -0.95, 0.6, 1.05, 0.85]; faceY = 0.52; break;
    case 'tall': R = 0.32 * w; H = 1.5 * h; f = (x, y, z) => smin(cap(x, y, z, 0, 0.32, 0, 0, H - 0.5, 0, 0.32 * w, 0.2), sph(x, y - H + 0.3, z - 0.03, 0.3), 0.2); faceY = H - 0.3; break;
    case 'flat':
      if (upright) { R = 0.42; H = 1.0 * h; f = (x, y, z) => rbox(x, y - H / 2, z, 0.42 * w, H / 2, 0.09, 0.05); faceY = 0.62; }
      else { R = 0.56 * w; H = 0.52; f = (x, y, z) => smin(ell(x, y - 0.24, z, R, 0.25, 0.5), sph(x, y - 0.3, z - 0.34, 0.24), 0.2); faceY = 0.34; } break;
    case 'long': {
      long = true; const n = 5; H = 0.72; R = 0.3; f = (x, y, z) => { let d = sph(x, y - 0.42, z - 0.62, 0.3); for (let i = 1; i <= n; i++) d = smin(d, sph(x, y - 0.27, z - 0.62 + i * 0.3, 0.27 * w - i * 0.022), 0.14); return d; };
      box = [-0.5, -0.1, -1.25, 0.5, 0.95, 1.1]; faceY = 0.48; break;
    }
    case 'box': R = 0.44 * w; H = 0.88 * h; { const c = r.range(0.06, 0.15); f = (x, y, z) => rbox(x, y - H / 2, z, R, H / 2, 0.36, c); } faceY = 0.56; break;
    case 'star': {
      const n = 5 + r.int(3), a0 = Math.PI / 2, p = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.2832; p.push([Math.cos(a) * 0.52, 0.56 + Math.sin(a) * 0.52]); }
      R = 0.4; H = 1.1; f = (x, y, z) => { let d = ell(x, y - 0.56, z, 0.38 * w, 0.38, 0.3); for (const q of p) d = smin(d, cap(x, y, z, q[0] * 0.4, 0.56 + (q[1] - 0.56) * 0.4, 0, q[0], q[1], 0, 0.2, 0.06), 0.12); return d; }; faceY = 0.58; break;
    }
    default: R = 0.4 * w; H = 1.45 * h; f = (x, y, z) => smin(cap(x, y, z, 0, 0.16, 0, 0, H - 0.2, 0, 0.36 * w, 0.22), rbox(x, y - 0.1, z, 0.42 * w, 0.12, 0.4, 0.1), 0.18); faceY = H - 0.42;
  }
  if (g.cover === 'cloud') { const p = f, o = r() * 9; f = (x, y, z) => p(x, y, z) - 0.05 * (Math.sin(x * 9 + o) * Math.sin(y * 9 + o) * Math.sin(z * 9) + 0.4); }
  if (g.cover === 'stone') { const p = f, o = r() * 9; f = (x, y, z) => p(x, y, z) + 0.035 * Math.sin(x * 7 + o + y * 3) * Math.sin(y * 8 + o) * Math.sin(z * 7 + o); }
  box = box || [-0.72, -0.12, -0.72, 0.72, H + 0.2, 0.72];
  const front = (x, y) => { let z = 1.1; for (let i = 0; i < 48; i++) { const d = f(x, y, z); if (d < 0.003) return z; z -= Math.max(d * 0.8, 0.004); if (z < -0.6) return 0; } return z; };
  const side = (y, sx) => { let x = 1 * sx; for (let i = 0; i < 48; i++) { const d = f(x, y, 0); if (d < 0.003) return x; x -= sx * Math.max(d * 0.8, 0.004); if (x * sx < 0) return 0; } return x; };
  const top = (x = 0, z = 0) => { let y = 2.2; for (let i = 0; i < 60; i++) { const d = f(x, y, z); if (d < 0.003) return y; y -= Math.max(d * 0.8, 0.004); if (y < 0) return 0; } return y; };
  const back = y => { let z = -1.4; for (let i = 0; i < 60; i++) { const d = f(0, y, z); if (d < 0.003) return z; z += Math.max(d * 0.8, 0.004); if (z > 0) return 0; } return z; };
  return { f, H, R, box, faceY, long, front, side, top, back };
}
