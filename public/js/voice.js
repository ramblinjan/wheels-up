// Every sound is made here, from nothing: voices, eggs, weather and a little music.
import { rng, clamp, lerp } from './util.js';
const F = { a: [800, 1200], e: [500, 1900], i: [320, 2400], o: [480, 850], u: [340, 700], y: [320, 2200] };
const mtof = m => 440 * 2 ** ((m - 69) / 12);
export class Voice {
  constructor() { this.on = true; this.ctx = null; }
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; } const X = window.AudioContext || window.webkitAudioContext; if (!X) return; this.boot(new X());
  }
  boot(c) {
    this.ctx = c; const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 9; lim.attack.value = 0.004; this.out = c.createGain(); this.out.gain.value = this.on ? 0.85 : 0; this.out.connect(lim).connect(c.destination);
    const len = c.sampleRate * 2.4, ir = c.createBuffer(2, len, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; } this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.3; this.rev.connect(rg).connect(this.out);
    const n = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = b * 6; } this.brown = n; const w = c.createBuffer(1, c.sampleRate, c.sampleRate), e = w.getChannelData(0); for (let i = 0; i < e.length; i++) e[i] = Math.random() * 2 - 1; this.white = w;
    this.wind = this.loop(this.brown, 420, 0.05); this.rain = this.loop(this.white, 5200, 0); this.next = c.currentTime + 1.5; this.r = rng(Date.now() & 0xffff); this.night = 0;
  }
  loop(buf, f, g) { const c = this.ctx, s = c.createBufferSource(), l = c.createBiquadFilter(), v = c.createGain(); s.buffer = buf; s.loop = true; l.type = 'lowpass'; l.frequency.value = f; v.gain.value = g; s.connect(l).connect(v).connect(this.out); s.start(); return v; }
  mute(m) { this.on = !m; if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : 0.85, this.ctx.currentTime, 0.05); }
  weather(w, night) { if (!this.ctx) return; const t = this.ctx.currentTime; this.rain.gain.setTargetAtTime(w === 'rain' ? 0.035 : 0, t, 1); this.wind.gain.setTargetAtTime({ breeze: 0.12, rain: 0.08, snow: 0.03 }[w] ?? 0.05, t, 1); this.night = night; }
  /** a syllable of someone's voice */
  syl(p, vowel, t, dur, bend = 0, vol = 1) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), [f1, f2] = F[vowel] || F.a, k = p.size; o.type = p.wave; const f = p.f * 2 ** (bend / 12); o.frequency.setValueAtTime(f * 0.94, t); o.frequency.linearRampToValueAtTime(f * 1.03, t + dur * 0.4); o.frequency.linearRampToValueAtTime(f * (0.96 + bend * 0.004), t + dur);
    const mk = (fr, q, a) => { const b = c.createBiquadFilter(), h = c.createGain(); b.type = 'bandpass'; b.frequency.value = Math.min(fr * k, 7000); b.Q.value = q; h.gain.value = a; o.connect(b).connect(h).connect(g); }; mk(f1, 5, 1.5); mk(f2, 8, 0.9); const lo = c.createBiquadFilter(), lg = c.createGain(); lo.type = 'lowpass'; lo.frequency.value = f * 1.6; lg.gain.value = 0.3; o.connect(lo).connect(lg).connect(g);
    if (p.vib) { const l = c.createOscillator(), h = c.createGain(); l.frequency.value = p.vib; h.gain.value = f * 0.025; l.connect(h).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
    const a = 0.2 * vol * p.gain; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + Math.min(0.018, dur * 0.3)); g.gain.setTargetAtTime(0, t + dur * 0.62, dur * 0.14); g.connect(this.out); const s = c.createGain(); s.gain.value = 0.22; g.connect(s).connect(this.rev); o.start(t); o.stop(t + dur * 1.6);
  }
  timbre(g) { const r = rng(g.seed + 11); return { f: mtof(lerp(76, 47, clamp(g.size)) + r.range(-4, 4) + (g.t.lively - 0.5) * 5), size: lerp(1.35, 0.78, clamp(g.size)), wave: r.pick(['sawtooth', 'triangle', 'square', 'sawtooth']), vib: g.mood === 'sleepy' ? 4.5 : r() < 0.3 ? 6.5 : 0, gain: { triangle: 1.7, square: 0.62, sawtooth: 0.85 }[r.pick(['sawtooth'])] || 0.85, pace: lerp(0.115, 0.066, g.t.lively) }; }
  /** plan a line: [{at, dur, upto}] so that letters, mouth and sound keep time */
  plan(g, text) {
    const p = this.timbre(g), out = []; let t = 0.05; const words = text.match(/\S+\s*/g) || []; let at = 0;
    words.forEach((w, i) => { const v = (w.toLowerCase().match(/[aeiouy]+/g) || ['a']).slice(0, 4), loud = /[A-Z]{3,}/.test(w), q = /\?/.test(w), last = i === words.length - 1; v.forEach((x, j) => { const d = p.pace * (0.85 + 0.3 * Math.abs(Math.sin(at * 7 + j))) * (last && j === v.length - 1 ? 1.7 : 1); out.push({ t, d, v: x[0], upto: at + Math.round(w.length * (j + 1) / v.length), bend: Math.sin((at + j) * 2.7) * 2.6 + (q && j === v.length - 1 ? 5 : 0) + (loud ? 4 : 0) - (i / words.length) * 1.5, vol: loud ? 1.6 : 1 }); t += d; }); at += w.length; t += /[.!?…]/.test(w) ? 0.3 : /[,;:]/.test(w) ? 0.15 : 0.028; });
    return { p, out, dur: t };
  }
  speak(plan, vol = 1) { if (!this.ctx || !this.on) return; const t0 = this.ctx.currentTime + 0.02; for (const s of plan.out) this.syl(plan.p, s.v, t0 + s.t, s.d, s.bend, s.vol * vol); }
  bell(f, t, v = 0.1, dec = 1.4) { const c = this.ctx; [[1, 1], [2.76, 0.35], [5.4, 0.12]].forEach(([m, a]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + 0.004); g.gain.exponentialRampToValueAtTime(1e-4, t + dec / m ** 0.6); o.connect(g); g.connect(this.out); g.connect(this.rev); o.start(t); o.stop(t + dec); }); }
  noise(t, dur, f, v, q = 1) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.white; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(1e-4, t + dur); s.connect(b).connect(g).connect(this.out); s.start(t, Math.random() * 0.5, dur + 0.02); }
  key(n) { if (!this.ctx || !this.on) return; const S = [0, 2, 4, 7, 9]; this.bell(mtof(72 + S[n % 5] + 12 * (Math.floor(n / 5) % 2)), this.ctx.currentTime, 0.035, 0.5); }
  crack(k) { if (!this.ctx || !this.on) return; const t = this.ctx.currentTime; this.noise(t, 0.05, 2600, 0.5, 2); this.noise(t + 0.03, 0.09, 1300, 0.35, 3); this.bell(mtof(64 + k * 4), t, 0.05, 0.6); }
  hatch() { if (!this.ctx || !this.on) return; const t = this.ctx.currentTime; this.noise(t, 0.22, 1800, 0.6, 0.8); [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => this.bell(mtof(m), t + 0.05 + i * 0.055, 0.075, 1.9)); }
  chime() { if (!this.ctx || !this.on) return; const t = this.ctx.currentTime; [67, 74, 79].forEach((m, i) => this.bell(mtof(m), t + i * 0.09, 0.05, 1.2)); }
  /** slow, sparse music that never repeats; call often */
  tick() {
    const c = this.ctx; if (!c || !this.on || c.currentTime < this.next - 0.3) return; const r = this.r, S = this.night > 0.5 ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]; if (!this.phrase || !this.phrase.length) { this.root = r.pick(this.night > 0.5 ? [50, 53, 48] : [55, 60, 53, 57]); this.phrase = Array.from({ length: 2 + r.int(4) }, () => r.int(9)); this.next += r.range(2, 6); return; }
    const n = this.phrase.shift(), t = Math.max(this.next, c.currentTime + 0.01); this.bell(mtof(this.root + S[n % 5] + 12 * Math.floor(n / 5) + 12), t, 0.022, 2.6); if (r() < 0.3) this.bell(mtof(this.root), t, 0.026, 3.4); this.next = t + r.pick([0.45, 0.9, 0.9, 1.35]);
  }
}
