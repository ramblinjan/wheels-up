// What reaches the floor at a list of moments, as a picture: node tools/light.mjs out.pgm 2027-03-20T12:00 +5 +10 ...
import fs from 'fs'; import { build, shine, shiftOf, pageOf } from '../public/js/plates.js'; import { W, H } from '../public/js/film.js'; import { jd, sunFrom, transit } from '../public/js/astro.js';
let t = Date.now(); const pl = build(); console.log('build ms', Date.now() - t, 'outer', pl.outer.length / 2, 'inner', pl.inner.length / 2);
const [out, date, ...mins] = process.argv.slice(2), noon = transit(jd(Date.parse(date + 'Z') + 7 * 36e5)), list = mins.length ? mins.map(Number) : [0], S = 3, cols = 3, rows = Math.ceil(list.length / cols), w = cols * (W + 4) * S, h = rows * (H + 4) * S, img = Buffer.alloc(w * h, 60), L = new Float32Array(W * H);
list.forEach((m, n) => { const o = sunFrom(noon + m / 1440); t = performance.now(); const tot = shine(pl, ...shiftOf(o), L); const ms = performance.now() - t; const f = Math.round(pageOf(o.dec)), fr = pl.frames[f + 56]; let good = 0, bad = 0, g = 0, b = 0; for (let i = 0; i < W * H; i++) fr[i] ? (good += L[i], g++) : (bad += L[i], b++);
  console.log(`${m} min  dec ${o.dec.toFixed(2)} page ${pageOf(o.dec).toFixed(2)}  lit ${(good / g).toFixed(3)}  dark ${(bad / b).toFixed(4)}  ${ms.toFixed(1)} ms`);
  const ox = (n % cols) * (W + 4), oy = Math.floor(n / cols) * (H + 4); for (let y = 0; y < H * S; y++) for (let x = 0; x < W * S; x++) img[(oy * S + y) * w + ox * S + x] = Math.min(255, 12 + 243 * L[(y / S | 0) * W + (x / S | 0)]); });
fs.writeFileSync(out, Buffer.concat([Buffer.from(`P5 ${w} ${h} 255\n`), img]));
