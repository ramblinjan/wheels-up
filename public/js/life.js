// What happens on the island, with or without you. Pure logic: no drawing, no clock of its own, so it can be tested.
import { rng, clamp } from './util.js';
import { cross, dec, vec, simto } from './genome.js';
export const HOUR = 36e5, DAY = 24 * HOUR, AWAKE = 12;
export const dayKey = t => { const d = new Date(t - 4 * HOUR); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const dayNo = (s, t) => Math.round((Date.parse(dayKey(t)) - Date.parse(dayKey(s.born))) / DAY) + 1;
export const fresh = now => ({ v: 1, born: now, seen: now, seed: Math.floor(Math.random() * 1e9), n: 0, eggs: 2, eggDay: dayKey(now), all: [], nest: [], log: [], items: [], wish: null, wishDay: '', set: {} });
export const get = (s, id) => s.all.find(c => c.id === id);
export const living = s => s.all.filter(c => !c.guest), awake = s => s.all.filter(c => !c.rooted && !c.guest);

const SOLO = [
  ['found a warm stone', 'pebble'], ['found a very good pebble', 'pebble'], ['planted a flower', 'flower'], ['planted some flowers', 'flower'], ['made a small pile of stones', 'pebble'], ['found a ring of mushrooms', 'mushroom'], ['put up a small flag', 'flag'],
  ['watched the clouds go under'], ['fell in the pond'], ['practised something in secret'], ['lost something and found it again'], ['heard a noise in the dark'], ['got stuck in a bush'], ['made up a song'], ['sat very still for an hour'], ['tried to climb the big rock'], ['followed a beetle all the way round the island'], ['looked over the edge'], ['counted everybody twice'], ['had a sneezing fit'],
];
const NIGHT = [['slept through everything'], ['stayed up and watched the stars'], ['talked in its sleep'], ['could not sleep'], ['walked in its sleep']];
export const WEATHER = ['clear', 'clear', 'clear', 'breeze', 'breeze', 'cloud', 'rain', 'fog'];
export function weatherOf(t) { const k = dayKey(t), r = rng('sky ' + k), m = +k.slice(5, 7); const w = r.pick(WEATHER); return (m === 12 || m <= 2) && (w === 'rain' || w === 'cloud') && r() < 0.6 ? 'snow' : w; }
export const WISHES = ['something from the sea', 'something that glows in the dark', 'something very old', 'something you can eat', 'something with wings', 'something loud', 'something cold', 'something from your childhood', 'something that makes you laugh', 'something soft', 'something from a kitchen', 'something with a lot of legs', 'something that grows', 'something brave', 'something from space', 'something you lost', 'something round', 'something that sings', 'something frightening, but only a little', 'something from today', 'something you are proud of', 'something made of metal', 'something sleepy', 'something from the woods', 'something very fast', 'something small enough to hide', 'something sweet', 'something from a story', 'something hot', 'something that tells the time'];

const put = (s, k, x) => { s.items.push({ k, ...x }); if (s.items.length > 46) s.items.shift(); };
const note = (s, t, kind, a, b, what, x = {}) => { const e = { t, kind, a, b, what, seen: 0, ...x }; s.log.push(e); if (s.log.length > 160) s.log.splice(0, s.log.length - 160); return e; };
export const kin = (a, b) => (a.parents || []).includes(b.id) || (b.parents || []).includes(a.id) || (a.parents && b.parents && a.parents.some(p => b.parents.includes(p)));
export const rel = (a, b) => a.rel[b.id] || 0;
const setRel = (a, b, v) => { a.rel[b.id] = b.rel[a.id] = +clamp(v, -1, 1.5).toFixed(3); };
/** how well two would get on: near in meaning helps, warmth helps, and so does being complete opposites in energy */
export function match(a, b) { const s = simto(dec(a.g.v), dec(b.g.v)); return clamp(0.5 + s * 0.6 + (a.g.t.warm + b.g.t.warm - 1) * 0.55 + (Math.abs(a.g.t.lively - b.g.t.lively) > 0.5 ? 0.12 : 0), 0.05, 0.95); }
/** two of them spend some time together; returns what came of it, if it is worth telling */
export function meet(s, a, b, r, t) {
  const v = rel(a, b), first = !(b.id in a.rel), good = r() < match(a, b) + (v > 0.5 ? 0.24 : v < 0 ? 0.16 : 0);
  const n = clamp(v + (good ? r.range(0.16, 0.4) : -r.range(0.1, 0.36)), -1, 1.5); setRel(a, b, n);
  if (first && good === false && n > -0.25) return note(s, t, 'meet', a.id, b.id, 'meet for the first time');
  if (v <= 0.5 && n > 0.5) return note(s, t, 'friends', a.id, b.id, 'become friends');
  if (v < -0.05 && n >= 0) return note(s, t, 'makeup', a.id, b.id, 'make up after a quarrel');
  if (!good && n < 0.4) return note(s, t, 'quarrel', a.id, b.id, 'quarrel');
  if (first) return note(s, t, 'meet', a.id, b.id, 'meet for the first time');
  return null;
}
export function newId(s) { return ++s.n; }
export function add(s, o) { const c = { id: newId(s), rel: {}, mem: [], chats: [], ...o }; s.all.push(c); return c; }
/** the oldest settle down when the island is full: they become part of the place, and can still be woken */
function settle(s, t) { const l = awake(s).sort((a, b) => a.at - b.at); if (l.length > AWAKE && t - l[0].at > 7 * DAY) { l[0].rooted = t; note(s, t, 'root', l[0].id, 0, 'took root and became a tree'); } }
function hatchNest(s, t, r) {
  for (const e of s.nest.filter(e => e.due <= t)) {
    const a = get(s, e.a), b = get(s, e.b); s.nest = s.nest.filter(x => x !== e); if (!a || !b) continue;
    const { g, near } = cross(a.g, b.g, s.seed + e.at), c = add(s, { at: e.due, day: dayKey(e.due), text: '', near, g, parents: [a.id, b.id], gen: Math.max(a.gen || 0, b.gen || 0) + 1 });
    setRel(a, c, 0.8); setRel(b, c, 0.8); a.kid = b.kid = t; note(s, e.due, 'born', c.id, a.id, 'hatched'); void r;
  }
}
/** two of them have a child now, because somebody introduced them */
export function union(s, a, b, now) { const { g, near } = cross(a.g, b.g, s.seed + s.n * 31 + a.id * 7 + b.id), c = add(s, { at: now, day: dayKey(now), text: '', near, g, parents: [a.id, b.id], gen: Math.max(a.gen || 0, b.gen || 0) + 1 }); setRel(a, b, Math.max(rel(a, b), 0.9)); setRel(a, c, 0.8); setRel(b, c, 0.8); a.kid = b.kid = now; s.pairDay = dayKey(now); return c; }
/** let the time between two moments happen */
export function pass(s, from, to) {
  const start = s.log.length ? s.log[s.log.length - 1] : null, r = rng(s.seed ^ Math.floor(from / 6e4)), step = 3 * HOUR, out = [], n0 = new Set(s.log); void start;
  const steps = Math.min(80, Math.floor((to - from) / step)); let t = to - steps * step;
  for (let i = 0; i < steps; i++) {
    t += step * r.range(0.75, 1); hatchNest(s, t, r); const l = awake(s); if (!l.length) continue; const h = new Date(t).getHours(), night = h < 6 || h >= 22;
    if (l.length > 1 && !night && r() < 0.72) {
      const a = r.pick(l), friends = l.filter(b => b !== a && rel(a, b) > 0.2), b = friends.length && r() < 0.62 ? r.pick(friends) : r.pick(l.filter(b => b !== a)); meet(s, a, b, r, t);
      if (rel(a, b) > 0.72 && !kin(a, b) && s.nest.length < 1 && l.length <= AWAKE && t - (a.kid || 0) > 3 * DAY && t - (b.kid || 0) > 3 * DAY && t - Math.max(a.at, b.at) > 1.2 * DAY && r() < 0.85) { s.nest.push({ a: a.id, b: b.id, at: Math.round(t), due: Math.round(t + r.range(8, 20) * HOUR) }); a.kid = b.kid = t; note(s, t, 'egg', a.id, b.id, 'laid an egg'); }
    } else if (r() < (night ? 0.35 : 0.5)) {
      const c = r.pick(l), wet = weatherOf(t); let [w, k] = r.pick(night ? NIGHT : SOLO);
      if (!night && r() < 0.25) { if (wet === 'rain') [w, k] = [r.pick(['stood in the rain on purpose', 'hid from the rain under a leaf']), null]; if (wet === 'snow') [w, k] = [r.pick(['made a snowball and got attached to it', 'left the first footprints in the snow']), null]; }
      const o = l.find(x => x !== c && x.text); if (night && r() < 0.5) { const d = c.loves && r() < 0.5 ? c.loves : o && r() < 0.6 ? o.text : 'flying'; w = `dreamed about ${d}`; }
      note(s, t, 'solo', c.id, 0, w); if (k) put(s, k, { by: c.id, s: r.int(1e6) });
    }
    settle(s, t);
  }
  hatchNest(s, to, r); settle(s, to);
  for (const e of s.log) if (!n0.has(e)) out.push(e);
  return out;
}
/** call when the person arrives */
export function arrive(s, now) {
  const gone = now - s.seen, k = dayKey(now), news = gone > 2 * HOUR ? pass(s, s.seen, now) : (hatchNest(s, now, rng(now)), []);
  if (s.eggDay !== k) { s.eggDay = k; s.eggs = 1; }
  s.all = s.all.filter(c => !c.guest || c.day === k);
  if (s.wishDay !== k) { const l = awake(s).filter(c => c.name); s.wishDay = k; const r = rng('wish' + k + s.seed); s.wish = l.length > 1 && s.eggs ? { id: r.pick(l).id, w: r.pick(WISHES) } : null; }
  s.away = gone; s.seen = now; return pickNews(news);
}
const WORTH = { born: 9, egg: 8, root: 8, friends: 6, makeup: 5, quarrel: 5, meet: 2, solo: 3 };
export function pickNews(l) { const who = new Set(), out = []; for (const e of [...l].sort((a, b) => WORTH[b.kind] - WORTH[a.kind] || b.t - a.t)) { if (out.length >= 4 || who.has(e.a)) continue; who.add(e.a); out.push(e); } return out.sort((a, b) => a.t - b.t); }
export function fulfils(s, text) { if (!s.wish) return 0; const w = s.wish.w.replace(/^something (from|that|with|you|you can|made of)?/, ''); return simto(vec(w), vec(text)); }
/** who the island sees today: the same visitor for everybody in the world */
export function visitorOf(t, cards) { const k = dayKey(t); return cards[rng('visitor ' + k).int(cards.length)]; }
export function remember(c, text, t) { const w = text.trim(); if (w.split(/\s+/).length < 3 || /\?\s*$/.test(w) || w.length > 160) return; c.mem.push({ t, w }); if (c.mem.length > 24) c.mem.splice(1, 1); }
export function ago(t, now) { const d = Math.round((Date.parse(dayKey(now)) - Date.parse(dayKey(t))) / DAY); return d <= 0 ? 'earlier today' : d === 1 ? 'yesterday' : d < 7 ? 'a few days ago' : d < 14 ? 'last week' : 'a while ago'; }
/** the few facts worth putting in front of a small mind */
export function knows(s, c, now, text = '') {
  const out = [], ds = Math.floor((s.awayAt || 0) / DAY); if (ds >= 2 && !c.greeted) out.push(`the person was away for ${ds} days`);
  if (s.you) out.push(`the person's name is ${s.you}`);
  const l = Object.entries(c.rel).map(([i, v]) => [get(s, +i), v]).filter(x => x[0]?.name), best = l.sort((a, b) => b[1] - a[1])[0], worst = l[l.length - 1]; const mine = s.all.filter(k => k.parents?.includes(c.id) && k.name);
  if (mine[0]) out.push(`has a child called ${mine[mine.length - 1].name}`); if (best && best[1] > 0.5 && !mine.includes(best[0])) out.push(`friends with ${best[0].name}`); if (worst && worst[1] < -0.1) out.push(`quarrelled with ${worst[0].name}`);
  const v = text && vec(text), m = c.mem.filter(m => now - m.t > 2 * HOUR).map(m => ({ m, s: (v ? simto(v, vec(m.w)) : 0) + 0.5 * Math.exp(-(now - m.t) / (3 * DAY)) })).sort((a, b) => b.s - a.s)[0];
  if (m && (m.s > 0.35)) out.push(`the person said ${ago(m.m.t, now)}: ${m.m.w.toLowerCase().replace(/[.!]+$/, '')}`);
  const h = new Date(now).getHours(), w = weatherOf(now); if (out.length < 3 && (h >= 23 || h < 4)) out.push('it is late at night'); else if (out.length < 3 && (w === 'rain' || w === 'snow')) out.push(`it is ${w === 'rain' ? 'raining' : 'snowing'} on the island`);
  return out.slice(0, 3);
}
