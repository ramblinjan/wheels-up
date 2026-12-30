// Is a made thing alive? node vital.mjs <dir>  — loads every .html, pokes it like an impatient stranger, writes report.json and shots
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
let pw; try { pw = createRequire('/opt/node-tools/')('playwright'); } catch { pw = createRequire(import.meta.url)('playwright-core'); }
export const launch = () => pw.chromium.launch(process.env.CI ? { channel: 'chrome' } : {}); const dir = process.argv[2];
export const KIT = `window.mem=window.mem||{};window.mind=async p=>{await new Promise(r=>setTimeout(r,60));return "A small answer about "+String(p).slice(0,40)};window.day=3;window.__e=[];addEventListener('error',e=>__e.push(e.message));addEventListener('unhandledrejection',e=>__e.push('promise '+e.reason));window.alert=window.prompt=window.confirm=()=>null;`;
const hash = b => { let h = 0; for (let i = 0; i < b.length; i += 7) h = (h * 31 + b[i]) | 0; return h; };
export async function check(b, file, shot) {
  const p = await b.newPage({ viewport: { width: 480, height: 640 } }), r = { file: path.basename(file) }; await p.addInitScript(KIT);
  await p.route('**/*', q => q.request().url().startsWith('file:') || q.request().url().startsWith('data:') ? q.continue() : (r.net = 1, q.abort()));
  try {
    await p.goto('file://' + path.resolve(file), { timeout: 8000 }); await p.waitForTimeout(900);
    const a = await p.screenshot({ timeout: 8000 }); if (shot) fs.writeFileSync(shot + '-0.png', a); r.size0 = a.length;
    r.text = (await p.evaluate(() => document.body.innerText)).slice(0, 300); const h0 = await p.evaluate(() => document.body.innerHTML); let changed = 0, last = hash(a);
    const see = async () => { const s = await p.screenshot({ timeout: 8000 }), h = hash(s); if (h !== last) changed++; last = h; return s; };
    await p.waitForTimeout(500); await see(); r.moves = changed; changed = 0;
    for (const s of (await p.$$('input[type=text],input:not([type]),textarea')).slice(0, 3)) await s.fill('the smell of rain').catch(() => { });
    const n = Math.min(6, (await p.$$('button')).length); r.buttons = n;
    for (let i = 0; i < n; i++) { const s = (await p.$$('button'))[i]; if (s) { await s.click({ timeout: 700, force: true }).catch(() => { }); await p.waitForTimeout(150); if (await p.evaluate(h => document.body.innerHTML !== h, h0)) r.dom = 1; } }
    for (const [x, y] of [[240, 300], [120, 420], [360, 200], [240, 500]]) { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 40, y + 20, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(90); }
    await p.keyboard.press('Space'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(400); const c = await see(); r.responds = !!(r.dom || changed); if (shot) fs.writeFileSync(shot + '-1.png', c); r.size1 = c.length;
    r.errors = [...new Set(await p.evaluate(() => window.__e))].slice(0, 4);
  } catch (e) { r.errors = ['hang ' + e.message.split('\n')[0]]; r.hang = 1; }
  await Promise.race([p.close().catch(() => { }), new Promise(q => setTimeout(q, 2000))]);
  r.ok = !r.errors?.length && r.responds && Math.max(r.size0, r.size1) > 4200; return r;
}
if (process.argv[1].endsWith('vital.mjs') && dir) {
  const b = await launch(), fs_ = fs.readdirSync(dir).filter(f => f.endsWith('.html')), out = [];
  for (let i = 0; i < fs_.length; i += 4) out.push(...await Promise.all(fs_.slice(i, i + 4).map(f => check(b, dir + '/' + f, dir + '/' + f.replace('.html', '')))));
  fs.writeFileSync(dir + '/report.json', JSON.stringify(out, null, 1)); for (const r of out) console.log(r.ok ? 'OK  ' : 'BAD ', r.file.padEnd(34), r.moves ? 'moves' : '     ', r.responds ? 'responds' : '        ', r.size1, (r.errors || []).join(' ; ').slice(0, 130)); await b.close();
}
