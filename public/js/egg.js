// The egg listens. As you type, it turns into the colour and pattern of what you are saying.
import * as T from '../vendor/three.js';
import { mesh } from './mesher.js'; import { skin } from './skin.js'; import { clamp, damp, rng } from './util.js';
const V = T.Vector3, H = 0.86;
const f = (x, y, z) => { const t = clamp(y / H), r = 0.31 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) * (1.13 - 0.3 * t); const d = Math.hypot(x, z) - r; return y < 0 || y > H ? Math.max(d, Math.abs(y - H / 2) - H / 2) + 0.01 : d * 0.8; };
let G = null; const PAT = ['plain', 'stripes', 'spots', 'rings', 'checks', 'patches', 'freckles', 'fade'];
export class Egg {
  constructor(scene, at, r = rng(3)) {
    this.r = r; G = G || mesh(f, [-0.45, -0.08, -0.45, 0.45, H + 0.08, 0.45], 0.045); this.g = new T.Group(); this.g.position.copy(at); this.y0 = at.y; const base = { c1: '#f3e8d2', c2: '#d9b98c', pattern: 'freckles', cover: 'smooth', seed: 5 }; const { m, U } = skin(base, { H, long: false }, false); this.U = U; U.uBlush.value = 0; m.roughness = 0.42;
    this.m = new T.Mesh(G, m); this.m.castShadow = this.m.receiveShadow = true; this.g.add(this.m); scene.add(this.g); this.scene = scene; this.t = 0; this.wob = 0; this.heat = 0; this.c1 = new T.Color(base.c1); this.c2 = new T.Color(base.c2); this.pat = 6; this.scale = 1; this.pop = 0; this.pieces = null; this.cracks = 0; this.lt = new T.PointLight('#ffd9a0', 0, 3, 2); this.lt.position.y = 0.5; this.g.add(this.lt);
  }
  become(g) { if (!g) { this.c1.set('#f3e8d2'); this.c2.set('#d9b98c'); this.pat = 6; this.heatT = 0; return; } this.c1.set(g.c1); this.c2.set(g.c2); this.pat = PAT.indexOf(g.pattern); this.heatT = 0.35; this.glow = g.cover === 'glow'; this.spec = { wet: 0.12, glass: 0.08, metal: 0.25, stone: 0.95, fuzz: 0.9 }[g.cover] ?? 0.42; this.met = g.cover === 'metal' ? 0.8 : 0; }
  nudge(k = 1) { this.wob = Math.min(this.wob + 0.5 * k, 1.6); }
  crack() { this.cracks++; this.wob = 2.2; this.U.uFlash.value = 0.5; }
  update(dt) {
    this.t += dt; const U = this.U, t = this.t; this.wob = damp(this.wob, 0.05 + 0.06 * this.cracks, 2.2, dt); this.heat = damp(this.heat, (this.heatT || 0) + this.cracks * 0.25, 4, dt); const every = Math.max(0, Math.sin(t * 0.9)) ** 14 * 0.25, a = this.wob + every;
    U.uC1.value.lerp(this.c1, 1 - Math.exp(-dt * 5)); U.uC2.value.lerp(this.c2, 1 - Math.exp(-dt * 5)); if (U.uPat.value !== this.pat) { this.sw = (this.sw || 0) + dt; if (this.sw > 0.1) { U.uPat.value = this.pat; this.sw = 0; U.uFlash.value = 0.18; } }
    U.uFlash.value = damp(U.uFlash.value, 0, 5, dt); U.uGlow.value = this.heat * 0.5 * (1 + 0.3 * Math.sin(t * 3)); this.m.material.roughness = damp(this.m.material.roughness, this.spec ?? 0.42, 4, dt); this.m.material.metalness = damp(this.m.material.metalness, this.met || 0, 4, dt); this.lt.intensity = this.heat * 1.6; this.lt.color.copy(U.uC1.value);
    this.m.rotation.z = Math.sin(t * 15) * 0.13 * a; this.m.rotation.x = Math.sin(t * 12.3 + 1) * 0.09 * a; U.uSq.value = 1 + Math.sin(t * 2.2) * 0.012 + Math.sin(t * 19) * 0.03 * a; this.pop = Math.min(1, this.pop + dt * 1.6); this.m.scale.setScalar(this.scale * (1 - (1 - this.pop) ** 3) || 0.001);
  }
  burst() {   // the shell flies apart
    const g = G.toNonIndexed(), p = g.attributes.position, r = this.r, seeds = Array.from({ length: 16 }, () => new V(r.gauss() * 0.2, r() * H, r.gauss() * 0.2)), b = seeds.map(() => []), v = new V(); for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i); let k = 0, d = 9; seeds.forEach((s, j) => { const q = s.distanceTo(v); if (q < d) { d = q; k = j; } }); for (let j = 0; j < 3; j++) b[k].push(p.getX(i + j), p.getY(i + j), p.getZ(i + j)); }
    const m = new T.MeshStandardMaterial({ color: this.U.uC1.value.clone().lerp(new T.Color('#fff'), 0.25), roughness: 0.6, side: T.DoubleSide }); this.g.remove(this.m); this.lt.intensity = 0;
    this.pieces = b.filter(x => x.length).map(x => { const c = new V(), n = x.length / 3; for (let i = 0; i < n; i++) c.add(v.set(x[i * 3], x[i * 3 + 1], x[i * 3 + 2])); c.multiplyScalar(1 / n); const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(x.map((k, i) => k - c.getComponent(i % 3)), 3)); q.computeVertexNormals(); const k = new T.Mesh(q, m); k.castShadow = true; k.position.copy(c); this.g.add(k); return { k, v: new V(c.x * 5 + r.gauss() * 0.4, 1.6 + r() * 2.2 + c.y, c.z * 5 + r.gauss() * 0.4), w: new V(r.gauss() * 6, r.gauss() * 6, r.gauss() * 6) }; }); this.age = 0;
  }
  updatePieces(dt, ground) { this.age += dt; for (const p of this.pieces) { p.v.y -= 8 * dt; p.k.position.addScaledVector(p.v, dt); const y = ground(this.g.position.x + p.k.position.x, this.g.position.z + p.k.position.z) - this.g.position.y + 0.03; if (p.k.position.y < y) { p.k.position.y = y; p.v.multiplyScalar(0.3); p.v.y *= -0.6; p.w.multiplyScalar(0.3); } p.k.rotation.x += p.w.x * dt; p.k.rotation.y += p.w.y * dt; p.k.rotation.z += p.w.z * dt; p.k.scale.setScalar(clamp((3.2 - this.age) / 0.8)); } if (this.age > 3.2) { this.dispose(); return true; } }
  dispose() { this.scene.remove(this.g); }
}
