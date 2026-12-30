// I can't hear it, so I measure it: twenty seconds round noon, twenty of the year, twenty of moonlight, rendered offline.
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire('/opt/node-tools/')('playwright'), root = new URL('../public/', import.meta.url).pathname;
const srv = http.createServer((q, r) => fs.readFile(path.join(root, q.url), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': q.url.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(d || ''); })).listen(0);
const b = await chromium.launch(), p = await b.newPage(); await p.goto(`http://localhost:${srv.address().port}/style.css`).catch(() => {}); p.on('pageerror', e => console.log(e.message));
const res = await p.evaluate(async () => {
  const { makeSound } = await import('/js/sound.js'), { build, rays, shiftOf, pageOf } = await import('/js/plates.js'), { sunFrom, transit, jd } = await import('/js/astro.js'); const pl = build(), n = transit(jd(Date.UTC(2027, 2, 21, 19))), out = {};
  for (const [name, at] of [['day', t => ({ j: n + (t - 12) * 1.15 / 1440 })], ['year', t => ({ j: n + t * 365 / 84, noon: true })], ['stars', t => ({ j: n - .12 + t * 9 / 1440 })]]) {
    const len = 20, sr = 44100, c = new OfflineAudioContext(2, len * sr, sr), s = makeSound(c); s.setup(); s.start(); const buf = { pos: new Float32Array(18e3), off: new Float32Array(18e3), lum: new Float32Array(9e3), id: new Int32Array(9e3) };
    for (let t = .1; t < len; t += .05) c.suspend(t).then(() => { const q = at(t), src = sunFrom(q.j); if (q.noon) src.H = 0; rays(pl, ...shiftOf(src), buf); s.frame({ noon: q.noon, src, body: 'sun', alt: 50, page: pageOf(src.dec), view: 'floor' }, buf, .05, t); c.resume(); });
    const a = await c.startRendering(), d = a.getChannelData(0), e = a.getChannelData(1), lv = []; let peak = 0; for (let k = 0; k < len; k += 2) { let r = 0; for (let i = k * sr; i < (k + 2) * sr; i++) { r += d[i] ** 2 + e[i] ** 2; peak = Math.max(peak, Math.abs(d[i]), Math.abs(e[i])); } lv.push(Math.round(10 * Math.log10(r / (4 * sr) + 1e-12))); } out[name] = { peak: +peak.toFixed(2), 'dB every 2 s': lv.join(' ') };
  } return out; });
console.log(res); await b.close(); srv.close(); const bad = Object.values(res).some(r => r.peak > .99 || r.peak < .05); if (bad) console.log('FAIL'); process.exit(bad ? 1 : 0);
