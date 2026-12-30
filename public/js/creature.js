// One living thing: a body, limbs that place their own feet, a face that pays attention.
import * as T from '../vendor/three.js';
import { mesh } from './mesher.js';
import { shapeOf } from './shapes.js';
import { skin, eyeMat, mouthMat, SHELLS } from './skin.js';
import { part } from './parts.js';
import { rng, clamp, lerp, damp, smooth } from './util.js';
import { hexlab } from './genome.js';
const V = T.Vector3, tmp = new V(), tmp2 = new V(), M = new T.Matrix4(), Q = new T.Quaternion(), UP = new V(0, 1, 0), S = new V();
const limbG = new T.CylinderGeometry(1, 1, 1, 9, 1); limbG.translate(0, 0.5, 0); const footG = new T.SphereGeometry(1, 12, 9), eyeG = new T.SphereGeometry(1, 22, 16);
const LID = { wide: 0, soft: 0.16, narrow: 0.34, sleepy: 0.46 }, SPEED = { walk: 0.5, waddle: 0.38, scuttle: 0.95, hop: 0.6, slither: 0.34, drift: 0.3, float: 0.34, roll: 0.6 };

export class Creature {
  /** ground: (x, z) => height. quality 0..1 sets fur layers and mesh detail. */
  constructor(g, ground = () => 0, quality = 1) {
    this.g = g; this.ground = ground; const r = this.r = rng(g.seed + 5), s = this.s = shapeOf(g);
    this.scale = 0.42 + 0.62 * g.size; this.root = new T.Group(); this.body = new T.Group(); this.root.add(this.body); this.root.scale.setScalar(this.scale); this.root.userData.creature = this;
    const legs = this.legs = g.gait === 'roll' ? 0 : g.legs, spidery = legs >= 5 && g.gait === 'scuttle';
    this.legLen = legs ? (spidery ? 0.3 : g.shape === 'tall' || g.gait === 'hop' ? r.range(0.24, 0.36) : r.range(0.16, 0.3)) : 0;
    this.air = g.gait === 'float' ? 0.42 : g.gait === 'drift' ? 0.24 : 0;
    const step = (g.cover === 'stone' ? 0.13 : g.cover === 'paper' ? 0.11 : 0.062) / lerp(0.75, 1, quality);
    const geo = mesh(s.f, s.box, step), { m, U } = skin(g, s, false); this.U = U; this.mat = m;
    this.skin = new T.Mesh(geo, m); this.skin.castShadow = true; this.skin.receiveShadow = true; this.skin.frustumCulled = false; this.body.add(this.skin); this.fade = [];
    if (g.cover === 'fuzz' || g.cover === 'moss') {
      const sh = skin(g, s, true); Object.assign(sh.U, U); // same uniform objects drive every layer
      const inst = this.fur = new T.InstancedMesh(geo, sh.m, SHELLS); for (let i = 0; i < SHELLS; i++) inst.setMatrixAt(i, M.identity());
      inst.count = SHELLS; inst.receiveShadow = true; inst.frustumCulled = false; this.body.add(inst);
    }
    this.face(); this.limbs(spidery); this.dress();
    // state
    this.pos = new V(); this.vel = new V(); this.yaw = r() * 6.28; this.yawT = this.yaw; this.dest = null; this.phase = r() * 9; this.t = r() * 100; this.energy = g.t.lively;
    this.look = null; this.gaze = new V(0, 0, 1); this.sac = 0; this.blink = 1 + r() * 3; this.lid = 0; this.asleep = 0; this.sleepT = 0; this.talk = 0; this.talkT = 0; this.smile = 0.55; this.mood = 0.55; this.lean = new T.Vector2(); this.lv = new T.Vector2();
    this.sq = 1; this.sqv = 0; this.jump = 0; this.jv = 0; this.act = null; this.actT = 0; this.excite = 0; this.rollA = 0; this.grow = 1; this.last = new V(); this.hopT = 0; this.busy = 0; this.nod = 0; this.speedK = 1;
  }
  face() {
    const { g, s } = this, y = s.faceY, R = { wide: 0.125, soft: 0.112, narrow: 0.1, sleepy: 0.108 }[g.mood] * (g.shape === 'tall' || g.shape === 'tower' ? 0.92 : 1), n = g.eyes, spots = [];
    const wide = Math.min(0.17, Math.abs(s.side(y, 1) || 0.3) * 0.46) + 0.015;
    if (n === 1) spots.push([0, y, 1.55]); else if (n === 2) spots.push([-wide, y, 1], [wide, y, 1]); else if (n === 3) spots.push([-wide * 1.1, y - 0.02, 0.85], [wide * 1.1, y - 0.02, 0.85], [0, y + 0.13, 1]);
    else spots.push([-wide * 0.62, y, 0.9], [wide * 0.62, y, 0.9], [-wide * 1.55, y + 0.09, 0.6], [wide * 1.55, y + 0.09, 0.6], [0, y + 0.17, 0.6]);
    const { m, U } = eyeMat(g); this.eU = U; U.uSlant.value = g.mood === 'narrow' ? -0.42 : g.mood === 'sleepy' ? 0.12 : 0; U.uPupil.value = g.mood === 'wide' ? 0.42 : 0.52;
    this.eyes = new T.InstancedMesh(eyeG, m, spots.length); this.eyes.frustumCulled = false; this.eyes.castShadow = false; this.body.add(this.eyes);
    const fur = g.cover === 'fuzz' ? 0.045 : 0;
    this.eyeP = spots.map(([x, yy, k]) => ({ p: new V(x, yy, s.front(x, yy) - R * k * 0.3 + fur), r: R * k, tilt: x * 1.1 }));
    // mouth: a small patch laid on the skin
    const my = y - R * (n === 1 ? 2.1 : 1.75) - 0.02, mw = 0.15, mh = 0.105, pos = [], uv = [], idx = [], nx = 14, ny = 9;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, v = j / ny * 2 - 1, x = u * mw, yy = my + v * mh; pos.push(x, yy, s.front(x, yy) + 0.006 + (fur ? 0.02 : 0)); uv.push(u, v); if (i < nx && j < ny) { const o = j * (nx + 1) + i; idx.push(o, o + 1, o + nx + 2, o, o + nx + 2, o + nx + 1); } }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('muv', new T.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals();
    const mm = mouthMat(hexlab(g.c1)[0] < 0.42); Object.assign(mm.U, Object.fromEntries(['uSq', 'uH', 'uTw', 'uPh', 'uAmp', 'uWob', 'uLean', 'uTime'].map(k => [k, this.U[k]]))); this.mU = mm.U;
    this.mouth = new T.Mesh(q, mm.m); this.mouth.frustumCulled = false; this.body.add(this.mouth);
    this.U.uMouth.value.set(0, my + 0.02, s.front(0, my)); const cx = wide + 0.09, cy = y - R * 1.15; this.U.uCheek.value.set(cx, cy, s.front(cx, cy), 0.085);
    this.U.uBlush.value = { stone: 0, metal: 0.12, paper: 0.3, glass: 0.4 }[g.cover] ?? 0.42;
  }
  limbs(spidery) {
    const n = this.legs, { s, g } = this; this.feet = []; if (!n) return;
    const wood = g.cover === 'metal', mat = new T.MeshStandardMaterial({ color: new T.Color(g.c1).multiplyScalar(0.78), roughness: wood ? 0.35 : 0.75, metalness: wood ? 0.6 : 0 }), fm = new T.MeshStandardMaterial({ color: new T.Color(g.c2).multiplyScalar(0.92), roughness: 0.7 });
    this.limbM = new T.InstancedMesh(limbG, mat, n * 2); this.footM = new T.InstancedMesh(footG, fm, n); this.kneeM = new T.InstancedMesh(footG, mat, n);
    for (const k of [this.limbM, this.footM, this.kneeM]) { k.castShadow = true; k.frustumCulled = false; this.root.add(k); }
    const half = Math.abs(s.side(0.25, 1)) || 0.3, zl = s.long ? 0.55 : 0.26, thick = this.thick = spidery ? 0.03 : clamp(0.1 - n * 0.008, 0.035, 0.1);
    const rows = []; if (n === 1) rows.push([0, 0]); else if (n === 2) rows.push([-1, 0], [1, 0]); else { const per = Math.floor(n / 2); for (let i = 0; i < per; i++) { const z = per === 1 ? 0.7 : 1 - 2 * i / (per - 1); rows.push([-1, z], [1, z]); } if (n % 2) rows.push([0, per === 1 ? -0.9 : -1.15]); }
    rows.forEach(([x, z], i) => { const hx = x * half * 0.62, hz = z * zl - (s.long ? 0.12 : 0); this.feet.push({ hip: new V(hx, 0.14, hz), home: new V(x * (half * (spidery ? 1.55 : 0.68)), 0, hz * (spidery ? 1.7 : 1.05)), p: new V(), from: new V(), to: new V(), k: 1, grp: n <= 2 ? i % 2 : (i + (i >> 1)) % 2, knee: spidery ? 1 : 0.25 }); });
  }
  dress() {
    const { g, s, r } = this; this.parts = []; const top = s.top(0, 0), used = {};
    for (const n of [...g.parts].sort((a, b) => ['leaf', 'flower', 'steam'].includes(a) - ['leaf', 'flower', 'steam'].includes(b))) {
      const seed = rng(g.seed + n.length * 7), p = part(n, g, s, seed); if (!p) continue;
      const put = (q, x, y, z, sd = 1) => { q.anchor = new V(x, y, z); q.sd = sd; q.hold = new T.Group(); q.hold.position.copy(q.anchor); q.hold.add(q.g); if (sd < 0) q.hold.scale.x = -1; this.body.add(q.hold); this.parts.push(q); };
      const two = f => { f(p, 1); const o = part(n, g, s, rng(g.seed + n.length * 7)); f(o, -1); };
      const wh = p.where, hi = used.top ? 0.12 : 0;
      if (wh === 'top') { if (used.top && !['leaf', 'flower', 'steam'].includes(n)) continue; put(p, used.top ? 0.12 : 0, top - 0.03, used.top ? -0.12 : 0); used.top = 1; }
      else if (wh === 'over') put(p, 0, top + (n === 'umbrella' ? 0.62 : 0.55), 0);
      else if (wh === 'sides') two((q, sd) => { const y = s.faceY + (s.H - s.faceY) * 0.62, x = sd * Math.min(0.24, Math.abs(s.side(y, 1)) * 0.72 || 0.15); q.g.rotation.z = -0.28; put(q, x, (s.top(x, 0) || y) - 0.05, 0, sd); });
      else if (wh === 'back') { const y = Math.min(0.4, s.H * 0.4); put(p, 0, y, s.back(y) + 0.04); }
      else if (wh === 'shoulders') two((q, sd) => { const y = Math.min(s.H * 0.55, 0.75); put(q, (s.side(y, 1) || 0.3) * 0.82 * sd, y, -0.1, sd); });
      else if (wh === 'wheels') two((q, sd) => put(q, ((s.side(0.2, 1) || 0.35) + 0.05) * sd, 0.12, 0, sd)) , this.parts.slice(-2).forEach(q => { q.g.rotation.y = 1.5708; });
      else if (wh === 'shell') { const y = s.long ? 0.55 : s.H * 0.6; put(p, 0, y + 0.08, s.long ? -0.2 : (s.back(y) || -0.2) + 0.08); p.g.scale.setScalar(s.long ? 1.1 : 0.9); }
      else if (wh === 'surface') {
        const a = this.skin.geometry.attributes, pts = [], nn = a.position.count, k = 26;
        for (let i = 0, tries = 0; pts.length < k && tries < 600; tries++) { i = seed.int(nn); const q = new V().fromBufferAttribute(a.position, i), nrm = new V().fromBufferAttribute(a.normal, i); if (q.y < 0.3 || nrm.z > 0.35 && q.y < s.H * 0.86 || pts.some(o => o[0].distanceTo(q) < 0.15)) continue; pts.push([q, nrm]); }
        if (pts.length) { p.g.add(p.make(pts)); put(p, 0, 0, 0); p.fixed = 1; }
      }
      p.name = n;
    }
  }
  deform(v) {
    const U = this.U, sq = U.uSq.value, s = 1 / Math.sqrt(sq); v.set(v.x * s, v.y * sq, v.z * s); const h = Math.max(v.y / this.s.H, 0), a = U.uTw.value * h, c = Math.cos(a), q = Math.sin(a), x = v.x, z = v.z;
    v.x = c * x - q * z; v.z = q * x + c * z;   // same as the shader
    v.x += this.lean.x * h * h; v.z += this.lean.y * h * h; v.x += Math.sin(v.z * 3.4 - U.uPh.value) * U.uAmp.value; return v;
  }
  place(x, z) { this.pos.set(x, this.ground(x, z), z); this.last.copy(this.pos); for (const f of this.feet) { this.footHome(f, f.p); f.k = 1; } return this; }
  footHome(f, out, ahead = 0) { const k = this.scale, c = Math.cos(this.yaw), s = Math.sin(this.yaw), x = f.home.x * k, z = f.home.z * k; out.set(this.pos.x + c * x + s * z + this.vel.x * ahead, 0, this.pos.z - s * x + c * z + this.vel.z * ahead); out.y = this.ground(out.x, out.z); return out; }
  goTo(x, z, k = 1) { this.dest = [x, z]; this.speedK = k; }
  stop() { this.dest = null; }
  do(name) { this.act = name; this.actT = 0; if (name === 'jump') this.jv = 2.6; if (name === 'startle') { this.jv = 1.8; this.sqv = 3; } if (name === 'laugh') this.excite = 1; }
  /** head position in the world, for bubbles and cameras */
  head(out = new V(), up = 0) { return out.set(0, this.s.H + up, 0).multiplyScalar(this.scale).add(tmp.set(this.pos.x, this.pos.y + (this.bodyY || 0) * this.scale, this.pos.z)); }
  center(out = new V()) { return out.set(this.pos.x, this.pos.y + ((this.bodyY || 0) + this.s.faceY * 0.85) * this.scale, this.pos.z); }
  update(dt, cam) {
    dt = Math.min(dt, 0.05); this.t += dt; const { g, U, t } = this, awake = 1 - this.asleep; this.asleep = damp(this.asleep, this.sleepT, 1.6, dt); this.actT += dt; this.excite = Math.max(0, this.excite - dt * 0.4);
    // travel
    let sp = 0; const want = SPEED[g.gait] * (0.7 + this.energy * 0.6) * this.speedK;
    if (this.dest && this.sleepT < 0.5) {
      const dx = this.dest[0] - this.pos.x, dz = this.dest[1] - this.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.12) this.dest = null; else { this.yawT = Math.atan2(dx, dz); const off = Math.abs(wrap(this.yawT - this.yaw)); sp = want * clamp(d * 2.5, 0.25, 1) * (off > 1.2 ? 0.1 : 1); if (g.gait === 'scuttle') sp *= Math.sin(t * 2.1 + this.phase) > -0.45 ? 1.25 : 0.05; if (g.gait === 'hop') sp *= this.jump > 0.001 ? 1.7 : 0.05; }
    } else if (this.look && !this.dest && awake > 0.5) { const a = Math.atan2(this.look.x - this.pos.x, this.look.z - this.pos.z); if (Math.abs(wrap(a - this.yawT)) > 0.6 || this.face2) this.yawT = a; }
    const turn = wrap(this.yawT - this.yaw); this.yaw += turn * (1 - Math.exp(-dt * (g.gait === 'scuttle' ? 8 : 4))); this.vel.set(Math.sin(this.yaw) * sp, 0, Math.cos(this.yaw) * sp);
    this.pos.addScaledVector(this.vel, dt); const gy = this.ground(this.pos.x, this.pos.z); this.pos.y = damp(this.pos.y, gy, 14, dt); const mv = clamp(sp / want || 0); this.mv = damp(this.mv || 0, mv, 8, dt); this.phase += dt * (3 + 6 * this.mv) * (g.gait === 'scuttle' ? 1.8 : 1.1);
    // jumping: hoppers use it to travel
    if (g.gait === 'hop' && this.dest && this.jump <= 0 && this.sleepT < 0.5) { this.hopT -= dt; if (this.hopT <= 0) { this.jv = 1.9 + g.size * 0.4; this.hopT = 0.16; this.sqv = 2; } }
    if (this.jump > 0 || this.jv > 0) { this.jump += this.jv * dt; this.jv -= 9 * dt; if (this.jump <= 0) { this.sqv -= clamp(-this.jv * 1.3, 0, 4.5); this.jump = 0; this.jv = 0; } }
    // feet
    const st = 0.2 * this.scale + sp * 0.12, dur = clamp(0.24 - sp * 0.1, 0.09, 0.26); let sup = 0;
    for (const f of this.feet) {
      this.footHome(f, tmp, sp > 0.02 ? dur * 0.9 : 0);
      if (this.jump > 0.01) { f.p.x = damp(f.p.x, tmp.x, 18, dt); f.p.z = damp(f.p.z, tmp.z, 18, dt); f.p.y = tmp.y + this.jump * this.scale * 0.75; f.k = 1; continue; }
      if (f.k < 1) { f.k = Math.min(1, f.k + dt / dur); f.to.lerp(tmp, 0.3); f.p.lerpVectors(f.from, f.to, smooth(0, 1, f.k)); f.p.y = lerp(f.from.y, f.to.y, f.k) + Math.sin(f.k * Math.PI) * 0.11 * this.scale; }
      else { f.p.y = this.ground(f.p.x, f.p.z); const d = Math.hypot(f.p.x - tmp.x, f.p.z - tmp.z), other = this.feet.some(o => o !== f && o.k < 0.55 && o.grp !== f.grp); if (d > st * (sp > 0.02 ? 1 : 0.45) && (!other || d > st * 2.6)) { f.k = 0; f.from.copy(f.p); f.to.copy(tmp); } }
      sup += f.k < 1 ? 1 : 0;
    }
    // body
    const breathe = Math.sin(t * lerp(1.7, 1.0, this.asleep)) * lerp(0.014, 0.034, this.asleep); let bob = 0, rollZ = 0, amp = 0, tw = 0, pitch = 0, wantLx = 0, wantLz = -sp * 0.1;
    if (g.gait === 'waddle') { rollZ = Math.sin(this.phase) * 0.17 * this.mv; bob = Math.abs(Math.cos(this.phase)) * 0.05 * this.mv; } else if (g.gait === 'walk') { bob = Math.abs(Math.sin(this.phase)) * 0.045 * this.mv; rollZ = Math.sin(this.phase) * 0.05 * this.mv; }
    if (g.gait === 'slither') { amp = 0.028 + 0.075 * this.mv; if (!this.s.long) { amp *= 0.4; wantLx += Math.sin(this.phase * 0.7) * 0.09; } }
    if (this.air) { bob = (Math.sin(t * 1.1 + g.seed % 7) * 0.07 + this.air) * lerp(1, 0.3, this.asleep); wantLx += Math.sin(t * 0.8) * 0.05; }
    if (this.air || g.gait === 'slither') this.U.uPh.value += dt * (2 + 5 * this.mv);
    if (g.gait === 'roll') { this.rollA += sp * dt / (0.5 * this.scale); if (!this.dest) { const n = Math.round(this.rollA / 6.2832) * 6.2832; this.rollA = damp(this.rollA, n, 4, dt); } pitch = this.rollA; }
    const a = this.act, at = this.actT;
    if (a === 'nod') { this.nod = Math.sin(at * 9) * Math.exp(-at * 2) * 0.24; if (at > 1.4) this.act = null; } else if (a === 'shake') { tw = Math.sin(at * 14) * Math.exp(-at * 2.2) * 0.5; if (at > 1.4) this.act = null; }
    else if (a === 'spin') { this.yaw = this.yawT = this.yaw + dt * 9 * Math.max(0, 1 - at / 1.1); if (at > 1.1) this.act = null; } else if (a === 'laugh') { this.sqv += Math.sin(at * 26) * 1.1 * Math.exp(-at); if (at > 1.6) this.act = null; } else if (a === 'shiver') { wantLx += Math.sin(at * 60) * 0.03; if (at > 1.5) this.act = null; } else if (a) { if (at > 1) this.act = null; }
    this.talk = damp(this.talk, this.talkT, 22, dt);
    this.sqv += (1 - this.sq) * 190 * dt - this.sqv * 11 * dt; this.sq = clamp(this.sq + this.sqv * dt, 0.55, 1.5);
    this.lv.x += ((wantLx - this.lean.x) * 90 - this.lv.x * 9) * dt; this.lv.y += ((wantLz + this.nod - this.lean.y) * 90 - this.lv.y * 9) * dt; this.lean.x += this.lv.x * dt; this.lean.y += this.lv.y * dt;
    const drop = this.asleep * this.legLen * 0.78, sit = this.legLen - drop;
    U.uSq.value = this.sq * (1 + breathe + this.talk * 0.05) * lerp(1, 0.9, this.asleep); U.uAmp.value = amp; U.uTw.value = damp(U.uTw.value, tw, 20, dt); U.uLean.value.copy(this.lean); U.uWob.value = damp(U.uWob.value, g.cover === 'wet' || g.cover === 'cloud' ? clamp(this.mv * 0.5 + Math.abs(this.sqv) * 0.2) : 0, 5, dt);
    this.bodyY = sit + bob + this.jump; this.root.position.set(this.pos.x, this.pos.y, this.pos.z); this.root.rotation.y = this.yaw; this.root.scale.setScalar(this.scale * this.grow);
    const c = g.gait === 'roll' ? 0.5 : 0; this.body.rotation.set(pitch + this.asleep * 0.04, 0, rollZ); this.body.position.set(0, this.bodyY + c * (1 - Math.cos(pitch)), -c * Math.sin(pitch));
    this.drawLimbs(); this.drawFace(dt, cam);
    const e = clamp(this.mv * 0.6 + this.excite + (this.jump > 0.02 ? 0.6 : 0)) * awake, roll = this.dist = (this.dist || 0) + sp * dt * 5;
    for (const p of this.parts) { if (p.tick) p.tick(t, e, p.sd, roll); if (p.fixed) { p.hold.scale.set(1 / Math.sqrt(U.uSq.value), U.uSq.value, 1 / Math.sqrt(U.uSq.value)); continue; } p.hold.position.copy(this.deform(tmp.copy(p.anchor))); p.hold.rotation.z = -this.lean.x * 1.4 * p.lag - this.lv.x * 0.05 * p.lag; p.hold.rotation.x = this.lean.y * 1.4 * p.lag + this.lv.y * 0.05 * p.lag; p.hold.rotation.y = -U.uTw.value * clamp(p.anchor.y / this.s.H); }
  }
  drawLimbs() {
    if (!this.feet.length) return; const inv = 1 / (this.scale * this.grow || 1e-3), c = Math.cos(-this.yaw), s = Math.sin(-this.yaw), th = this.thick;
    this.feet.forEach((f, i) => {
      const hip = tmp.copy(f.hip); this.deform(hip).applyEuler(this.body.rotation).add(this.body.position);
      const dx = f.p.x - this.pos.x, dz = f.p.z - this.pos.z, ft = tmp2.set((c * dx + s * dz) * inv, (f.p.y - this.pos.y) * inv + th * 0.7, (-s * dx + c * dz) * inv);
      const knee = new V().addVectors(hip, ft).multiplyScalar(0.5), out = f.hip.x === 0 ? 0 : Math.sign(f.hip.x); knee.x += out * 0.16 * f.knee; knee.y += 0.3 * f.knee * (f.knee > 0.5 ? 1 : 0); knee.z += f.knee > 0.5 ? 0 : 0.07;
      const seg = (a, b, j, r0) => { S.subVectors(b, a); const l = S.length() || 1e-4; Q.setFromUnitVectors(UP, S.multiplyScalar(1 / l)); M.compose(a, Q, new V(r0, l, r0)); this.limbM.setMatrixAt(j, M); };
      seg(hip, knee, i * 2, th); seg(knee, ft, i * 2 + 1, th * 0.86); M.compose(knee, Q.identity(), S.setScalar(th * 0.98)); this.kneeM.setMatrixAt(i, M);
      const k = th * (f.knee > 0.5 ? 1.3 : 1.35); M.compose(S.set(ft.x, ft.y - th * 0.12, ft.z + k * 0.35), Q.identity(), new V(k, k * 0.68, k * 1.45)); this.footM.setMatrixAt(i, M);
    });
    this.limbM.instanceMatrix.needsUpdate = this.footM.instanceMatrix.needsUpdate = this.kneeM.instanceMatrix.needsUpdate = true;
  }
  drawFace(dt, cam) {
    const { eU, mU, g } = this; const look = this.look || null; this.sac -= dt;
    // where the eyes point, in body space
    if (look) { tmp.copy(look).sub(this.center(tmp2)); const c = Math.cos(-this.yaw), s = Math.sin(-this.yaw), x = c * tmp.x + s * tmp.z, z = -s * tmp.x + c * tmp.z; const l = Math.hypot(x, tmp.y, z) || 1; tmp.set(x / l, tmp.y / l, Math.max(z / l, 0.35)); } else tmp.set(this.gx || 0, this.gy || 0, 1);
    if (this.sac < 0) { this.sac = 0.5 + this.r() * 2.4; const k = look ? 0.06 : 0.55; this.sx = this.r.gauss() * k; this.sy = this.r.gauss() * k * 0.5; }
    tmp.x = clamp(tmp.x + (this.sx || 0), -0.75, 0.75); tmp.y = clamp(tmp.y + (this.sy || 0), -0.6, 0.6); this.gaze.lerp(tmp.normalize(), 1 - Math.exp(-dt * 22)); eU.uGaze.value.copy(this.gaze);
    this.blink -= dt; let b = 0; if (this.blink < 0.16) b = Math.sin(clamp(1 - this.blink / 0.16) * Math.PI); if (this.blink < 0) this.blink = this.r() < 0.15 ? 0.3 : 1.6 + this.r() * 4.5;
    const base = LID[g.mood] * (1 - this.excite * 0.8); eU.uLid.value = Math.max(lerp(base, 1.0, this.asleep), b); eU.uLow.value = damp(eU.uLow.value, this.act === 'laugh' ? 0.75 : clamp(this.mood - 0.6) * 0.9, 9, dt);
    this.smile = damp(this.smile, this.act === 'laugh' ? 1 : this.mood * 1.7 - 0.55, 6, dt); mU.uSmile.value = this.smile; mU.uOpen.value = clamp(Math.max(this.talk, this.act === 'laugh' ? 0.7 : 0, this.asleep > 0.8 ? 0.12 + 0.1 * Math.sin(this.t) : 0));
    this.eyeP.forEach((e, i) => { this.deform(tmp.copy(e.p)); Q.setFromAxisAngle(UP, e.tilt); M.compose(tmp, Q, S.setScalar(e.r * (1 + this.excite * 0.08))); this.eyes.setMatrixAt(i, M); }); this.eyes.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.root.traverse(o => { if (o.geometry && ![limbG, footG, eyeG].includes(o.geometry)) o.geometry.dispose(); }); this.root.removeFromParent(); }
}
export const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
