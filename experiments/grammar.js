// A grammar of laws. The model only chooses; every choice is a rule that works and a sentence that is true.
(() => {
  const g = window.G = {}, A = window.W.api, all = k => A.all(k), first = k => A.first(k), an = s => (/^[aeiou]/.test(s) ? 'an ' : 'a ') + s, pl = s => /[^s]s$/.test(s) ? s : /(ss|sh|ch|x)$/.test(s) ? s + 'es' : /[^aeiou]y$/.test(s) ? s.slice(0, -1) + 'ies' : /person$/.test(s) ? s.replace(/person$/, 'people') : s + 's';
  const SPOT = { top: i => [60 + (i * 97) % 380, 70 + (i * 31) % 50], middle: i => [240 + ((i * 83) % 160) - 80, 300 + ((i * 47) % 80) - 40], bottom: i => [60 + (i * 113) % 380, 560 - (i * 23) % 40], anywhere: i => [50 + (i * 167) % 390, 110 + (i * 211) % 420], row: (i, n) => [240 + (i - (n - 1) / 2) * Math.min(80, 400 / n), 330], ring: (i, n) => [240 + Math.cos(i / n * 6.283) * 130, 320 + Math.sin(i / n * 6.283) * 130] };
  const WAY = { still: null, 'drifts upward': t => { t.vy += (-.45 - t.vy) * .05; t.x += Math.sin(t.age + t.id) * .25; if (t.y < -t.size) t.y = 640 + t.size; }, falls: t => { t.vy += (1 - t.vy) * .03; if (t.y > 640 + t.size) { t.y = -t.size; t.x = A.random(30, 450); } }, 'crosses slowly': t => { t.vx += ((t.id % 2 ? .6 : -.6) - t.vx) * .05; if (t.x > 480 + t.size) t.x = -t.size; if (t.x < -t.size) t.x = 480 + t.size; }, wanders: t => { t.vx += Math.sin(t.age * .7 + t.id * 2) * .02; t.vy += Math.cos(t.age * .6 + t.id * 3) * .02; t.vx *= .985; t.vy *= .985; }, 'circles the middle': t => { t.turn = (t.turn ?? Math.atan2(t.y - 320, t.x - 240)) + .006; t.x += (240 + Math.cos(t.turn) * 150 - t.x) * .05; t.y += (320 + Math.sin(t.turn) * 150 - t.y) * .05; }, 'follows your finger': t => { if (t.distance(A.pointer) > 50) t.toward(A.pointer, .07); t.vx *= .95; t.vy *= .95; }, 'keeps away from your finger': t => { if (t.distance(A.pointer) < 130) t.toward(A.pointer, -.3); t.vx *= .95; t.vy *= .95; }, bounces: t => { if (Math.hypot(t.vx, t.vy) < .4) { t.vx = A.random(-1.4, 1.4); t.vy = A.random(-1.4, 1.4); } if (t.x < t.size || t.x > 480 - t.size) t.vx *= -1; if (t.y < t.size || t.y > 640 - t.size) t.vy *= -1; } };
  const SCALE = [196, 220, 262, 294, 330, 392, 440, 523, 587, 659]; g.kinds = {}; g.count = 0;
  g.born = (k, x, y) => { const d = g.kinds[k]; if (!d) return; const L = all(k); if (L.length >= (d.most || 14)) return L[0]; return A.make(k, { x, y, size: d.size || 18, color: d.color, shape: d.look, look: d.look, base: d.size || 18, tone: SCALE[L.length % 10], ways: d.way }); };
  g.things = ds => { for (const d of ds) { if (!g.kinds[d.name]) { g.kinds[d.name] = d; const n = Math.max(1, Math.min(9, d.many || 1)); const o = /row|ring/.test(d.place) ? 0 : (g.placed = (g.placed || 0) + 3); for (let i = 0; i < n; i++) g.born(d.name, ...(SPOT[d.place] || SPOT.anywhere)(i + o, n)); } else { g.kinds[d.name].way = d.way; for (const t of all(d.name)) t.ways = d.way; } } };
  // when: [sentence, how it is noticed]
  const near = (t, k) => all(k).find(o => o !== t && t.distance(o) < t.size + o.size + 4), once = (t, key, on) => { const m = t.m ||= {}; if (on && !m[key]) { m[key] = 1; return true; } if (!on) m[key] = 0; return false; }; let quiet = 0, said = '';
  g.WHEN = {
    'you touch it': [s => `When you touch ${an(s.who)}`, (s, go) => A.on('touch', t => t.kind === s.who && go(t))],
    'you hold your finger down': [s => `While you hold your finger down`, (s, go) => { let n = 0; A.always(() => { n = A.pointer.down ? n + 1 : 0; if (n > 30 && n % 30 === 1) all(s.who).forEach(t => go(t)); }); }],
    'it meets the other': [s => `When ${an(s.who)} meets ${s.other === s.who ? 'another' : an(s.other)}`, (s, go) => A.always(() => { for (const t of all(s.who)) { const o = near(t, s.other); if (once(t, s.id, !!o)) go(t, o); } })],
    'it has been left alone': [s => `When nobody has touched anything for a while`, (s, go) => A.always(() => { if (quiet > 420 && quiet % 240 === 1) { const t = A.pick(all(s.who).concat()); if (t) go(t); } })],
    'every few seconds': [s => `Every few seconds`, (s, go) => A.every(5 + s.id % 4, () => { const t = A.pick(all(s.who)); if (t) go(t); })],
    'you say something': [s => `When you say something`, (s, go) => A.on('say', w => { said = w; const t = all(s.who).sort((a, b) => a.distance(A.pointer) - b.distance(A.pointer))[0]; if (t) go(t); })],
    'a sound is heard': [s => `Whenever there is a sound`, (s, go) => { let last = -99; A.on('note', () => { if (W.t - last > 20) { last = W.t; for (const t of all(s.who)) go(t); } }); }],
    'there are many of it': [s => `When there are six ${pl(s.who)}`, (s, go) => A.always(() => { const L = all(s.who); if (once(g, 'many' + s.id, L.length >= 6)) L.forEach(t => go(t)); })],
    'it reaches the edge': [s => `When ${an(s.who)} reaches the edge`, (s, go) => A.always(() => { for (const t of all(s.who)) if (once(t, s.id, t.x < t.size + 6 || t.x > 474 - t.size || t.y < t.size + 6 || t.y > 634 - t.size)) go(t); })],
    'you touch empty space': [s => `When you touch where nothing is`, (s, go) => A.on('tap', (x, y) => { const t = first(s.who); go(t || { x, y, size: 10, kind: s.who, none: 1, distance: () => 0, toward() { }, say() { }, gone() { } }, null, [x, y]); })],
    'it is not touched in time': [s => `Now and then ${an(s.who)} lights up, and if you don't touch it in time`, (s, go) => { A.every(6, () => { const t = A.pick(all(s.who)); if (!t || t.lit) return; t.lit = 1; t.was = t.color; t.color = '#fff3a0'; A.after(2.6, () => { if (t.lit) { t.lit = 0; t.color = t.was; if (!t.dead) go(t); } }); }); A.on('touch', t => { if (t.lit) { t.lit = 0; t.color = t.was; A.note(t.tone * 2, .5); t.say(A.pick(['just in time', 'yes', 'there you are'])); } }); }]
  };
  const at = (t, p) => p || [Math.max(20, Math.min(460, t.x + A.random(-40, 40))), Math.max(30, Math.min(610, t.y + A.random(-40, 40)))];
  g.THEN = {
    'it sings': [s => `it sings`, (s, t) => A.note(t.tone || 330, 1.1)],
    'it says the words': [s => `it says “${s.words}”`, (s, t) => t.say(s.words)],
    'it repeats what you said': [s => `it repeats the last thing you said`, (s, t) => t.say(said || s.words)],
    'it grows': [s => `it grows a little`, (s, t) => { t.size = Math.min(70, t.size + 3); }],
    'it shrinks': [s => `it gets smaller`, (s, t) => { t.size = Math.max(5, t.size - 3); }],
    'it vanishes and comes back later': [s => `it is gone, and later it comes back`, (s, t) => { if (t.none) return; const k = t.kind, x = t.x, y = t.y; t.gone(); A.after(7, () => g.born(k, x, y)); }],
    'it turns into the other': [s => `it turns into ${an(s.other)}`, (s, t) => { if (t.none) return; const [x, y] = [t.x, t.y]; t.gone(); g.born(s.other, x, y); }],
    'a new one of the other appears': [s => `${an(s.other)} appears`, (s, t, o, p) => { const [x, y] = at(t, p); g.born(s.other, x, y); }],
    'one more of it appears': [s => `there is one more ${s.who}`, (s, t, o, p) => { const [x, y] = at(t, p); g.born(s.who, x, y); }],
    'every one of the other comes to it': [s => `every ${s.other} comes to it`, (s, t) => { for (const o of all(s.other)) { const d = Math.max(20, o.distance(t)); o.vx += (t.x - o.x) / d * 3; o.vy += (t.y - o.y) / d * 3; } }],
    'it runs from the other': [s => `it runs away`, (s, t, o) => { const q = o || A.pointer; const d = Math.max(10, t.distance(q)); t.vx = (t.x - q.x) / d * 5; t.vy = (t.y - q.y) / d * 5; }],
    'everything slows down': [s => `everything slows down`, () => { for (const t of all()) { t.vx *= .3; t.vy *= .3; } }],
    'it stays with the other': [s => s.when === 'it meets the other' ? `they stay together` : `it goes to the nearest ${s.other} and stays`, (s, t) => { const o = t.near && t.near(s.other); if (o) t.mate = o; }],
    'you get a point': [s => `you get a point`, () => g.point(1)],
    'you lose a point': [s => `you lose a point`, () => g.point(-1)],
    'the colours of the world change': [s => `the light of the world changes`, () => { W.hue = ((W.hue || 0) + 40) % 360; }],
    'it bursts': [s => `it bursts into pieces`, (s, t) => { if (t.none) return; for (let i = 0; i < 9; i++) A.make('piece', { x: t.x, y: t.y, vx: A.random(-3, 3), vy: A.random(-3, 3), size: 4, color: t.color, bit: 1 }); const k = t.kind, x = t.x, y = t.y; t.gone(); A.after(5, () => g.born(k, x, y)); A.note(90, .3); }]
  };
  g.point = n => { let p = first('points'); if (!p) p = A.make('points', { x: 440, y: 50, shape: 'text', size: 36, color: '#222', text: '0', n: 0 }); p.n = Math.max(0, p.n + n); p.text = String(p.n); };
  g.say = s => { const w = g.WHEN[s.when][0](s); let t = g.THEN[s.then][0](s); if (!w.includes(s.who)) t = t.replace(/^it /, `the ${s.who} `); return `${w}, ${t}.`.replace('.”.', '.”'); };
  g.law = s => { s.id = ++g.count; const f = g.THEN[s.then][1]; g.WHEN[s.when][1](s, (t, o, p) => { if (t) { W.onlaw?.(s, t, o); f(s, t, o, p); } }); (W.lawsG ||= []).push(s); };
  W.enactG = d => { W.laws.push({ id: W.laws.length + 1, name: '', src: '' }); W.enact('0', ''); g.things(d.things || []); for (const l of d.laws || []) g.law(l); };
  // the ground rules every world shares: things move the way they move
  g.start = () => { A.always(() => { quiet = A.pointer.down ? 0 : quiet + 1; for (const t of W.things) { const w = WAY[t.ways]; if (w && !t.held && !t.mate) w(t); if (!w) { t.vx *= .96; t.vy *= .96; } if (t.mate) { if (t.mate.dead) t.mate = null; else { const a = t.id; t.x += (t.mate.x + Math.cos(a) * (t.size + t.mate.size) * .8 - t.x) * .06; t.y += (t.mate.y + Math.sin(a) * (t.size + t.mate.size) * .8 - t.y) * .06; } } if (t.bit && t.age > 1.4) t.gone(); if (!w && !t.bit && !t.mate) { t.x = Math.max(t.size, Math.min(480 - t.size, t.x)); t.y = Math.max(t.size, Math.min(640 - t.size, t.y)); } } }); };
})();
