// The pictures: 113 one-bit frames, 160 x 64. One rule: the house and the aeroplane are the same planks.
// Every plank keeps its exact length in every frame. Nothing is added, nothing is thrown away.
import { drawText, textWidth } from './font.js';
import { lineAt, FIRST, LAST } from './story.js';
export const W = 160, H = 64, PIC = 44;

const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (f, a, b) => ease((f - a) / (b - a));
function rnd(n) { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }

// [length, house pose, plane pose, when it moves]. A pose is [centre x, height above ground, angle in degrees].
// House stands around x = 0. Plane is drawn around its own origin, wheels on the ground.
const P = [
  // outer walls become wing struts, the roof becomes the wings
  [16, [-22, 8, 90], [-7, 19, 82], 2], [16, [22, 8, 90], [7, 19, 82], 5],
  [27, [-11.2, 23.5, 34], [0, 28, 5], -6], [27, [11.2, 23.5, -34], [-1, 10.5, 5], -10],
  // the floor and ceiling become the fuselage
  [22, [-11, 16, 0], [-7, 16, -1], -2], [22, [11, 16, 0], [-28, 15, 4], 0],
  [22, [-11, 0, 0], [-7, 8.5, -3], 8], [22, [11, 0, 0], [-28, 11, -12], 10],
  // boards become the bracing
  [8, [-16, 12, 0], [4, 12, 90], -14], [8, [-16, 8, 0], [-3, 12, 60], -13], [8, [-16, 4, 0], [-10, 12, -60], -12],
  [7, [16, 12, 0], [-17, 12, 70], -9], [6, [17, 8, 0], [-24, 13, -60], -8], [5, [17, 4, 0], [-31, 13.5, 75], -7],
  // the door becomes the tail
  [11, [-4, 5.5, 90], [-39, 19, 62], -22], [11, [4, 5.5, 90], [-42, 15, 0], -20], [8, [0, 11, 0], [-36, 20, 100], -18],
  // the window becomes the propeller, with a little engine behind it
  [6, [12, 10.5, 90], [12.5, 13, 90], 9], [6, [12, 10.5, 0], [12.5, 13, 0], 10],
  // the chimney becomes the undercarriage
  [6, [11, 29, 90], [4, 5.5, 65], 3], [6, [15, 27, 90], [-3, 5.5, 115], 4], [4, [13, 32, 0], [7, 16.5, 40], 6],
];
const WHEELS = [[3, [-29, 3], [6, 3], 6], [3, [-34, 3], [-6, 3], 7], [1.5, [29, 1.5], [-42, 8], 8]];

export function drawFilm(f) {
  const px = new Uint8Array(W * H);
  let clip = PIC;
  const set = (x, y) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < clip) px[y * W + x] = 1; };
  const clr = (x, y) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < clip) px[y * W + x] = 0; };
  const line = (x0, y0, x1, y1, put = set) => { const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) put(lerp(x0, x1, i / n), lerp(y0, y1, i / n)); };
  const ring = (x, y, r) => { const n = Math.ceil(r * 8) + 4; for (let i = 0; i < n; i++) set(x + r * Math.cos(i / n * 6.2832), y + r * Math.sin(i / n * 6.2832)); };

  // camera: where the ground is, and where the subject is
  const run = f <= 19 ? 0 : (f - 19) ** 2 * 1.35;                    // distance rolled and flown
  const alt = f <= 27 ? 0 : 1.15 * (f - 27) ** 1.62;                 // height of the aeroplane
  const under = f < -44 ? 95 * ease((-44 - f) / 7.5) : 0;                       // the view sinks into the earth
  const follow = ramp(f, 14, 26);
  const planeX = 121 + run, camX = lerp(0, planeX - 88, follow);
  const camY = Math.max(0, alt - lerp(0, 12, ramp(f, 27, 36)));
  const sx = x => x - camX, sy = h => 41 - h + camY - under;

  // ground, road, and what stands on it
  const gy = sy(0);
  if (gy < PIC && gy >= 0) for (let x = 0; x < W; x++) { const wx = x + Math.round(camX); if (f > 21 ? wx % 9 < 6 : true) set(x, gy); }
  for (let i = -2; i < 60; i++) {                                    // saguaros and stones, further back when higher
    const wx = i * 47 + rnd(i) * 30 - 20, x = sx(wx), h = 5 + rnd(i + 9) * 6;
    if (wx > 5 && wx < 165 || gy > PIC + 12) continue;
    line(x, sy(0), x, sy(h)); if (h > 7) { line(x + 2, sy(h * .45), x + 2, sy(h * .8)); set(x + 1, sy(h * .45)); } else { line(x - 2, sy(h * .4), x - 2, sy(h * .7)); set(x - 1, sy(h * .4)); }
  }
  // the land from above
  if (camY > 6 && f < 47) {
    const s = 1 / (1 + (f - 32) * .22), base = 43;
    for (let k = 0; k < 3; k++) { const y = base - k * 4 * s - 1; for (let x = 0; x < W; x += 1) { const wx = x + camX * (.5 - k * .13); const hill = Math.sin(wx * .045 + k * 2) * 3 + Math.sin(wx * .11 + k) * 1.3; if (k === 2 || (x + k) % (3 + k) === 0) set(x, Math.min(43, y - hill - k * 2)); } }
  }
  // her shadow, running to keep up
  if (f >= 28 && f <= 34) { const X = 76 - (f - 28) * 1.5 + (f & 1), Y = 41; for (let x = -3; x <= 3; x++) for (let y = -3; y <= 1; y++) clr(X + x, Y + y); line(X - 3, Y, X + 3, Y); line(X, Y - 1, X + 1, Y - 1); set(X - 3, Y - 1); set(X + 1, Y + 1); set(X - 1, Y + 1); }
  // the sun, met at the top
  if (f > 30 && f <= 44) { const r = lerp(3, 9, ramp(f, 30, 44)); const x = 132, y = lerp(-8, 13, ramp(f, 30, 42)); ring(x, y, r); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + f * .05; line(x + (r + 2) * Math.cos(a), y + (r + 2) * Math.sin(a), x + (r + 4) * Math.cos(a), y + (r + 4) * Math.sin(a)); } }

  // planks
  const shake = f > 21 && f < 27 ? (f & 1 ? .6 : -.4) : 0;
  const pitch = lerp(0, 9, ramp(f, 25, 30)) * (1 - ramp(f, 38, 44));
  const hx = 48, spin = f > 13;
  const asleep = f < -46, awake = f > 47;
  const herX = f < -25 ? hx + 30 + Math.sin((f + 25) * .32) * 9 : f < 14 ? lerp(hx + 30, 98, .5 - .5 * Math.cos((f + 25) / 5 * 2.4)) : lerp(98, 112, (f - 14) / 4);
  const place = (pose, isPlane) => {
    let [x, h, a = 0] = pose;
    if (!isPlane) return [hx + x, h, a];
    const r = pitch * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return [planeX + x * c - h * s, alt + x * s + h * c + shake, a + pitch];
  };
  if (!awake) for (const [len, a, b, when] of P) {
    const t = ramp(f, when - 2.5, when + 3.5), A = place(a), B = place(b, true);
    const hop = Math.sin(t * Math.PI) * 9;
    let x = lerp(A[0], B[0], t), h = lerp(A[1], B[1], t) + hop, ang = lerp(A[2], B[2], t) * Math.PI / 180;
    if (when <= -18) { // the door: off its frame, into her hands, on to the tail
      const c = [herX + a[0], a[1] + 10.5, a[2]], p = ramp(f, -26, -23.5), q = ramp(f, -20.5, -17), m = (i, s) => lerp(lerp(A[i], c[i], p), B[i], q) + s;
      x = m(0, 0); h = m(1, Math.sin(q * Math.PI) * 6); ang = m(2, 0) * Math.PI / 180;
    }
    if (spin && len === 6 && when > 8) {                             // the propeller, once it turns
      const w = place([13, 13, 0], true), q = f * 1.1 + when; line(sx(w[0]), sy(w[1] - 5 * Math.cos(q)), sx(w[0]), sy(w[1] + 5 * Math.cos(q))); continue;
    }
    const dx = Math.cos(ang) * (len - 1) / 2, dy = Math.sin(ang) * (len - 1) / 2;
    line(sx(x - dx), sy(h - dy), sx(x + dx), sy(h + dy));
  }
  if (!awake) for (const [r, a, b, when] of WHEELS) {
    const t = ramp(f, when - 3, when + 3), A = place(a), B = place(b, true);
    const lift = f === 26 || f === 27 || f === 28 ? (r === 3 && b[0] > 0 ? 2 : 0) : 0;
    const x = lerp(A[0], B[0], t), h = lerp(A[1], B[1], t) + lift; ring(sx(x), sy(h), r); if (r > 2) set(sx(x), sy(h));
  }

  // lamp and smoke
  const home = 1 - ramp(f, -30, -16);
  if (home > .3 && f >= -47) {
    const x = sx(hx + 12), y = sy(10.5); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if ((i + j) & 1 || f < -40) set(x + i, y + j);
    line(sx(hx + 9), sy(7.5), sx(hx + 15), sy(7.5)); line(sx(hx + 9), sy(13.5), sx(hx + 15), sy(13.5)); line(sx(hx + 9), sy(7.5), sx(hx + 9), sy(13.5)); line(sx(hx + 15), sy(7.5), sx(hx + 15), sy(13.5));
    for (let i = 0; i < 5; i++) { const u = ((i / 5 + f * .13) % 1 + 1) % 1; if (u < home) ring(sx(hx + 13 + Math.sin(u * 5 + f * .2) * 3 + u * 8), sy(33 + u * 9), .6 + u * 1.4); }
  }

  // her
  const person = (x, h, phase, arms, sit) => {
    const X = sx(x), Y = sy(h); ring(X, Y - 9, 1.2); set(X, Y - 9);
    if (sit) { line(X, Y - 7, X, Y - 4); return; }
    line(X, Y - 7, X, Y - 4);
    const s = Math.sin(phase) * 2.2; line(X, Y - 4, X + s, Y - 1); line(X, Y - 4, X - s, Y - 1);
    if (arms === 'up') { line(X, Y - 6, X - 3, Y - 10); line(X, Y - 6, X + 3, Y - 10); } else { line(X, Y - 6, X + 2, Y - 4); line(X, Y - 6, X - 2, Y - 4); }
  };
  if (!asleep && !awake) {
    if (f < -44) person(hx - 0, 0, 1);
    else if (f < -25) person(herX, 0, f * 1.3);
    else if (f >= -16 && f <= -13) { const X = 98, Y = sy(1.5); ring(X, Y - .5, 1.2); line(X + 2, Y, X + 9, Y); line(X + 5, Y - 1, X + 6, Y - 1); const z = f & 1; line(X - 1, Y - 6 - z, X + 1, Y - 6 - z); set(X, Y - 5 - z); line(X - 1, Y - 4 - z, X + 1, Y - 4 - z); }
    else if (f < 18) person(herX, 0, f * 1.4, f < 14 ? 'up' : '');
    else { const s = place([0, 16.5], true); const X = sx(s[0]), Y = sy(s[1]); ring(X, Y - 3, 1.2); set(X, Y - 3); set(X, Y - 1); line(X - 1, Y - 4, X - 5, Y - 4 + (f & 1)); }
  }
  // neighbours
  if (f > -15 && f < -5) for (let i = 0; i < 3; i++) person(144 + i * 6 + (i & 1), 0, .7 + i);
  // the bird
  const bird = (X, Y, flap) => { set(X, Y); set(X + 1, Y); line(X, Y, X - 3, Y + (flap ? -2 : 1)); line(X + 1, Y, X + 4, Y + (flap ? -2 : 1)); };
  const perched = (X, Y) => { line(X - 1, Y, X + 2, Y); line(X, Y - 1, X + 2, Y - 1); set(X + 2, Y - 2); set(X + 3, Y - 2); set(X - 2, Y + 1); };
  if (f > -36 && f < -29) { const u = (f + 36) / 7; bird(lerp(150, hx + 19, u), lerp(6, 24, u), f & 1); }
  else if (f >= -29 && f <= -23) perched(hx + 17, sy(9));
  else if (f > -23 && f < -17) { const u = (f + 23) / 6; bird(lerp(hx + 19, 152, u), lerp(24, 4, u), f & 1); }
  else if (f > 7 && f < 11) { const u = (f - 7) / 4; bird(lerp(20, 110, u), lerp(2, 9, u), f & 1); }
  else if (f >= 11 && f <= 14) perched(sx(planeX - 1), sy(30));
  else if (f > 28 && f < 45) bird(46 + Math.sin(f * .5) * 5, 14 + Math.cos(f * .4) * 4, f & 1);

  // night in the open
  if (f >= -17 && f <= -11) for (let i = 0; i < 14; i++) set(rnd(i + 40) * W, rnd(i + 70) * 11);

  // below: the earth remembers an aeroplane
  if (f < -44) {
    const g = sy(0);
    for (let i = 0; i < 90; i++) { const x = rnd(i) * W, y = g + 3 + rnd(i + 200) * 95; if (rnd(i + 5) > .3) set(x, y); else line(x, y, x + 2, y); }
    for (let i = 0; i < 9; i++) { const x = 38 + i * 9, y = g + 8 + rnd(i + 31) * 14; line(x, y, x + 1, y + 3); line(x - 1, y, x + 1, y); }
    const cy = g + 78, cx = 84, r = -.12;
    const R = (x, y) => [cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)];
    const L = (a, b, c, d) => { const p = R(a, -b), q = R(c, -d); line(p[0], p[1], q[0], q[1]); };
    const C = (a, b, q) => { const p = R(a, -b); ring(p[0], p[1], q); };
    for (let y = cy - 24; y < cy + 14; y++) for (let x = cx - 52; x < cx + 26; x++) if (((x - cx + 12) / 40) ** 2 + ((y - cy + 5) / 19) ** 2 < 1) clr(x, y);
    L(-40, 0, 14, 2); L(-40, 3, 14, 10); L(14, 2, 14, 10); L(-15, 18, 12, 20); L(-14, 0, 13, 2); L(-10, 0, -10, 18); L(8, 2, 8, 20); L(-40, 0, -45, 11); L(-45, 11, -38, 11); L(-38, 11, -34, 4);
    L(-30, 1, -24, 5); L(-24, 5, -18, 1); L(-18, 1, -12, 6); C(6, -4, 3); C(-6, -4, 3); L(16, 1, 16, 12);
    if (f < -52) { drawText('Z', cx + 24, cy - 26, set); if (f < -53) drawText('Z', cx + 32, cy - 33, set); }
  }
  // above: somebody left a lamp on
  if (f > 44) {
    const up = (f - 44) / 7;
    for (let i = 0; i < 46; i++) { const x = (rnd(i + 3) * W - (f - 44) * (1 + rnd(i) * 2) + 400) % W, y = rnd(i + 90) * 40; set(x, y); if (i % 9 === 0) { set(x + 1, y); set(x - 1, y); set(x, y + 1); set(x, y - 1); } }
    const cy = lerp(76, 38, ease(up)), cx = 84;
    for (let x = cx - 62; x <= cx + 62; x++) { const b = Math.abs(((x - cx + 62) % 21) - 10) * .32; for (let y = cy - 3 + b; y < PIC; y++) clr(x, y); set(x, cy + b - 1); }
    for (let y = cy - 34; y < cy; y++) for (let x = cx - 24; x < cx + 25; x++) if (y > cy - 17 || Math.abs(x - cx) < (y - cy + 34) * 1.4) clr(x, y);
    const L = (a, b, c, d) => line(cx + a, cy - b, cx + c, cy - d);
    L(-22, 0, -22, 16); L(22, 0, 22, 16); L(-24, 15, 0, 31); L(24, 15, 0, 31); L(-22, 16, 22, 16); L(-22, 0, 22, 0); L(-4, 0, -4, 11); L(4, 0, 4, 11); L(-4, 11, 4, 11);
    for (let i = 9; i <= 15; i++) for (let j = 7; j <= 13; j++) set(cx + i, cy - j); L(12, 8, 12, 12, clr); for (let i = 0; i < 7; i++) { clr(cx + 12, cy - 7 - i); clr(cx + 9 + i, cy - 10); }
    for (let i = 0; i < 5; i++) { const a = -.5 + i * .25; line(cx + 25 + 2 * Math.cos(a), cy - 10 + 4 * Math.sin(a), cx + 32 * 1 + 2 * Math.cos(a), cy - 10 + 12 * Math.sin(a)); }
    if (f < 52) { const X = 30 - (f - 45) * 0, Y = 18; line(X - 9, Y, X + 6, Y); line(X - 9, Y, X - 11, Y - 3); line(X - 3, Y - 4, X + 4, Y - 3); line(X - 3, Y + 1, X + 4, Y + 2); line(X, Y - 4, X, Y + 1); line(X + 7, Y - 2 + (f & 1), X + 7, Y + 2); set(X - 1, Y - 2); }
  }

  // words
  clip = H;
  const [, a, b] = lineAt(f);
  drawText(a, Math.round((W - textWidth(a)) / 2), 47, set); drawText(b, Math.round((W - textWidth(b)) / 2), 57, set);
  return px;
}
export function allFrames() { const r = []; for (let f = FIRST; f <= LAST; f++) r.push(drawFilm(f)); return r; }
