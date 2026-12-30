// From words to a body. A genome is small, plain JSON: it is what gets saved, inherited and shared.
import { Words, dot, norm } from './words.js';
import { rng, hash, clamp, lerp } from './util.js';

export const COLOURS = {
  red: '#d8402f', orange: '#ee8434', amber: '#eda92f', gold: '#e9bb3f', yellow: '#f5d54a', lime: '#a9d04a', green: '#57a253', moss: '#72804a',
  teal: '#2f9f9b', sky: '#8fcdee', blue: '#3f7bd0', navy: '#2d3b72', violet: '#8c6fd0', plum: '#7a3f74', pink: '#f29bb8', rose: '#dd6a80',
  brown: '#8a5a3c', rust: '#b2552f', sand: '#d9bf90', cream: '#f4e6c8', white: '#f7f4ee', grey: '#a3a19c', slate: '#67748a', black: '#33313a',
};
const TINY = { tiny: 0.12, small: 0.36, middling: 0.62, big: 1 };
let W, A = [];

export async function loadWords(base = 'data/') {
  const [w, t] = await Promise.all([Words.load(base + 'words.bin'), fetch(base + 'looks.txt').then(r => r.text())]);
  setup(w, t);
}
export function setup(words, looks) {
  W = words; A = [];
  for (const l of looks.trim().split('\n')) {
    const [names, t] = l.split(' | '), [c1, c2, pattern, cover, shape, size, legs, mood, part, gait] = t.split(' ');
    const g = { c1, c2, pattern, cover, shape, size: TINY[size], legs: +legs, mood, part, gait };
    for (const n of names.split(', ')) A.push({ n, g, v: W.vec(n), one: !n.includes(' ') });
  }
}
export const vec = t => W.vec(t);
export const simto = (a, b) => dot(a, b);

const STOP = new Set('a an the my your our his her their its i me you we he she they it this that is was were are be been am to of in on at for with and or but so then just very really got get had have has went go going did do does today yesterday day about from by up out as not no all some first finally'.split(' '));
/** The anchors nearest to a text: the whole text, and each of its words on its own. */
export function nearest(text, k = 6) {
  const v = W.vec(text), toks0 = text.toLowerCase().match(/[a-z']+/g) || [], toks = toks0.filter(t => !STOP.has(t)).slice(0, 24);
  const tv = toks.map(t => W.vec(t)), score = new Map(), pad = ' ' + toks0.join(' ') + ' ';
  A.forEach((a, i) => {
    let s = dot(a.v, v);
    if (a.one && toks.length > 1) for (let j = 0; j < tv.length; j++) { const e = toks[j] === a.n || toks[j] === a.n + 's'; const d = e ? 0.86 : dot(a.v, tv[j]) * 0.72; if (d > s) s = d; }
    if (!a.one && pad.includes(' ' + a.n + ' ')) s = Math.max(s, 0.95);
    score.set(i, s);
  });
  return [...score].sort((x, y) => y[1] - x[1]).slice(0, k).map(([i, s]) => ({ ...A[i], s }));
}

export function hexlab(h) {   // hex to oklab
  const c = [1, 3, 5].map(i => { const x = parseInt(h.slice(i, i + 2), 16) / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  const l = Math.cbrt(0.4122214708 * c[0] + 0.5363325363 * c[1] + 0.0514459929 * c[2]), m = Math.cbrt(0.2119034982 * c[0] + 0.6806995451 * c[1] + 0.1073969566 * c[2]), s = Math.cbrt(0.0883024619 * c[0] + 0.2817188376 * c[1] + 0.6299787005 * c[2]);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function labhex([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return '#' + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
    .map(x => { x = clamp(x); x = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055; return Math.round(x * 255).toString(16).padStart(2, '0'); }).join('');
}
export function tint(hex, r, amt = 1) {
  const [L, a, b] = hexlab(hex); const C = Math.hypot(a, b), h = Math.atan2(b, a) + r.gauss() * 0.13 * amt, c = C * (1 + r.gauss() * 0.1 * amt);
  return labhex([clamp(L + r.gauss() * 0.025 * amt, 0.24, 0.97), c * Math.cos(h), c * Math.sin(h)]);
}
const mix = (x, y, t) => labhex(hexlab(x).map((v, i) => lerp(v, hexlab(y)[i], t)));
const enc = v => btoa(String.fromCharCode(...Uint8Array.from(v, x => clamp(Math.round(x * 220), -127, 127) & 255)));
export const dec = s => norm(Float32Array.from(atob(s), c => (c.charCodeAt(0) << 24 >> 24) / 220));

const AXES = { warm: ['kind gentle love caring hug', 'angry rude cold cruel hate'], lively: ['excited fast energetic playful running', 'slow sleepy tired calm quiet'], bold: ['brave loud proud bold', 'shy scared timid nervous'] };
export function temper(v, r) {
  const o = {};
  for (const [k, [p, q]] of Object.entries(AXES)) o[k] = +clamp(0.5 + (dot(v, W.vec(p)) - dot(v, W.vec(q))) * 1.1 + r.gauss() * 0.13, 0.03, 0.97).toFixed(2);
  return o;
}
/** One text, one creature. The same words always give the same body. */
export function genomeOf(text) {
  const t = text.trim().toLowerCase().replace(/\s+/g, ' '), r = rng('daylings ' + t), n = nearest(t);
  const strange = n[0].s < 0.42;                      // nothing it knows is close: let chance have a say
  const top = strange ? { ...n[r.int(6)], s: 0.4 } : n[0];
  const second = n.find(x => x.g !== top.g && x.s > Math.max(0.42, top.s - 0.32)) || null;
  const g = { ...top.g };
  let c1 = COLOURS[g.c1], c2 = COLOURS[second && r() < 0.55 && second.g.c1 !== g.c1 ? second.g.c1 : g.c2];
  const parts = [];
  if (g.part !== 'none') parts.push(g.part);
  if (second && second.g.part !== 'none' && !parts.includes(second.g.part) && (second.s > 0.55 || !parts.length)) parts.push(second.g.part);
  if (second && r() < 0.35) g.pattern = second.g.pattern;
  if (strange) { g.legs = r.int(8); g.pattern = r.pick(['spots', 'checks', 'rings', 'patches']); c2 = COLOURS[r.pick(Object.keys(COLOURS))]; }
  const said = Object.keys(COLOURS).concat('purple', 'silver').filter(c => new RegExp(`\\b${c}\\b`).test(t));
  if (said[0] && !(said[0] === 'rose' || said[0] === 'plum')) c1 = COLOURS[{ purple: 'violet', silver: 'grey' }[said[0]] || said[0]];
  if (said[1]) c2 = COLOURS[{ purple: 'violet', silver: 'grey' }[said[1]] || said[1]];
  let size = clamp(g.size + r.gauss() * 0.08, 0.02, 1.1);
  if (/\b(tiny|little|small|wee|baby)\b/.test(t)) size = Math.min(size, 0.2);
  if (/\b(huge|giant|enormous|massive|big|great)\b/.test(t)) size = Math.max(size, 0.95);
  const v = W.vec(t);
  return {
    c1: tint(c1, r), c2: tint(c2, r), pattern: g.pattern, cover: g.cover, shape: g.shape, size: +size.toFixed(2),
    legs: g.legs, eyes: eyesFor(g, r), mood: g.mood, parts: parts.slice(0, 2), gait: g.gait, seed: hash('b' + t), v: enc(v), t: temper(v, r),
  };
}
function eyesFor(g, r) { const x = r(); return g.legs >= 8 && x < 0.6 ? 5 : x < 0.1 ? 1 : x > 0.93 ? 3 : 2; }

/** A child stands between its parents in meaning, and takes its body from both, with a little of neither. */
export function cross(a, b, seed) {
  const r = rng('child ' + seed), va = dec(a.v), vb = dec(b.v), k = r.range(0.35, 0.65);
  const v = norm(va.map((x, i) => x * k + vb[i] * (1 - k) + r.gauss() * 0.035));
  const near = A.map(x => ({ x, s: dot(x.v, v) })).sort((p, q) => q.s - p.s);
  const mut = near[r.int(5)].x.g, pick = f => r() < 0.14 ? mut[f] : (r() < 0.5 ? a : b)[f];
  const swap = r() < 0.5, parts = [...new Set([...a.parts, ...b.parts])].sort(() => r() - 0.5).slice(0, r() < 0.35 ? 3 : 2);
  const legs = r() < 0.5 ? a.legs : r() < 0.6 ? b.legs : Math.round((a.legs + b.legs) / 2);
  const g = {
    c1: tint(mix(swap ? a.c1 : b.c1, swap ? b.c1 : a.c1, r.range(0, 0.35)), r, 0.8), c2: tint(swap ? b.c1 : a.c1, r, 0.8),
    pattern: pick('pattern'), cover: pick('cover'), shape: pick('shape'), size: +clamp((a.size + b.size) / 2 + r.gauss() * 0.15, 0.03, 1.1).toFixed(2),
    legs, eyes: (r() < 0.5 ? a : b).eyes, mood: pick('mood'), parts, gait: legs ? pick('gait') : r.pick(['slither', 'float', 'drift']), seed: r.int(2 ** 31), v: enc(v), t: temper(v, r),
  };
  if (legs && (g.gait === 'slither')) g.gait = 'waddle';
  return { g, near: near.slice(0, 8).map(n => n.x.n) };
}
