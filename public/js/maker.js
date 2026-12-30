// Works out two sheets of holes for your own words, dates and place. No page needed: this runs in Node too.
import { drawText, textWidth, has } from './font.js';
import { sunFrom, direction, altitude, jd } from './astro.js';
const R = Math.PI / 180, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a); return a.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const SIZES = { A4: [297, 210], A3: [420, 297], Letter: [279, 216], 'Laser bed, 600 x 300': [600, 300] };
// The instant at which clocks in `zone` show this date and time.
export function wallTime(date, time, zone) {
  const want = Date.parse(`${date}T${time}:00Z`); let t = want; for (let i = 0; i < 3; i++) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date(t)).map(x => [x.type, x.value])); t += want - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute); } return t;
}
export const clean = s => [...s.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/[♥❤]\uFE0F?/gu, '<')].filter(has).join('');
export function layout(text) { // one or two lines of letters
  const s = clean(text).trim().replace(/ +/g, ' '); if (textWidth(s) <= 66 || !s.includes(' ')) return [s];
  let best = null; for (let i = 0; i < s.length; i++) if (s[i] === ' ') { const a = s.slice(0, i), b = s.slice(i + 1), w = Math.max(textWidth(a), textWidth(b)); if (!best || w < best.w) best = { w, l: [a, b] }; } return best.l;
}
export function design({ messages, lat, lon, size = 'A4', hole = 1, thick = 3, squeeze = 1 }) {
  const site = { lat, lon }, fail = m => ({ error: m }); messages = messages.filter(m => clean(m.text).trim()); if (!messages.length) return fail('Write a message first.');
  const M = messages.map(m => { const lines = layout(m.text), sun = sunFrom(jd(m.t), site); return { ...m, lines, sun, dir: direction(sun, lat), alt: altitude(sun, lat) }; });
  for (const m of M) if (m.alt < 15) return fail(`The sun is ${m.alt < 0 ? 'down' : 'too low'} for “${m.text}” at that time. Pick one nearer the middle of the day.`);
  const gw = Math.max(...M.flatMap(m => m.lines.map(textWidth))) + 2, gh = Math.max(...M.map(m => m.lines.length)) * 9 + 1; if (gw > 84) return fail('That is too long to cut. Try up to 13 letters on each of two lines.');
  // Face the middle of all the sun positions, with the sheet's long edge level.
  let n = norm(M.reduce((a, m) => a.map((x, i) => x + m.dir[i]), [0, 0, 0])); const u = norm(cross([0, 0, 1], n)), v = cross(n, u);
  const spread = Math.max(...M.map(m => Math.acos(Math.min(1, dot(m.dir, n))) / R)); if (spread > 34) return fail('Those moments put the sun in very different parts of the sky, too far apart for one pair of sheets. Bring the times closer together.');
  const [sw, sh] = SIZES[size], margin = 14, pitch = Math.min((sw - 2 * margin - 2 * thick) / gw, 9) * squeeze, gap = Math.max(110, 150 * hole), blur = gap * .0093, reach = blur / 2 + hole, bridge = hole + .5;
  for (const m of M) { const k = dot(m.dir, n); m.shift = [-dot(m.dir, u) / k * gap, -dot(m.dir, v) / k * gap]; }
  for (let i = 0; i < M.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(M[i].shift[0] - M[j].shift[0], M[i].shift[1] - M[j].shift[1]) < reach * 1.5) return fail(`The sun is in almost the same place for “${M[j].text}” and “${M[i].text}”, so the sheets can’t tell them apart. Move one by a few minutes.`);
  const bits = M.map(m => { const b = new Uint8Array(gw * gh); const y0 = Math.floor((gh - m.lines.length * 9 + 2) / 2); m.lines.forEach((l, i) => drawText(l, Math.floor((gw - textWidth(l)) / 2), y0 + i * 9, (x, y) => { if (x >= 0 && x < gw && y >= 0 && y < gh) b[y * gw + x] = 1; })); return b; });
  // Place outer holes one at a time, choosing the spot inside each cell that upsets the fewest neighbours.
  let seed = 9; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, cell = 4, buckets = new Map(), key = (x, y) => Math.floor(x / cell) * 100003 + Math.floor(y / cell);
  const add = (map, x, y, o) => { const k = key(x, y); map.has(k) ? map.get(k).push([x, y, o]) : map.set(k, [[x, y, o]]); }, near = (map, x, y, r, fn) => { const c = Math.ceil(r / cell); for (let a = -c; a <= c; a++) for (let b = -c; b <= c; b++) { const l = map.get(key(x + a * cell, y + b * cell)); if (l) for (const q of l) { const d = Math.hypot(q[0] - x, q[1] - y); if (d < r) fn(d, q); } } };
  const inner = new Map(), dark = new Map(), outer = [], innerList = []; let leaks = 0; const used = []; for (let i = 0; i < gw * gh; i++) if (bits.some(b => b[i])) used.push(i);
  const room = pitch / 2 - hole / 2 - .3;
  for (const i of used) {
    const cx = (i % gw - (gw - 1) / 2) * pitch, cy = ((gh - 1) / 2 - Math.floor(i / gw)) * pitch; let best = null;
    for (let t = 0; t < 90; t++) { const r = t ? Math.min(1, t / 60) : 0, x = cx + (rnd() * 2 - 1) * room * r, y = cy + (rnd() * 2 - 1) * room * r; let c = Math.hypot(x - cx, y - cy) * .02;
      M.forEach((m, k) => { const X = x + m.shift[0], Y = y + m.shift[1]; if (bits[k][i]) { near(inner, X, Y, bridge, d => c += d < .02 ? 0 : 3); near(dark, X, Y, reach, d => c += 2 * (1 - d / reach) + .3); } else near(inner, X, Y, reach, d => c += 2 * (1 - d / reach) + .3); });
      if (!best || c < best.c) best = { c, x, y }; if (c < .03) break; }
    if (best.c > .3) leaks++; outer.push([best.x, best.y, i]);
    M.forEach((m, k) => { const X = best.x + m.shift[0], Y = best.y + m.shift[1]; if (bits[k][i]) { add(inner, X, Y, outer.length - 1); innerList.push([X, Y]); } else add(dark, X, Y, outer.length - 1); });
  }
  // sheet outlines, big enough for both patterns
  const ext = l => [Math.max(...l.map(p => Math.abs(p[0]))), Math.max(...l.map(p => Math.abs(p[1])))], a = ext(outer), b = ext(innerList), w = 2 * (Math.max(a[0], b[0]) + margin), h = 2 * (Math.max(a[1], b[1]) + margin);
  if ((w + 2 * thick > sw || h > sh) && squeeze > .6) return design({ messages, lat, lon, size, hole, thick, squeeze: squeeze * .95 });
  const tilt = Math.acos(n[2]) / R, bearing = ((Math.atan2(n[0], n[1]) / R) + 360) % 360;
  return { M, bits, gw, gh, outer, inner: innerList, w, h, gap, hole, blur, pitch, thick, tilt, bearing, n, u, v, lat, lon, leaks, fits: w + 2 * thick <= sw && h <= sh, size };
}
// What the sheets show at any instant. 1 is a dot at full strength.
export function preview(d, t) {
  const sun = sunFrom(jd(t), d), s = direction(sun, d.lat), k = dot(s, d.n), out = new Float32Array(d.gw * d.gh); if (s[2] < .05 || k < .3) return out; const X = -dot(s, d.u) / k * d.gap, Y = -dot(s, d.v) / k * d.gap, r = d.blur / 2 + d.hole;
  if (!d.grid) { d.grid = new Map(); for (const p of d.inner) { const q = Math.floor(p[0] / 4) * 100003 + Math.floor(p[1] / 4); d.grid.has(q) ? d.grid.get(q).push(p) : d.grid.set(q, [p]); } }
  for (const [x, y, i] of d.outer) { const px = x + X, py = y + Y; let l = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const p of d.grid.get((Math.floor(px / 4) + a) * 100003 + Math.floor(py / 4) + b) || []) { const e = Math.hypot(p[0] - px, p[1] - py) / r; if (e < 1) l += (1 - e) ** 1.5 * (1 + e); } out[i] = Math.min(1, l); } return out;
}
const n2 = x => (Math.round(x * 1000) / 1000).toString();
export function svgSheet(d, which) {
  const T = d.thick, W = d.w + 2 * T, H = d.h, tab = H * .4, cx = W / 2, cy = H / 2, pts = which === 'outer' ? d.outer : d.inner;
  const path = `M${n2(T)} 0H${n2(W - T)}V${n2(cy - tab / 2)}H${n2(W)}V${n2(cy + tab / 2)}H${n2(W - T)}V${n2(H)}H${n2(T)}V${n2(cy + tab / 2)}H0V${n2(cy - tab / 2)}H${n2(T)}Z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${n2(W)}mm" height="${n2(H)}mm" viewBox="0 0 ${n2(W)} ${n2(H)}" fill="none" stroke="#f00" stroke-width=".1"><title>NOON ${which} sheet. ${which === 'outer' ? 'Nearest the sun' : 'Nearest the table'}, this face up, this edge at the top.</title><path d="${path}"/><g>${pts.map(p => `<circle cx="${n2(cx + p[0])}" cy="${n2(cy - p[1])}" r="${n2(d.hole / 2)}"/>`).join('')}</g><text x="${n2(T + 4)}" y="7" font-family="sans-serif" font-size="4" fill="#00f" stroke="none">${which.toUpperCase()}: this face to the sun, this edge highest</text></svg>`;
}
// Two identical side pieces with slots that hold the sheets apart at the right angle.
export function svgSides(d) {
  const a = d.tilt * R, c = Math.cos(a), s = Math.sin(a), T = d.thick, tab = d.h * .4, up = 120 + d.h / 2 * s, P = (along, out) => [along * c - out * -s, -(along * s + out * c)]; // sheet slope rises to the right; sun side is up
  const slot = o => [[-tab / 2, o - T / 2], [tab / 2, o - T / 2], [tab / 2, o + T / 2], [-tab / 2, o + T / 2]].map(q => [q[0] * c - q[1] * s, -(q[0] * s + q[1] * c)]); void P;
  const S = [slot(0), slot(d.gap)], all = S.flat(), x0 = Math.min(...all.map(p => p[0])) - 14, x1 = Math.max(...all.map(p => p[0])) + 14, y0 = Math.min(...all.map(p => p[1])) - 14, y1 = up, W = x1 - x0, H = y1 - y0;
  const piece = ox => `<g transform="translate(${n2(ox - x0)} ${n2(-y0)})"><path d="M${n2(x0)} ${n2(y1)}V${n2(y0)}H${n2(x1)}V${n2(y1)}Z"/>${S.map(q => `<path d="M${q.map(p => p.map(n2).join(' ')).join('L')}Z"/>`).join('')}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${n2(2 * W + 8)}mm" height="${n2(H)}mm" viewBox="0 0 ${n2(2 * W + 8)} ${n2(H)}" fill="none" stroke="#f00" stroke-width=".1"><title>NOON side pieces. Stand them on their long straight edge.</title>${piece(0)}${piece(W + 8)}</svg>`;
}

// The sun passes every height twice a year, so each message also turns up on a second date.
export function twin(d, m) {
  let best = null; for (let k = -183; k <= 182; k++) { if (Math.abs(k) < 12) continue; for (const mins of [-32, -24, -16, -8, 0, 8, 16, 24, 32]) { const t = m.t + k * 864e5 + mins * 6e4, s = sunFrom(jd(t), d), e = Math.hypot((s.H - m.sun.H) * Math.cos(m.sun.dec * R), s.dec - m.sun.dec); if (!best || e < best.e) best = { e, t }; } }
  for (let step = 4; step >= .5; step /= 2) for (const q of [-step, step]) { const t = best.t + q * 6e4, s = sunFrom(jd(t), d), e = Math.hypot((s.H - m.sun.H) * Math.cos(m.sun.dec * R), s.dec - m.sun.dec); if (e < best.e) best = { e, t }; } return best && best.e < .6 ? best.t : null;
}
