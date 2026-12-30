import * as T from '../vendor/three.js';
import { build, rays, shiftOf, pageOf, GAP } from './plates.js';
import { makeHall, ROOM, U, V, N, onSkin } from './hall.js';
import { makeLand } from './land.js';
import { SITE, jd, msOf, sunFrom, moonFrom, direction, transit, siderealDeg, separation, moonPhase } from './astro.js';
import { lineAt, SUN, FIRST, LAST } from './story.js';
import { makeUI } from './ui.js';
import { makeSound } from './sound.js';

const R = Math.PI / 180, $ = s => document.querySelector(s), q = new URLSearchParams(location.search);
document.body.classList.add('load');
const canvas = $('#c'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 600;
let gl; try { gl = new T.WebGLRenderer({ canvas, antialias: false, stencil: true, powerPreference: 'high-performance' }); } catch { $('#open').textContent = 'This page needs WebGL 2, which this browser has not made available.'; $('#open').classList.add('on'); document.body.classList.remove('load'); throw new Error('no webgl'); }
gl.toneMapping = T.NoToneMapping; gl.outputColorSpace = T.LinearSRGBColorSpace; gl.info.autoReset = true; T.ColorManagement.enabled = false;
let quality = +(q.get('dpr') || Math.min(devicePixelRatio || 1, small ? 1.75 : 1.5));

const pl = build(), hall = makeHall(pl), land = makeLand(), scene = new T.Scene(); scene.add(land.group, hall.group);
const cam = new T.PerspectiveCamera(50, 1, .02, 9000), ctl = new T.OrbitControls(cam, canvas);
Object.assign(ctl, { enableDamping: true, dampingFactor: .06, enablePan: true, rotateSpeed: .45, zoomSpeed: .6, minDistance: .15, maxDistance: 160, screenSpacePanning: true });
const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: small ? 2 : 4, stencilBuffer: true });
const comp = new T.EffectComposer(gl, rt); comp.addPass(new T.RenderPass(scene, cam));
const bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), .32, .55, 1.1); comp.addPass(bloom);
const out = new T.ShaderPass({ uniforms: { tDiffuse: { value: null }, uE: { value: 1 }, uT: { value: 0 }, uN: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse;uniform float uE,uT,uN;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32+uT);return fract(p.x*p.y);}
  void main(){vec3 c=texture2D(tDiffuse,v).rgb*uE;vec2 q=v-.5;c*=1.-.55*dot(q,q);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=(h(gl_FragCoord.xy)-.5)*(.012+.02*uN);gl_FragColor=vec4(c,1.);}` }); comp.addPass(out);
function size() { const w = innerWidth, h = innerHeight; gl.setPixelRatio(quality); gl.setSize(w, h, false); comp.setPixelRatio(quality); comp.setSize(w, h); cam.aspect = w / h; cam.fov = Math.max(50, Math.min(108, 2 * Math.atan(Math.tan(32.5 * R) / (w / h)) / R)); cam.updateProjectionMatrix(); hall.shared.uPx.value = 2 * Math.tan(cam.fov * R / 2) / (h * quality); land.u.uPx.value = quality; api.shift(); ui && ui.size(); }

// ---- time
const DAY = 86400000;
export const S = { j: jd(Date.now()), mode: 'live', speed: 0, noon: false, body: null, page: 0, total: 0, lat: SITE.lat, view: 'floor', obl: 0 };
const localMidnight = j => Math.floor(j + SITE.tz / 24 + .5) - .5 - SITE.tz / 24;
export const noonOf = j => transit(localMidnight(j) + .5 + (-SITE.lon / 360 + SITE.tz / 24));
const api = { holes: pl.inner.length / 2,
  S, noonOf,
  live() { Object.assign(S, { mode: 'live', speed: 0, noon: false, obl: 0 }); S.j = jd(Date.now()); },
  noonOn(j) { Object.assign(S, { mode: 'still', speed: 0, noon: false }); S.j = noonOf(j); },
  scrub(j) { Object.assign(S, { mode: 'scrub', speed: 0, noon: true, obl: 0 }); S.j = j; },
  day() { const n = noonOf(S.j); Object.assign(S, { mode: 'day', noon: false, obl: 0, end: n + .33 }); S.j = n - .30; if (S.view === 'skin') api.look('floor'); },
  year() { Object.assign(S, { mode: 'year', noon: true, obl: 0, end: S.j + 365.2422 }); if (S.view !== 'floor' && S.view !== 'light') api.look('floor'); },
  at(j, body) { Object.assign(S, { mode: 'still', speed: 0, noon: false, force: body, obl: 0 }); S.j = j; },
  run(j0, j1, secs, body) { Object.assign(S, { mode: 'run', noon: false, force: body, end: j1, speed: (j1 - j0) / secs, obl: 0 }); S.j = j0; },
  stop() { if (S.mode !== 'live') S.mode = 'still'; },
  shift() { const w = innerWidth, h = innerHeight; if (!$('#panel').hidden && w > 760) cam.setViewOffset(w, h, Math.min(210, w * .16), 0, w, h); else cam.clearViewOffset(); }, look, tilt(d) { S.obl = d; }, sound: null,
};

// ---- places to stand
const pageZ = f => hall.floorZ(f);
let tween = null, followZ = 0, followX = 0;
const pageX = () => { const o = S.src; if (!o || S.noon) return 0; return clamp(ROOM.hc * hall.shared.uShift.value.x / GAP / Math.max(.3, N.y - hall.shared.uShift.value.y / GAP * V.y), -5.2, 5.2); };
const VIEWS = {
  floor: () => { const z = pageZ(S.page), p = innerWidth < innerHeight, x = pageX(); return [[x * .6, p ? 5.8 : 5.5, Math.min(4, z + (p ? 9.5 : 8.6))], [x, 0, z + (p ? 1.2 : 1.5)]]; },
  light: () => { const z = pageZ(S.page); return [[2.6, .55, z - 3.2], [-.6, 6.2, -.1]]; },
  close: () => { const c = hall.shared.uV.value.reduce((a, b) => b.z > a.z ? b : a); return [[c.x + .12, .5, Math.min(4, c.y + .62)], [c.x, 0, c.y]]; },
  skin: () => { const c = onSkin(-300, -700, -330), t = onSkin(-120, -480, 0); return [[c.x, c.y, c.z], [t.x, t.y, t.z]]; },
  out: () => [[-27, 9.5, 27], [1, 3.8, -4]],
};
function look(name, quick) { S.view = name; const [p, t] = VIEWS[name](); const from = cam.position.clone(), ft = ctl.target.clone(), a = inside(from), P = new T.Vector3(...p), Tt = new T.Vector3(...t); followZ = pageZ(S.page); followX = pageX();
  if (quick || calm) { cam.position.copy(P); ctl.target.copy(Tt); tween = null; }
  else if (a !== inside(P)) { tween = null; const v = $('#veil'); v.style.transitionDuration = '.35s'; v.style.opacity = 1; setTimeout(() => { cam.position.copy(P); ctl.target.copy(Tt); v.style.opacity = 0; }, 380); }
  else tween = { t: 0, from, ft, P, Tt }; ui.view(name); }
const inside = p => Math.abs(p.x) < ROOM.x && p.z < ROOM.s && p.z > ROOM.n && p.y < 9.1 && p.y > 0 && p.clone().sub(onSkin(0, 0)).dot(N) < .02 || p.z < ROOM.s && p.z > -2.5 && Math.abs(p.x) < 6.7 && p.y < 10.4 && p.clone().sub(onSkin(0, 0)).dot(N) < .02;
ctl.addEventListener('start', () => { tween = null; S.free = true; });

// ---- the light of the moment
const lum = new T.Color(), sunV = new T.Vector3(), moonV = new T.Vector3(), tmp = new T.Vector3();
const enu = (o, v) => { const d = direction(o); return v.set(d[0], d[2], -d[1]); };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sst = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
let lastKey = '', cosFloor = 1;
function light(t) {
  const sun = sunFrom(S.j), moon = moonFrom(S.j), h = hall.shared, u = land.u;
  if (S.noon) { moon.H -= sun.H; sun.H = 0; }
  if (S.obl) sun.dec = S.obl;
  enu(sun, sunV); enu(moon, moonV); const sa = Math.asin(sunV.y) / R, ma = Math.asin(moonV.y) / R, ph = moonPhase(S.j), sep = separation(sun, moon);
  // who is reading?
  const byMoon = S.force === 'moon' || sa < -4 && ma > 2 && ph.lit > .12, src = byMoon ? moon : sun, dir = byMoon ? moonV : sunV, alt = byMoon ? ma : sa;
  const facing = dir.dot(N) > .25 && alt > 1, [su, sv] = facing ? shiftOf(src) : [9e5, 9e5];
  S.body = byMoon ? 'moon' : alt > 0 ? 'sun' : null; S.page = clamp(pageOf(src.dec), FIRST - 2, LAST + 2); S.src = src; S.alt = alt; S.sun = sun; S.moon = moon; S.sunAlt = sa; S.phase = ph; S.sep = sep;
  let ecl = 1; if (sep < 1.2 * (sun.sd + moon.sd) / 1.2) { const k = clamp((sun.sd + moon.sd - sep) / (2 * sun.sd)); ecl = 1 - Math.pow(k, 1.35); } S.ecl = ecl;
  h.uShift.value.set(su, sv); h.uSun.value.copy(dir); h.uTime.value = t;
  const thick = Math.exp(-.13 / Math.max(.05, Math.sin(Math.max(alt, .5) * R)));
  if (byMoon) { h.uTint.value.setRGB(.62, .76, 1); h.uPower.value = .30 * Math.pow(ph.lit, .8) * thick; }
  else { const k = sst(0, 35, alt); h.uTint.value.setRGB(1.06, .70 + .18 * k, .36 + .27 * k); h.uPower.value = thick * 1.12; }
  if (!byMoon && sep < sun.sd + moon.sd) { const m = shiftOf(moon); h.uMoonOff.value.set(m[0] - su, m[1] - sv, GAP * Math.tan(moon.sd * R)); } else h.uMoonOff.value.set(9999, 0, 0);
  if (byMoon) { tmp.copy(sunV).addScaledVector(moonV, -sunV.dot(moonV)).normalize(); const x = -tmp.dot(U), y = -tmp.dot(V), l = Math.hypot(x, y) || 1; h.uPhase.value.set(x / l, y / l, Math.cos(ph.elong * R)); } else h.uPhase.value.set(0, 0, -1);
  h.uAp.value = byMoon ? .05 : 1; h.uNear.value = S.view === 'skin' ? .35 : S.view === 'close' ? 1.5 : 6;
  const key = su.toFixed(3) + '|' + sv.toFixed(3) + '|' + h.uPower.value.toFixed(3);
  if (key !== lastKey) { lastKey = key; if (facing) rays(pl, su, sv, hall.buf); else { hall.buf.count = 0; hall.buf.total = 0; } cosFloor = Math.max(0, dir.y); hall.update(hall.buf, su, sv, cosFloor * ecl); }
  // the world outside
  const day = sst(-7, 10, sa), dusk = Math.exp(-(((sa - 1) / 6) ** 2));
  u.uSun.value.copy(sunV); u.uKey.value.copy(sunV); u.uMoon.value.copy(moonV); u.uMoonSun.value.copy(sunV); u.uEcl.value = ecl; u.uTime.value = calm ? 0 : t; u.uStar.value = sst(-6, -16, sa) * 1.0 + (ecl < .02 ? .6 : 0);
  const k = sst(0, 30, sa), sl = sst(-1, 4, sa) * ecl; u.uSunCol.value.setRGB(2.3 * sl, (1.2 + .9 * k) * sl, (.55 + 1.15 * k) * sl);
  const mo = ma > 0 ? .035 * ph.lit * (1 - day) : 0; if (sa < -6 && ma > 0) { u.uKey.value.copy(moonV); u.uSunCol.value.setRGB(mo * .8, mo * .95, mo * 1.3); }
  u.uSky.value.setRGB(.16 * day + .05 * dusk + .0035, .26 * day + .04 * dusk + .0045, .48 * day + .05 * dusk + .009).multiplyScalar(.25 + .75 * ecl);
  u.uDusk.value = Math.exp(-(((sa + 5) / 4.2) ** 2)); u.uHaze.value.setRGB(.42 * day + .10 * dusk + .003, .50 * day + .035 * dusk + .004, .60 * day + .03 * dusk + .008).multiplyScalar(.25 + .75 * ecl);
  h.uSky.value.setRGB(.10 * day + .05 * dusk, .20 * day + .02 * dusk, .40 * day).multiplyScalar(ecl);
  S.day = day;
  // the direction the stars have turned
  const L = (siderealDeg(S.j) + SITE.lon) * R, p = SITE.lat * R, cL = Math.cos(L), sL = Math.sin(L), cp = Math.cos(p), sp = Math.sin(p);
  u.uRot.value.set(-sL, cL, 0, 0, cp * cL, cp * sL, sp, 0, sp * cL, sp * sL, -cp, 0, 0, 0, 0, 1);
}

// ---- the loop
let ui = null, last = performance.now(), slow = 0, frames = 0, expo = 1; const stats = { fps: 0 };
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now; frames++;
  if (S.mode === 'live') S.j = jd(Date.now());
  else if (S.mode === 'day') { const m = Math.abs((S.j - noonOf(S.j)) * 1440); S.j += dt * (m < 4 ? 1.15 : m < 14 ? 1.15 + (m - 4) * .9 : Math.min(55, 10 + (m - 14) * .55)) / 1440; if (S.j > S.end) S.mode = 'still'; }
  else if (S.mode === 'year') { S.j += dt * 365.2422 / 84; if (S.j > S.end) S.mode = 'still'; }
  else if (S.mode === 'run') { S.j += dt * S.speed; if (S.speed > 0 ? S.j > S.end : S.j < S.end) { S.j = S.end; S.mode = 'still'; } }
  light(calm ? 0 : now / 1000);
  if (tween) { tween.t = Math.min(1, tween.t + dt / 1.8); const e = tween.t < .5 ? 4 * tween.t ** 3 : 1 - (-2 * tween.t + 2) ** 3 / 2; cam.position.lerpVectors(tween.from, tween.P, e); ctl.target.lerpVectors(tween.ft, tween.Tt, e); if (tween.t === 1) tween = null; }
  else if (S.view === 'floor' && S.body) { const z = pageZ(S.page), d = (z - followZ) * (1 - Math.exp(-dt * 5)); followZ += d; ctl.target.z += d; const c = Math.min(4 - cam.position.z, d); cam.position.z += c; const x = (pageX() - followX) * (1 - Math.exp(-dt * 3)); followX += x; ctl.target.x += x; cam.position.x = clamp(cam.position.x + x * .6, -8.5, 8.5); } // the page wanders up and down the hall
  ctl.update(); if (cam.position.y < .12) cam.position.y = .12;
  const isIn = inside(cam.position); if (!isIn && cam.position.y < 1) cam.position.y = 1;
  const want = S.view === 'close' && isIn ? .62 : isIn ? (S.body === 'moon' ? 1.7 : 1.3) : 1.0 / (.09 + .89 * S.day) * .52; expo += (Math.min(want, 9) - expo) * (frames < 3 ? 1 : 1 - Math.exp(-dt * 4)); out.uniforms.uE.value = expo; out.uniforms.uT.value = calm ? 0 : now % 977 / 977; out.uniforms.uN.value = 1 - S.day; bloom.strength = isIn ? .34 : .12;
  hall.dots.visible = hall.beams.visible = hall.buf.count > 0;
  comp.render(); ui.frame(dt); if (api.sound) api.sound.frame(S, hall.buf, dt);
  if (!q.has('dpr') && frames > 30 && document.visibilityState === 'visible') { slow = slow * .97 + dt * .03; stats.fps = 1 / slow; if (frames % 120 === 0 && slow > .028 && quality > .6) { quality = Math.max(.6, quality * .8); size(); } } else slow = dt;
  if (!window.__hold) requestAnimationFrame(frame);
}
ui = makeUI(api); api.sound = makeSound(); 
$('#sound').onclick = async e => { const on = await api.sound.toggle(); e.currentTarget?.setAttribute('aria-pressed', on); $('#sound').setAttribute('aria-pressed', on); };
addEventListener('resize', size); size();
Object.assign(window, { noon: { S, api, cam, ctl, hall, land, stats, render(j) { if (j !== undefined) S.j = j; frame(performance.now()); }, line: lineAt } });

// ---- opening
if (q.has('t')) { api.at(jd(Date.parse(q.get('t')))); S.noon = q.has('noon'); if (S.noon) S.j = noonOf(S.j); light(0); look(q.get('v') || 'floor', true); document.body.className = q.has('bare') ? 'calm' : ''; if (q.has('hold')) { window.__hold = true; frame(performance.now()); } else requestAnimationFrame(frame); }
else if (location.hash.startsWith('#make=')) { api.live(); S.j = noonOf(S.j); S.mode = 'still'; light(0); look('floor', true); document.body.className = ''; requestAnimationFrame(frame); $('[data-panel=make]').click(); }
else {
  const n = noonOf(jd(Date.now())), say = s => { const o = $('#open'); o.classList.remove('on'); if (s) setTimeout(() => { o.textContent = s; o.classList.add('on'); }, 900); };
  S.j = n - 13 / 1440; light(0); look('floor', true); S.mode = 'still'; requestAnimationFrame(frame);
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('load')));
  let done = false; const finish = () => { if (done) return; done = true; say(''); document.body.classList.remove('intro'); if (S.mode === 'run') { S.mode = 'still'; S.j = n; } };
  if (calm) { S.j = n; finish(); } else {
    api.run(n - 13 / 1440, n, 13); $('#open').textContent = 'There is a hole in this roof for every star on the floor.'; setTimeout(() => !done && $('#open').classList.add('on'), 1200);
    setTimeout(() => !done && say('Once a day, they agree.'), 6200); setTimeout(() => !done && say(''), 10300); setTimeout(finish, 15500);
    for (const ev of ['pointerdown', 'keydown', 'wheel']) addEventListener(ev, finish, { once: true, passive: true });
  }
}
void DAY; void lum;
