// The stage: renderer, camera, bodies on the island, and what they do when nobody is telling them anything.
import * as T from '../vendor/three.js';
import { Creature, wrap } from './creature.js'; import { Island, height, inside, spot, NEST, POND, pondD } from './island.js'; import { Egg } from './egg.js';
import { rng, clamp, lerp, damp, smooth } from './util.js'; import * as L from './life.js'; import { SHELLS } from './skin.js';
const V = T.Vector3, v1 = new V(), v2 = new V();
export class World {
  constructor(canvas, seed, opt = {}) {
    this.cv = canvas; const R = this.R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 0.97; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
    this.phone = Math.min(screen.width, screen.height) < 600 || /Mobi|Android/i.test(navigator.userAgent); this.q = opt.q ?? (this.phone ? 0.55 : 1); this.dpr = opt.dpr || Math.min(devicePixelRatio || 1, this.phone ? 2 : 2); this.top = this.dpr; this.s = new T.Scene(); this.cam = new T.PerspectiveCamera(30, 1, 0.1, 120); this.I = new Island(this.s, R, this.q, seed); this.I.cam = this.cam; this.r = rng(seed + 7);
    this.b = new Map(); this.eggs = []; this.dead = []; this.t = 50; this.az = 0.12; this.el = 0.34; this.d = 19; this.at = new V(0, 0.1, 0); this.want = { az: this.az, el: this.el, d: this.d, at: this.at.clone() }; this.focus = null; this.pad = 0; this.padv = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.ptr = new V(0, 1, 9); this.items = new T.Group(); this.s.add(this.items); this.resize(); this.input(); addEventListener('resize', () => this.resize());
  }
  resize() { const w = innerWidth, h = innerHeight; this.R.setPixelRatio(this.dpr); this.R.setSize(w, h, false); this.cam.aspect = w / h; this.w = w; this.h = h; this.home = clamp(22 / Math.min(1.25, this.cam.aspect * 1.02), 17.5, 31); if (!this.focus && !this.touched) this.want.d = this.home; this.I.fly.material.uniforms.uPx.value = this.R.getPixelRatio(); }
  // ---- camera
  input() {
    const c = this.cv, P = new Map(); let moved = 0, pinch = 0;
    c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; c.classList.add('drag'); });
    c.addEventListener('pointermove', e => {
      this.ptrAt(e.clientX, e.clientY); const p = P.get(e.pointerId); if (!p) { c.classList.toggle('hit', e.pointerType === 'mouse' && !!this.pick(e.clientX, e.clientY)); return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); p[0] = e.clientX; p[1] = e.clientY; if (moved < 6) return;
      if (P.size === 1) { this.want.az -= dx * 0.0052; this.want.el = clamp(this.want.el + dy * 0.004, 0.08, 1.25); this.touched = 1; } else { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) this.zoom(pinch / d); pinch = d; }
    });
    const up = e => { if (!P.delete(e.pointerId)) return; pinch = 0; if (!P.size) c.classList.remove('drag'); if (e.type === 'pointerup' && moved < 8) this.onTap?.(this.pick(e.clientX, e.clientY)); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(clamp(e.deltaY, -80, 80) * 0.0022)); }, { passive: false });
  }
  zoom(k) { this.touched = 1; this.want.d = this.focus ? clamp(this.want.d * k, 1.8, 12) : clamp(this.want.d * k, 5, 38); }
  ptrAt(x, y) { v1.set(x / this.w * 2 - 1, 1 - y / this.h * 2, 0.5).unproject(this.cam).sub(this.cam.position).normalize(); const k = (0.6 - this.cam.position.y) / (v1.y || -0.01); this.ptr.copy(this.cam.position).addScaledVector(v1, clamp(k > 0 ? k : 12, 2, 24)); this.ptrT = this.t; }
  project(v) { v2.copy(v).project(this.cam); return [(v2.x + 1) / 2 * this.w, (1 - v2.y) / 2 * this.h, v2.z]; }
  pick(x, y) { let best = null, bd = 1; for (const [id, c] of this.b) { const p = this.project(c.center(v1)), rad = Math.max(24, c.scale * 0.62 * this.h / (2 * Math.tan(this.cam.fov * Math.PI / 360) * this.cam.position.distanceTo(c.pos))); const d = Math.hypot(p[0] - x, p[1] - y) / rad; if (d < bd) { bd = d; best = { id }; } } for (const e of this.eggs) { const p = this.project(v1.copy(e.g.position).setY(e.y0 + 0.4)); if (Math.hypot(p[0] - x, p[1] - y) < 34 && bd > 0.5) best = { egg: e }; } return best; }
  look(focus, d) { if (!this.focus && focus) this.back = { az: this.want.az, el: this.want.el, d: this.want.d }; this.focus = focus; if (focus) { this.want.d = d || (focus.body ? this.fit(focus) : 4.2 * (this.cam.aspect < 0.7 ? 1.25 : 1)); this.want.el = 0.16; if (focus.body) { focus.stop(); } } else { const b = this.back || {}; this.want.d = this.touched && b.d ? b.d : this.home; this.want.el = b.el ?? 0.34; this.want.at.set(0, 0.1, 0); } }
  /** far enough back to see all of it, bubble and all, on any shape of screen */
  fit(c) { const t = Math.tan(this.cam.fov * Math.PI / 360), k = c.scale, h = (c.s.H + c.legLen + 1.0) * k, w = (c.s.long ? 2.5 : 1.9) * k; return clamp(Math.max(h / (2 * t) / 0.62, w / (2 * t * this.cam.aspect) / 0.72) + k * 0.5, 2.4, 11); }
  /** a place for a tree: away from the others, the nest and the front of the island */
  plot() { let best = null, bs = -1; const r = this.r, trees = [...this.b.values()].filter(c => c.rec.rooted); for (let i = 0; i < 40; i++) { const [x, z] = spot(r, 0.65); let d = 3; for (const o of trees) d = Math.min(d, Math.hypot(o.pos.x - x, o.pos.z - z)); const s = d - Math.max(0, z - 0.4) * 0.5 + Math.hypot(x, z) * 0.06 - (Math.abs(x - NEST.x) < 0.9 && z > 0.5 ? 2 : 0); if (s > bs) { bs = s; best = [x, z]; } } return best || spot(r, 0.7); }
  camera(dt) {
    const w = this.want, f = this.focus; if (f) { if (f.body) { f.center(w.at); w.at.y += f.scale * 0.12; } else w.at.copy(f); } if (!f && !this.touched && !this.calm) w.az = 0.12 + Math.sin(this.t * 0.05) * 0.16;
    const k = this.cut ? 1e3 : 2.6; this.cut = 0; this.az += wrap(w.az - this.az) * (1 - Math.exp(-dt * k * 1.5)); this.el = damp(this.el, w.el, k * 1.2, dt); this.d = damp(this.d, w.d, k, dt); this.at.lerp(w.at, 1 - Math.exp(-dt * k * 1.25)); const c = Math.cos(this.el), p = this.cam.position.set(this.at.x + Math.sin(this.az) * c * this.d, this.at.y + Math.sin(this.el) * this.d, this.at.z + Math.cos(this.az) * c * this.d);
    if (Math.hypot(p.x, p.z) < 7) p.y = Math.max(p.y, height(p.x, p.z) + 0.28); this.cam.lookAt(this.at); this.padv = damp(this.padv, this.pad, 5, dt); this.cam.setViewOffset(this.w, this.h, 0, this.padv * 0.5, this.w, this.h);
  }
  // ---- bodies
  add(rec, at) {
    let g = rec.g, gr = height; if (rec.rooted) { g = { ...g, legs: 0, gait: 'root', cover: 'cloud', mood: 'sleepy', c1: '#' + new T.Color(g.c1).lerp(new T.Color('#6f9f4a'), 0.45).getHexString(), parts: g.parts.filter(p => ['flower', 'leaf', 'antenna', 'crown', 'lamp', 'ears'].includes(p)), size: Math.max(g.size, 0.5) }; const th = 0.55 + g.size * 0.35; gr = (x, z) => height(x, z) + th; }
    const c = new Creature(g, gr, this.phone ? 0.6 : 1); c.id = rec.id; c.rec = rec; const p = at || (rec.x !== undefined && (rec.rooted ? rec.plot : inside(rec.x, rec.z)) ? [rec.x, rec.z] : rec.rooted ? this.plot() : spot(this.r, 1.1)); if (rec.rooted) rec.plot = 1; rec.x = +p[0].toFixed(2); rec.z = +p[1].toFixed(2); c.place(...p); c.brain = { next: this.r() * 4, st: 'idle' }; this.s.add(c.root); this.b.set(rec.id, c);
    if (rec.rooted) { const th = 0.55 + g.size * 0.35, m = new T.Mesh(new T.CylinderGeometry(0.1, 0.17, th + 0.3, 9, 3), new T.MeshStandardMaterial({ color: '#7d5b41', roughness: 1 })); m.position.set(p[0], height(...p) + th / 2, p[1]); m.castShadow = true; this.s.add(m); c.trunk = m; c.sleepT = c.asleep = 1; c.yaw = c.yawT = this.r.range(-0.8, 0.8); }
    return c;
  }
  remove(id) { const c = this.b.get(id); if (!c) return; c.dispose(); c.trunk?.removeFromParent(); this.b.delete(id); }
  addEgg(k = 0, x = null) { const o = [[0, 0], [0.19, -0.1], [-0.18, -0.12], [0.02, 0.2]][k] || [0, 0], e = new Egg(this.s, new V(NEST.x + o[0] * (x ? 1 : 1), height(NEST.x, NEST.z) + 0.03, NEST.z + o[1]), rng(k + 3)); if (k) { e.scale = 0.72; } e.slot = k; this.eggs.push(e); return e; }
  dropEgg(e) { this.eggs = this.eggs.filter(x => x !== e); if (e.pieces) this.dead.push(e); else e.dispose(); }
  setItems(l) {
    this.items.clear(); const M = {}; const mk = (k, m) => M[k] || (M[k] = m()); let i = 0; for (const it of l) {
      const r = rng(it.s), [x, z] = spot(r, 0.5), g = new T.Group(); g.position.set(x, height(x, z), z); i++;
      if (it.k === 'pebble') { const n = 2 + r.int(3); let y = 0.02; for (let j = 0; j < n; j++) { const s = 0.11 - j * 0.022, m = new T.Mesh(mk('pg', () => new T.SphereGeometry(1, 10, 7)), new T.MeshStandardMaterial({ color: new T.Color('#a59a90').lerp(new T.Color(r.pick(['#d9cdb8', '#77808e', '#c08f78'])), r()), roughness: 0.8 })); m.scale.set(s, s * 0.6, s * 0.9); m.position.y = y += s * 0.55; y += s * 0.45; m.castShadow = true; g.add(m); } }
      else if (it.k === 'flower') { const col = r.pick(['#f7a8bd', '#ffffff', '#f5d54a', '#a891e0', '#ee8434']); for (let j = 0; j < 4 + r.int(4); j++) { const a = r() * 6.28, d = r() * 0.28, h = 0.16 + r() * 0.12, s = new T.Mesh(mk('sg', () => { const q = new T.CylinderGeometry(0.007, 0.01, 1, 5); q.translate(0, 0.5, 0); return q; }), mk('sm', () => new T.MeshStandardMaterial({ color: '#5c8a45' }))); s.scale.y = h; s.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); g.add(s); const f = new T.Mesh(mk('fg', () => { const q = []; for (let k = 0; k < 6; k++) { const e = new T.SphereGeometry(0.028, 6, 5); e.scale(1.5, 0.4, 0.8); e.translate(0.04, 0, 0); e.rotateY(k * 1.047); q.push(e); } return T.mergeGeometries(q); }), mk('f' + col, () => new T.MeshStandardMaterial({ color: col, roughness: 0.8 }))); f.position.set(s.position.x, h, s.position.z); f.rotation.set(0.5, r() * 6, 0); const e = new T.Mesh(mk('cg', () => new T.SphereGeometry(0.022, 7, 6)), mk('cm', () => new T.MeshStandardMaterial({ color: '#e8a92e' }))); e.position.y = 0.012; f.add(e); g.add(f); } }
      else if (it.k === 'mushroom') { for (let j = 0; j < 7; j++) { const a = j / 7 * 6.28, s = 0.7 + r() * 0.6, st = new T.Mesh(mk('mg', () => { const q = new T.CylinderGeometry(0.018, 0.024, 0.1, 7); q.translate(0, 0.05, 0); return q; }), mk('mm', () => new T.MeshStandardMaterial({ color: '#f4e6c8' }))), k = new T.Mesh(mk('kg', () => new T.SphereGeometry(0.055, 12, 6, 0, 6.283, 0, 1.6)), mk('km', () => new T.MeshStandardMaterial({ color: '#d8503f', roughness: 0.5 }))); k.position.y = 0.09; k.castShadow = true; st.add(k); st.scale.setScalar(s); st.position.set(Math.cos(a) * 0.32, height(x + Math.cos(a) * 0.32, z + Math.sin(a) * 0.32) - g.position.y, Math.sin(a) * 0.32); g.add(st); } }
      else { const p = new T.Mesh(new T.CylinderGeometry(0.012, 0.016, 0.7, 6), new T.MeshStandardMaterial({ color: '#8a6a48' })); p.position.y = 0.35; p.castShadow = true; g.add(p); const q = new T.PlaneGeometry(0.3, 0.17, 8, 2), m = new T.Mesh(q, new T.MeshStandardMaterial({ color: r.pick(['#d8402f', '#3f7bd0', '#eda92f', '#dd6a80']), side: T.DoubleSide })); m.position.set(0.16, 0.6, 0); m.castShadow = true; m.userData.flag = q.attributes.position.array.slice(); g.add(m); }
      this.items.add(g);
    }
  }
  /** how busy the head of one of them is; talk and news set this so that wandering doesn't interrupt */
  hold(c, on) { c.held = on; if (on) c.stop(); }
  think(c, dt) {
    const b = c.brain; if (c.rec.rooted || c.held) { return; } b.next -= dt; const late = this.night > 0.6 && !this.party, nap = late && c !== this.focus && !(c.wakeT > this.t); c.sleepT = nap ? 1 : 0; if (nap) { c.look = null; c.stop(); return; }
    if (this.ptrT > this.t - 1.6 && c.pos.distanceTo(this.ptr) < 3.2) { c.look = this.ptr; } else if (b.see && b.st === 'idle') c.look = b.see; else if (!c.dest) c.look = null;
    if (b.next > 0 || c.dest) return; const r = this.r, q = r();
    if (q < 0.5) { const [x, z] = (() => { for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = r.range(0.6, 2.6), x = c.pos.x + Math.cos(a) * d, z = c.pos.z + Math.sin(a) * d; if (inside(x, z, 1) && this.clear(c, x, z)) return [x, z]; } return spot(r, 1.2); })(); this.walk(c, x, z); b.next = r.range(1.5, 6); b.st = 'walk'; b.see = null; }
    else if (q < 0.68) { const o = [...this.b.values()].filter(o => o !== c && !o.rec.rooted); if (o.length) { const p = r.pick(o); b.see = p.head(new V()); c.look = b.see; } b.st = 'idle'; b.next = r.range(2, 5); }
    else if (q < 0.76) { c.do(r.pick(['jump', 'spin', 'nod', 'shiver', 'jump'])); b.next = r.range(2, 5); b.st = 'idle'; } else { b.st = 'idle'; b.see = r() < 0.4 ? this.cam.position : null; b.next = r.range(2, 7); }
  }
  clear(c, x, z) { for (const o of this.b.values()) if (o !== c && Math.hypot(o.pos.x - x, o.pos.z - z) < (o.scale + c.scale) * 0.55) return false; return Math.hypot(x - NEST.x, z - NEST.z) > 0.75; }
  /** walk there, going round the pond */
  walk(c, x, z, k = 1) { const n = 8; for (let i = 1; i < n; i++) { const t = i / n, px = lerp(c.pos.x, x, t), pz = lerp(c.pos.z, z, t); if (pondD(px, pz) < 1.05 && !c.air) { const a = Math.atan2(pz - POND.z, px - POND.x) || 0.5; const dir = [POND.x + Math.cos(a) * POND.r * 1.6, POND.z + Math.sin(a) * POND.r * 1.6]; const h = Math.hypot(...dir) < 6 ? dir : [POND.x + 2, POND.z + 1]; c.goTo(h[0], h[1], k); c.via = [x, z, k]; return; } } c.via = null; c.goTo(x, z, k); }
  arrived(c) { return !c.dest && !c.via; }
  setNight(n) { this.night = n; }
  update(dt) {
    this.t += dt; const l = [...this.b.values()];
    for (const c of l) {
      this.think(c, dt); if (!c.dest && c.via) { const v = c.via; c.via = null; c.goTo(...v); }
      if (!c.rec.rooted) { for (const o of l) if (o !== c && !o.rec.rooted) { const dx = c.pos.x - o.pos.x, dz = c.pos.z - o.pos.z, d = Math.hypot(dx, dz) || 0.01, m = (c.scale + o.scale) * 0.42; if (d < m) { const k = (m - d) * 0.5 * Math.min(1, dt * 6); c.pos.x += dx / d * k; c.pos.z += dz / d * k; } } if (!c.air && pondD(c.pos.x, c.pos.z) < 1.05) { const a = Math.atan2(c.pos.z - POND.z, c.pos.x - POND.x); c.pos.x += Math.cos(a) * dt; c.pos.z += Math.sin(a) * dt; } const m = Math.hypot(c.pos.x, c.pos.z); if (!inside(c.pos.x, c.pos.z, 0.55) && m > 3) { c.pos.x -= c.pos.x / m * dt; c.pos.z -= c.pos.z / m * dt; } c.rec.x = +c.pos.x.toFixed(2); c.rec.z = +c.pos.z.toFixed(2); }
      c.update(dt, this.cam); if (c.fur) { const d = this.cam.position.distanceTo(c.pos), n = clamp(Math.round(SHELLS * (this.phone ? 0.7 : 1) * clamp(9 / d, 0.42, 1)), 5, SHELLS); c.fur.count = n; c.U.uN.value = n; }
    }
    for (const e of this.eggs) e.update(dt); this.dead = this.dead.filter(e => !e.updatePieces(dt, height));
    for (const g of this.items.children) for (const m of g.children) if (m.userData.flag) { const a = m.geometry.attributes.position, o = m.userData.flag; for (let i = 0; i < a.count; i++) { const x = o[i * 3] + 0.15; a.setZ(i, Math.sin(x * 14 - this.t * 5) * 0.035 * x * 5); } a.needsUpdate = true; }
    this.camera(dt); this.I.update(dt, this.t, l.filter(c => !c.rec.rooted).sort((a, b) => a.pos.distanceToSquared(this.cam.position) - b.pos.distanceToSquared(this.cam.position)));
  }
  render() { this.R.render(this.s, this.cam); }
  /** keep it smooth: fewer pixels when the machine is slow, more when there is room */
  pace(ms) { if (ms > 220) return; this.ema = lerp(this.ema || ms, ms, 0.06); this.pt = (this.pt || 0) + 1; if (this.pt < 70) return; if (this.ema > 25 && this.dpr > 0.8) { this.dpr = Math.max(0.8, this.dpr * 0.84); this.pt = 0; this.resize(); this.slow = (this.slow || 0) + 1; if (this.dpr < 1.05 && this.I.grassM.count > 5000) this.I.grassM.count *= 0.7; } else if (this.pt > 500 && this.ema < 17.6 && this.dpr < this.top && (this.slow || 0) < 4) { this.dpr = Math.min(this.top, this.dpr * 1.12); this.pt = 0; this.resize(); } }
}
/** small pictures for the book */
let PR = null;
export function portrait(rec, size = 208) {
  if (!PR) { const cv = document.createElement('canvas'), R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setSize(size, size, false); R.toneMapping = T.ACESFilmicToneMapping; const s = new T.Scene(), env = new T.Scene(); env.background = new T.Color('#bcd4e6'); const m = new T.Mesh(new T.SphereGeometry(3), new T.MeshBasicMaterial({ color: new T.Color(8, 7, 5) })); m.position.set(8, 12, 6); env.add(m); s.environment = new T.PMREMGenerator(R).fromScene(env, 0.03).texture; s.environmentIntensity = 0.8; const l = new T.DirectionalLight('#fff0d8', 2.6); l.position.set(2, 4, 5); s.add(l); PR = { cv, R, s, cam: new T.PerspectiveCamera(20, 1, 0.1, 50) }; }
  const c = new Creature(rec.g, () => 0, 0.7); c.place(0, 0); c.yaw = c.yawT = 0.32; c.look = new V(0.6, 0.8, 9); PR.s.add(c.root); for (let i = 0; i < 24; i++) c.update(1 / 30); const top = c.s.H * c.scale + c.bodyY * c.scale + (rec.g.parts.some(p => ['umbrella', 'raincloud'].includes(p)) ? 0.75 : rec.g.parts.length ? 0.32 : 0.05) * c.scale; const lo = c.air ? c.air * c.scale * 0.8 : 0; PR.cam.position.set(0, (top + lo) / 2 + 0.25, Math.max(top - lo, 1.05 * c.scale) * 3.5); PR.cam.lookAt(0, (top + lo) / 2, 0); PR.R.render(PR.s, PR.cam); const u = PR.cv.toDataURL('image/webp', 0.86); c.dispose(); return u;
}
