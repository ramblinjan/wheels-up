// The instrument. Every patch of light that wakes up on the floor plucks one string: west is low, east is high.
// When the holes agree at noon, the plucks give way to a held chord. Each line of the story has its own chord,
// so playing a year plays the tune forwards and then backwards. Nothing is recorded; it is all worked out here.
import { W } from './film.js';
import { LINES } from './story.js';
const SCALE = [0, 2, 4, 7, 9], hz = n => 220 * 2 ** ((n - 9) / 12);
// chord roots in semitones from C, one per line
const ROOT = [-12, -10, 0, 0, -3, -5, 5, 0, -3, 2, -5, 0, 5, 7, -3, 2, -5, 5, 7, 0, -3, 5, 0, 0, 2, 12];
export function makeSound(ctx0) {
  let ctx = ctx0, master, bus, pad = [], air, airG, on = false, prev = new Uint8Array(W * 64), next = 0, line = -1, bank = {};
  function pluckBuf(f, len = 2.6) { const n = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) { const t = i / ctx.sampleRate; d[i] = (Math.sin(6.28318 * f * t) * Math.exp(-t * 2.4) + .42 * Math.sin(6.28318 * f * 2.004 * t) * Math.exp(-t * 4) + .20 * Math.sin(6.28318 * f * 3.98 * t) * Math.exp(-t * 9) + .10 * Math.sin(6.28318 * f * 6.9 * t) * Math.exp(-t * 18)) * Math.min(1, t * 400); } return b; }
  function setup() {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0; const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; master.connect(comp).connect(ctx.destination);
    const n = ctx.sampleRate * 4.2 | 0, ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((Math.random() * 2 - 1) - lp) * (.55 - .45 * t); d[i] = lp * Math.pow(1 - t, 3.2); } }
    const rev = ctx.createConvolver(); rev.buffer = ir; const wet = ctx.createGain(); wet.gain.value = .55; bus = ctx.createGain(); bus.connect(master); bus.connect(rev).connect(wet).connect(master);
    for (let i = 0; i < 5; i++) { const g = ctx.createGain(), f = ctx.createBiquadFilter(), p = ctx.createStereoPanner(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 700; p.pan.value = (i - 2) * .3; const os = [0, 1].map(k => { const o = ctx.createOscillator(); o.type = k ? 'triangle' : 'sawtooth'; o.detune.value = k ? 5 : -4; o.connect(f); o.start(); return o; }); f.connect(g).connect(p).connect(bus); pad.push({ g, f, os }); }
    const nb = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .985 + (Math.random() * 2 - 1) * .015; d[i] = b * 6 * Math.min(1, i / 4000, (d.length - i) / 4000); } air = ctx.createBufferSource(); air.buffer = nb; air.loop = true; const af = ctx.createBiquadFilter(); af.type = 'bandpass'; af.frequency.value = 320; af.Q.value = .5; airG = ctx.createGain(); airG.gain.value = .02; air.connect(af).connect(airG).connect(master); air.start();
  }
  function pluck(note, vel, pan, at) { const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = bank[note] ||= pluckBuf(hz(note)); g.gain.value = vel; p.pan.value = pan; s.connect(g).connect(p).connect(bus); s.start(at); }
  function frame(S, buf, dt, now = ctx?.currentTime) {
    if (!on || !ctx) return; const lit = new Uint8Array(prev.length), fresh = [];
    for (let k = 0; k < buf.count; k++) if (buf.lum[k] > .35) { const i = buf.id[k]; lit[i] = 1; if (!prev[i]) fresh.push(i); } prev = lit;
    const H = S.noon || !S.src ? 0 : Math.abs(S.src.H), clear = S.body && S.alt > 5 && Math.abs(S.page) < 57 ? Math.max(0, 1 - H / .55) : 0, f = Math.round(S.page); let li = 0; LINES.forEach((l, i) => { if (f >= l[0]) li = i; });
    const root = ROOT[li], moon = S.body === 'moon', minor = moon || [4, 8, 14, 20].includes(li), chord = [root - 12, root, root + 7, root + 12 + (minor ? 3 : 4), root + 19];
    if (li !== line) { line = li; pad.forEach((p, i) => p.os.forEach(o => o.frequency.setTargetAtTime(hz(chord[i]), now, .12))); if (clear > .5) [chord[1] + 12, chord[3] + 12, chord[4] + 5].forEach((n, i) => pluck(n, .16, (i - 1) * .4, now + i * .11)); }
    const page = clear * Math.min(1, buf.total / 420); pad.forEach((p, i) => { p.g.gain.setTargetAtTime(page * [.15, .10, .075, .065, .045][i], now, page ? .35 : .5); p.f.frequency.setTargetAtTime(350 + 1100 * page * (.6 + .4 * Math.sin(now * .3 + i)), now, .4); });
    if (now > next && fresh.length && clear < .3) { const n = Math.min(3, 1 + fresh.length / 40 | 0); for (let q = 0; q < n; q++) { const i = fresh[Math.random() * fresh.length | 0], x = i % W, st = Math.floor(x / W * 15); pluck((moon ? -3 : 0) + 12 * Math.floor(st / 5) + SCALE[st % 5], .05 + .07 * Math.random(), x / W * 1.6 - .8, now + Math.random() * .12); } next = now + .07 + Math.random() * .16; }
    airG.gain.setTargetAtTime(S.view === 'out' ? .16 : .035, now, .6);
  }
  const start = () => { on = true; master.gain.setTargetAtTime(.9, ctx.currentTime, .4); };
  return { frame, start, setup, async toggle() { if (!master) setup(); if (on) { on = false; master.gain.setTargetAtTime(0, ctx.currentTime, .15); return false; } await ctx.resume(); start(); return true; } };
}
