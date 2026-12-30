// Screenshots: node tools/shot.mjs name "query" [w h] ...
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire('/opt/node-tools/')('playwright');
const root = new URL('../public/', import.meta.url).pathname, mime = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURI(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': mime[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const a = process.argv.slice(2), jobs = []; while (a.length) { const j = { name: a.shift(), q: a.shift(), w: 1280, h: 720 }; if (/^\d+$/.test(a[0])) { j.w = +a.shift(); j.h = +a.shift(); } jobs.push(j); }
fs.mkdirSync('shots', { recursive: true });
for (const j of jobs) { const p = await b.newPage({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: +(process.env.DPR || 1) }); p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && console.log(j.name, m.text().match(/ERROR:.*|> .*|^(?!THREE.WebGLProgram).{0,200}/g)?.slice(0,6).join('\n'))); p.on('pageerror', e => console.log(j.name, 'ERR', e.message, e.stack?.slice(0, 400)));
  await p.goto(`http://localhost:${srv.address().port}/?${j.q}&hold=1&dpr=${process.env.DPR || 1}`); await p.waitForFunction(() => window.noon, null, { timeout: 60000 }).catch(() => console.log('no start')); await p.waitForTimeout(700); const ms = await p.evaluate(() => { const t = performance.now(); noon.render(); noon.render(); return performance.now() - t; }).catch(e => console.log(e.message)); await p.waitForTimeout(200); await p.screenshot({ path: `shots/${j.name}.png` }); console.log(j.name, Math.round(ms) + ' ms'); await p.close(); }
await b.close(); srv.close();
