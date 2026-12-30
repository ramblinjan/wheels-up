// The minds. A small open language model (LFM2.5) runs on this device through wllama, wearing our own adapter,
// trained on creatures and conversations written by hand (mind/data in the repository).
import { vec, simto } from './genome.js';
import { rng } from './util.js';
const HF = 'https://huggingface.co/LiquidAI/';
export const MODELS = {
  small: { name: 'a small mind', mb: 229, url: HF + 'LFM2.5-350M-GGUF/resolve/main/LFM2.5-350M-Q4_K_M.gguf', lora: 'mind/small.gguf', tries: 5 },
  big: { name: 'a bigger mind', mb: 731, url: HF + 'LFM2.5-1.2B-Instruct-GGUF/resolve/main/LFM2.5-1.2B-Instruct-Q4_K_M.gguf', lora: 'mind/big.gguf', tries: 3 },
};
export const BIG = false;   // the larger adapter is still being trained
export const guess = () => !BIG || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.deviceMemory || 8) < 8 || (navigator.hardwareConcurrency || 4) < 6 ? 'small' : 'big';
const im = t => t.map(([r, x]) => `<|im_start|>${r}\n${x}<|im_end|>\n`).join('') + '<|im_start|>assistant\n';
const persona = (c, k) => `You are ${c.name}, ${c.what}. Hatched from: ${c.text || 'an egg on the island'}. Nature: ${c.nature}. Loves: ${c.loves}. Fears: ${c.fears}.` + (k?.length ? ` Knows: ${k.join('. ')}.` : '');
const short = c => `${c.name}: ${c.what}. ${c.nature}.`;
export const tidy = s => s.replace(/<\|[^>]*\|>/g, '').replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F]/gu, '').replace(/[*_#`]/g, '').replace(/\s*—\s*/g, ', ').replace(/[ \t]+/g, ' ').trim();
const whole = s => { if (/[.!?…"')]$/.test(s)) return s; const m = s.match(/^[\s\S]*[.!?…]["')]?/); return m && m[0].length > 12 ? m[0] : s; };
/** is it stuck in a loop, or too close to nothing? */
const loopy = s => { const w = s.toLowerCase().match(/[a-z']+/g) || []; if (w.length < 8) return false; const t = {}; let m = 0; for (let i = 0; i + 2 < w.length; i++) { const k = w[i] + ' ' + w[i + 1] + ' ' + w[i + 2]; m = Math.max(m, t[k] = (t[k] || 0) + 1); } return m > 2; };

export class Mind {
  constructor() { this.state = 'none'; this.q = []; this.busy = false; this.progress = 0; this.on = () => {}; this.speed = 0; }
  get ready() { return this.state === 'ready'; }
  async load(kind, cachedOnly = false) {
    if (this.state === 'loading' || this.ready) return; this.kind = kind; const m = MODELS[kind]; this.state = 'loading'; this.progress = 0; this.on();
    try {
      const { Wllama } = await import('../vendor/wllama.js'); const w = this.w = new Wllama({ default: new URL('../vendor/wllama.wasm', import.meta.url).href }, { suppressNativeLog: true, allowOffline: true });
      const lora = await (await fetch(new URL('../' + m.lora, import.meta.url))).blob(); void cachedOnly;
      const cores = navigator.hardwareConcurrency || 4;
      await w.loadModelFromUrl(window.__models ? new URL(window.__models[kind], location.href).href : m.url, { n_ctx: 2048, n_gpu_layers: 0, n_threads: Math.max(1, Math.min(kind === 'big' ? 6 : 4, cores - 2)), lora_adapters: [{ blob: lora, scale: 1 }], progressCallback: ({ loaded, total }) => { this.progress = loaded / total; this.on(); } });
      this.state = 'ready'; this.progress = 1; this.on(); this.pump(); return true;
    } catch (e) { console.warn('mind:', e); this.error = String(e?.message || e); this.state = 'failed'; this.on(); return false; }
  }
  /** run a job when its turn comes; lower numbers go first */
  job(pri, fn) { return new Promise((res, rej) => { this.q.push({ pri, fn, res, rej, n: this.jn = (this.jn || 0) + 1 }); this.q.sort((a, b) => a.pri - b.pri || a.n - b.n); this.pump(); }); }
  idle() { return this.ready && !this.busy && !this.q.length; }
  async pump() { if (this.busy || !this.ready) return; const j = this.q.shift(); if (!j) return; this.busy = true; this.on(); try { j.res(await j.fn()); } catch (e) { console.warn('mind:', e); j.rej(e); } this.busy = false; this.on(); this.pump(); }
  async gen(turns, { max = 90, temp = 0.85, stop = [], onText, seed } = {}) {
    let s = '', n = 0; const t0 = performance.now();
    await this.w.createCompletion({ prompt: im(turns), max_tokens: max, temperature: temp, min_p: 0.07, top_k: 60, top_p: 1, repeat_penalty: 1.06, stop, seed, cache_prompt: true, stream: true, onData: c => { const x = c.choices?.[0]?.text || ''; n++; s += x; onText?.(s); } });
    const dt = (performance.now() - t0) / 1e3; this.speed = n / dt; return s;
  }
  parse(s) { const o = {}; for (const l of s.split('\n')) { const m = l.match(/^\s*(Name|What|Nature|Loves|Fears|Says):\s*(.+)$/i); if (m && !o[m[1].toLowerCase()]) o[m[1].toLowerCase()] = tidy(m[2]); } return o; }
  /** how good is this card? It must be complete, about the right thing, and not one of the examples it learned from */
  judge(o, about, taken) {
    if (!o.name || !o.what || !o.says || !o.nature || !o.loves || !o.fears) return -9; let s = 0; const all = `${o.what} ${o.nature} ${o.says}`;
    if (o.name.length > 26 || o.name.split(' ').length > 5) s -= 1.5; if (o.says.length > 170 || o.says.length < 6) s -= 1; if (o.what.length > 90) s -= 1; if (loopy(o.says)) s -= 2; const sent = o.says.toLowerCase().split(/[.!?]+/).map(x => x.trim()).filter(Boolean); if (new Set(sent).size < sent.length) s -= 1.2; if (/^(i'm here|i am here)/i.test(o.says)) s -= 0.5; if (o.what.toLowerCase().includes(o.name.toLowerCase())) s -= 0.3; if (taken.has(o.name.toLowerCase())) s -= 3; if (/\b(i'm sorry|i'm not)\b.*\1/i.test(o.says)) s -= 0.4;
    s += 1.6 * simto(about, vec(all)) + 0.5 * simto(about, vec(o.name)); if (/^(a|an|the) /.test(o.what)) s += 0.2; return s;
  }
  async best(turns, about, taken, tries) {
    let top = null, ts = -99; for (let i = 0; i < tries + 2; i++) { const o = this.parse(await this.gen(turns, { max: 130, temp: 0.8 + i * 0.05 })), s = this.judge(o, about, taken); if (s > ts) { ts = s; top = o; } if (i >= tries - 1 && ts > -1) break; }
    if (ts < -5) return null; return { name: top.name.replace(/[.,;:]+$/, ''), what: top.what.replace(/\.$/, ''), nature: top.nature.replace(/\.$/, ''), loves: top.loves.replace(/\.$/, ''), fears: top.fears.replace(/\.$/, ''), first: whole(top.says) };
  }
  hatch(text, taken, pri = 1) { return this.job(pri, () => this.best([['user', `Hatch: ${text}`]], vec(text), taken, MODELS[this.kind].tries)); }
  child(a, b, taken, pri = 1) { return this.job(pri, () => this.best([['user', `Child of ${short(a)} And ${short(b)}`]], vec(`${a.what} ${a.text} ${b.what} ${b.text}`), taken, MODELS[this.kind].tries)); }
  talk(c, knows, chat, onText) {   // chat: [[who, text]...] ending with the person
    const t = [['system', persona(c, knows)], ...chat.slice(-6).map(([w, x]) => [w === 'you' ? 'user' : 'assistant', x])], said = new Set(chat.filter(x => x[0] !== 'you').map(x => x[1].toLowerCase()));
    return this.job(0, async () => { for (let i = 0; i < 3; i++) { const s = whole(tidy(await this.gen(t, { max: 80, temp: 0.8 + i * 0.15, onText: i ? null : onText }))); if (s && !loopy(s) && !said.has(s.toLowerCase())) return s; } return null; });
  }
  night(c, ev, pri = 2) { return this.job(pri, async () => { for (let i = 0; i < 2; i++) { const s = whole(tidy(await this.gen([['system', persona(c)], ['user', `(Last night: ${ev}.)`]], { max: 70 }))); if (s && !loopy(s)) return s; } return null; }); }
  pair(a, b, what, pri = 3) {
    return this.job(pri, async () => { const s = tidy(await this.gen([['user', `${short(a)}\n${short(b)}\nThey ${what}.`]], { max: 110 })), out = []; for (const l of s.split('\n')) { const m = l.match(/^\s*([^:]{1,40}):\s*(.+)$/); if (!m) continue; const w = m[1].trim() === a.name ? a : m[1].trim() === b.name ? b : null; if (w && !out.some(o => o[1] === m[2])) out.push([w.id, whole(m[2])]); if (out.length > 4) break; } return out.length > 1 && new Set(out.map(o => o[0])).size > 1 ? out : null; });
  }
}

// ---- without a mind ----
// Every creature has a small language of its own from birth. This is what it speaks until words arrive.
export function babble(c, n, seed) {
  const r = rng(c.g.seed), C = 'b d g k l m n p t v w y z f'.split(' ').sort(() => r() - 0.5).slice(0, 5), V = ['a', 'e', 'i', 'o', 'u', 'oo', 'ee'].sort(() => r() - 0.5).slice(0, 3), E = ['', '', 'n', 'p', 'm', 'k'], q = rng(seed), word = () => { let w = ''; const k = 1 + q.int(3); for (let i = 0; i < k; i++) w += q.pick(C) + q.pick(V); return w + q.pick(E); };
  const o = []; for (let i = 0; i < n; i++) o.push(word()); const s = o.join(' '); return s[0].toUpperCase() + s.slice(1) + (c.g.t.lively > 0.6 ? '!' : q() < 0.3 ? '?' : '.');
}
export const babyName = c => { const s = babble(c, 1, c.g.seed + 1).replace(/[.!?]/, ''); return s.length < 4 ? s + s.toLowerCase() : s; };
