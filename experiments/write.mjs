// Experiment 1: can this model write working little programs? node write.mjs <outdir>
import fs from 'fs'; import { ask, html, RULES, W } from './lib.mjs'; import { check, launch } from './vital.mjs';
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true }); const b = await launch(), rows = [], q = [...W];
await Promise.all([0, 1].map(async () => { for (let w; w = q.shift();) {
  const m = [{ role: 'system', content: 'You write one complete, small, beautiful web page. ' + RULES }, { role: 'user', content: `Make this: ${w[1]}.` }], row = { wish: w[0], tries: [] };
  for (let k = 0; k < 3; k++) { const r = await ask(m), h = html(r.s), f = `${out}/${w[0]}-${k}.html`; fs.writeFileSync(f, h); const v = await check(b, f, f.replace('.html', '')); row.tries.push({ ok: v.ok, n: r.n, secs: Math.round(r.secs), errors: v.errors, responds: v.responds }); if (v.ok) break;
    m.splice(2); m.push({ role: 'assistant', content: h }, { role: 'user', content: v.errors?.length ? `It breaks: ${v.errors.join('; ')}. Send the whole page again, fixed.` : 'It opens, but nothing changes when I touch it. Send the whole page again, fixed.' }); }
  rows.push(row); console.log(JSON.stringify(row)); fs.writeFileSync(out + '/report.json', JSON.stringify(rows, null, 1)); } }));
await b.close();
