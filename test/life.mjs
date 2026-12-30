// Lives through thirty days on the island and checks that something happens on each, and that nothing silly does.
import fs from 'fs'; import { Words } from '../public/js/words.js'; import { setup, genomeOf } from '../public/js/genome.js'; import * as L from '../public/js/life.js';
const D = new URL('../public/data/', import.meta.url), b = fs.readFileSync(new URL('words.bin', D)); setup(new Words(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), fs.readFileSync(new URL('looks.txt', D), 'utf8'));
const told = fs.readFileSync(new URL('cards.txt', D), 'utf8').split('\n').filter(l => l && l[0] !== '#').map(l => l.split(' | ')); let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const quiet = process.argv[2] !== '-v'; let totals = {}, days = 0, dull = 0, firstKid = [], pops = [];
for (let run = 0; run < 12; run++) {
  let now = new Date(2026, 11, 30, 19, 0).getTime(); const s = L.fresh(now); s.seed = run * 7919 + 1; let k = run * 31, kid = 0;
  for (let d = 1; d <= 30; d++) {
    const news = L.arrive(s, now); s.seen = now; if (d > 1) { days++; if (!news.length) dull++; } for (const e of news) totals[e.kind] = (totals[e.kind] || 0) + 1;
    ok(news.length <= 4, 'too much news'); ok(L.awake(s).length <= L.AWAKE + 1, 'crowded: ' + L.awake(s).length); ok(d === 1 ? s.eggs === 3 : s.eggs === 1, `eggs on day ${d}: ${s.eggs}`); ok(L.dayNo(s, now) === d, 'day number');
    if (!run && !quiet && [1, 2, 3, 5, 10, 20, 30].includes(d)) console.log(`day ${d}: ${L.awake(s).length} awake, ${s.all.filter(c => c.rooted).length} rooted, nest ${s.nest.length}, wish ${s.wish?.w} |`, news.map(e => `${L.get(s, e.a)?.name || '(new)'} ${e.what}${e.b ? ' / ' + (L.get(s, e.b)?.name || '?') : ''}`).join('; '));
    while (s.eggs > 0) { const c = told[k++ * 13 % told.length]; s.eggs--; L.add(s, { at: now, day: L.dayKey(now), text: c[0], g: genomeOf(c[0]), name: c[1], loves: c[5] }); }
    for (const c of s.all) if (!c.name) c.name = 'Kid' + c.id; if (!kid && s.all.some(c => c.parents)) kid = d;
    now += L.DAY + (d % 3 - 1) * 2 * L.HOUR;
  }
  firstKid.push(kid); pops.push(s.all.length); ok(JSON.stringify(s).length < 200000, 'save too big'); ok(!s.all.some(c => c.parents && c.parents[0] === c.parents[1]), 'self parent');
}
console.log({ totals, dullDays: `${dull}/${days}`, firstKid, pops }); ok(dull / days < 0.05, 'too many dull days'); ok(firstKid.filter(x => x && x < 11).length >= 9, 'children should come within ten days');
console.log(bad ? bad + ' failures' : 'life test passed'); process.exit(bad ? 1 : 0);
