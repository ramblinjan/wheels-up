// What words mean, roughly, in 96 numbers. Runs instantly on anything: a table lookup and an average.
export class Words {
  constructor(buf) {
    const [n, d, vl] = new Uint32Array(buf, 0, 3);
    this.d = d; this.map = new Map();
    new TextDecoder().decode(new Uint8Array(buf, 12, vl)).trimEnd().split('\n').forEach((t, i) => this.map.set(t, i));
    this.s = new Float32Array(buf, 12 + vl, n); this.q = new Int8Array(buf, 12 + vl + n * 4, n * d);
  }
  static async load(url) { return new Words(await (await fetch(url)).arrayBuffer()); }
  tokens(text) {   // BERT wordpiece, lower case, accents removed
    const out = [];
    for (const w of text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9]+|[!?'&+%$£€-]/g) || []) {
      let i = 0; const parts = [];
      while (i < w.length) {
        let j = w.length, hit = -1;
        for (; j > i; j--) { const k = this.map.get((i ? '##' : '') + w.slice(i, j)); if (k !== undefined) { hit = k; break; } }
        if (hit < 0) break;
        parts.push(hit); i = j;
      }
      out.push(...parts);
    }
    return out;
  }
  vec(text) {
    const v = new Float32Array(this.d), { s, q, d } = this;
    for (const t of this.tokens(text)) { const k = s[t] / 127; for (let i = 0; i < d; i++) v[i] += q[t * d + i] * k; }
    return norm(v);
  }
}
export function norm(v) { let n = 0; for (const x of v) n += x * x; n = Math.sqrt(n) || 1; for (let i = 0; i < v.length; i++) v[i] /= n; return v; }
export const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
