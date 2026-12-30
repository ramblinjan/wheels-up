// The place: a small floating island above a sea of cloud, under the sky of your own clock.
import * as T from '../vendor/three.js';
import { rng, clamp, lerp, smooth, damp } from './util.js';
import { shared } from './skin.js';
const V = T.Vector3, C = h => new T.Color(h);
const N = (() => { const r = rng(77), p = []; for (let i = 0; i < 512; i++) p.push(r()); const h = (x, y) => p[(x * 73 + y * 179 & 511)]; return (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return lerp(lerp(h(i, j), h(i + 1, j), a), lerp(h(i, j + 1), h(i + 1, j + 1), a), b); }; })();
export const R0 = 6.6, POND = { x: -2.9, z: -1.7, r: 1.35 }, NEST = { x: 0.2, z: 2.3 };
export const edge = a => R0 + Math.sin(a * 3 + 1) * 0.45 + Math.sin(a * 5 + 2.6) * 0.28 + Math.sin(a * 2) * 0.3;
export const pondD = (x, z) => { const dx = x - POND.x, dz = z - POND.z, a = Math.atan2(dz, dx); return Math.hypot(dx, dz) / (POND.r * (1 + 0.14 * Math.sin(a * 2 + 1) + 0.07 * Math.sin(a * 3))); };
export function height(x, z) {
  const r = Math.hypot(x, z), e = edge(Math.atan2(z, x)); let h = N(x * 0.35 + 9, z * 0.35 + 4) * 0.75 + N(x * 0.9 + 3, z * 0.9) * 0.16;
  h += 1.05 * Math.exp(-((x - 2.9) ** 2 + (z + 2.9) ** 2) / 4.2); h = lerp(h, 0.42, Math.exp(-((x - NEST.x) ** 2 + (z - NEST.z) ** 2) / 1.6));
  const p = pondD(x, z); h = lerp(0.34 - 0.5 * (1 - smooth(0, 1.02, p)), h, smooth(0.85, 1.9, p));
  return h - 0.6 * smooth(e - 0.8, e, r);
}
export const PONDY = 0.27;
export const inside = (x, z, m = 0.9) => Math.hypot(x, z) < edge(Math.atan2(z, x)) - m && pondD(x, z) > 1.12;
export function spot(r, m = 0.9) { for (let i = 0; i < 60; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R0; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (inside(x, z, m) && Math.hypot(x - NEST.x, z - NEST.z) > 0.9) return [x, z]; } return [1.5, 0.5]; }

// hour: [sky top, sky low, sun colour, sun strength, ambient strength, cloud light, cloud shade, night]
const KEYS = [[0, '#0b1030', '#26305c', '#a9bcff', 1.7, 1.25, '#5563a0', '#1b2350', 1], [4.6, '#141a44', '#4b4377', '#b0bcff', 1.6, 1.2, '#6a6aa8', '#262a5c', 1], [6.2, '#5a7ab8', '#ffb48f', '#ffb98a', 1.7, 0.75, '#ffd2bb', '#9a84ae', 0.25], [8.5, '#4d97da', '#d6eaf0', '#fff0d2', 2.9, 1, '#ffffff', '#a9c2dc', 0], [13, '#3f8fdc', '#cfe9f4', '#fff6e2', 3.2, 1.05, '#ffffff', '#aecbe4', 0], [16.8, '#5593d2', '#f4e3c4', '#ffe2ae', 2.9, 0.95, '#fff4de', '#b9b9d0', 0], [19, '#51599f', '#ff9a6e', '#ff9d62', 1.9, 0.75, '#ffbfa0', '#7f6699', 0.2], [20.6, '#1d2356', '#7a5488', '#b0b8ff', 1.5, 1.1, '#8c79b0', '#343063', 0.85], [24, '#0b1030', '#26305c', '#a9bcff', 1.7, 1.25, '#5563a0', '#1b2350', 1]];
export function light(h) { h = ((h % 24) + 24) % 24; let i = 0; while (KEYS[i + 1][0] <= h) i++; const a = KEYS[i], b = KEYS[i + 1], t = smooth(0, 1, (h - a[0]) / (b[0] - a[0])); return a.map((x, k) => typeof x === 'string' ? C(x).lerp(C(b[k]), t) : lerp(x, b[k], t)); }

export class Island {
  constructor(scene, renderer, q = 1, seed = 1) {
    this.scene = scene; this.R = renderer; this.q = q; const r = this.r = rng(seed); this.g = new T.Group(); scene.add(this.g);
    this.sky(); this.ground(r); this.pond(); this.grass(r); this.rocks(r); this.nest(r); this.motes(r); this.weather = 'clear'; this.things = [];
    this.sun = new T.DirectionalLight('#fff', 3); this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(q > 0.6 ? 2048 : 1024, q > 0.6 ? 2048 : 1024); Object.assign(s.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 }); s.bias = -0.0006; s.normalBias = 0.03; scene.add(this.sun, this.sun.target);
    this.pm = new T.PMREMGenerator(renderer); this.hour = -1;
  }
  sky() {
    const U = this.sU = { uTop: { value: C('#3f8fdc') }, uLow: { value: C('#cfe9f4') }, uSun: { value: new V(0, 1, 0) }, uSunC: { value: C('#fff') }, uCl: { value: C('#fff') }, uCd: { value: C('#aac') }, uNight: shared.uNight, uTime: shared.uTime, uCover: { value: 0.35 }, uDay: { value: 1 } };
    const NO = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}`;
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 vD; void main(){vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 vD; uniform vec3 uTop,uLow,uSun,uSunC,uCl,uCd; uniform float uNight,uTime,uCover,uDay; ${NO}
        void main(){ vec3 d=normalize(vD); float y=d.y; vec3 c=mix(uLow,uTop,smoothstep(-.02,.62,y)); float s=max(dot(d,uSun),0.);
          c+=uSunC*(pow(s,6.)*.12+pow(s,40.)*.25)*(1.-uNight*.75); 
          if(uNight>.01&&y>-.05){ vec2 g=vec2(atan(d.x,d.z)*38.,y*42.); vec2 i=floor(g),f=fract(g)-.5; float h=h2(i); vec2 o=(vec2(h2(i+3.),h2(i+8.))-.5)*.7; float st=smoothstep(.09*fract(h*7.),0.,length((f-o)*vec2(max(.35,sqrt(1.-y*y)),1.)))*step(.55,h); c+=st*uNight*(.55+.45*sin(uTime*(1.+h*3.)+h*40.))*vec3(.9,.95,1.); }
          float disc=smoothstep(.9988,.9993,s); vec3 mo=vec3(.95,.93,.86)*(.82+.25*n2(d.xy*60.)); c=mix(c,mix(uSunC*1.6,mo,uNight),disc*smoothstep(-.03,.03,y));
          if(y>.015){ vec2 p=d.xz/(y+.16)*1.1+uTime*.006; float k=fbm(p*1.3); k=smoothstep(1.-uCover,1.35-uCover*.6,k+.28); float l=fbm(p*1.3+uSun.xz*.12); c=mix(c,mix(uCl,uCd,clamp((k-l*.7)*1.1,0.,1.)),k*.8*smoothstep(.015,.2,y)); }
          else { float t=1./(-y+.03); vec2 p=d.xz*t*.5+vec2(uTime*.012,0.); float k=fbm(p*.9)+.35*fbm(p*3.1+uTime*.01); float l=fbm(p*.9+uSun.xz*.22)+.35*fbm(p*3.1+uSun.xz*.08); float sh=clamp(.55+(k-l)*2.6+(k-.6)*.5,0.,1.); vec3 cc=mix(uCd,uCl,sh); vec3 deep=mix(uTop*.75,uLow*.8,smoothstep(-.5,0.,y)); cc=mix(deep,cc,mix(1.,smoothstep(.5,.85,k),smoothstep(-.02,-.22,y))); c=mix(c,cc,smoothstep(.02,-.10,y)); }
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    this.dome = new T.Mesh(new T.SphereGeometry(50, 48, 32), m); this.dome.frustumCulled = false; this.dome.renderOrder = -10; this.scene.add(this.dome);
  }
  ground(r) {
    const nr = 64, na = 132, pos = [], col = [], idx = [], c = new T.Color(), G1 = C('#7fae4d'), G2 = C('#5f9444'), G3 = C('#a6bf5c'), sand = C('#d9c596'), dirt = C('#9a7550');
    for (let i = 0; i <= nr; i++) for (let j = 0; j <= na; j++) {
      const a = j / na * Math.PI * 2, e = edge(a), d = Math.pow(i / nr, 0.85) * e, x = Math.cos(a) * d, z = Math.sin(a) * d; pos.push(x, height(x, z), z);
      const n = N(x * 1.1 + 5, z * 1.1), p = pondD(x, z); c.copy(G2).lerp(G1, n).lerp(G3, smooth(0.6, 0.95, N(x * 0.5 + 20, z * 0.5)) * 0.7); c.lerp(sand, 1 - smooth(1.02, 1.3 + n * 0.15, p)); c.lerp(dirt, smooth(e - 0.28, e - 0.02, d)); c.lerp(dirt, 0.6 * (1 - smooth(0.35, 0.62 + n * 0.12, Math.hypot(x - NEST.x, z - NEST.z)))); col.push(c.r, c.g, c.b);
      if (i < nr && j < na) { const o = i * (na + 1) + j; idx.push(o, o + 1, o + na + 2, o, o + na + 2, o + na + 1); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = this.groundM = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.receiveShadow = true; this.g.add(m);
    // the underside
    const up = [], uc = [], ui = [], lv = 15, k1 = C('#8a6547'), k2 = C('#6d6a74'), k3 = C('#4c4a5c'), na2 = 56;
    for (let i = 0; i <= lv; i++) for (let j = 0; j <= na2; j++) {
      const a = j / na2 * Math.PI * 2, t = i / lv, e = edge(a), jag = N(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + t * 5) - 0.5, rr = e * (1 - Math.pow(t, 1.5)) * (1 + jag * 0.5 * Math.sin(t * 3.1)) + (i === 0 ? 0 : 0), y0 = height(Math.cos(a) * e, Math.sin(a) * e);
      const y = i === 0 ? y0 : y0 - t * (4.4 + jag * 2.2 + N(Math.cos(a) + 3, Math.sin(a) + 3) * 1.6) - 0.05; up.push(Math.cos(a) * rr, y, Math.sin(a) * rr); c.copy(k1).lerp(k2, smooth(0.05, 0.3, t + jag * 0.15)).lerp(k3, t * 0.8); c.multiplyScalar(0.85 + 0.4 * (jag + 0.5)); uc.push(c.r, c.g, c.b);
      if (i < lv && j < na2) { const o = i * (na2 + 1) + j; ui.push(o, o + na2 + 2, o + 1, o, o + na2 + 1, o + na2 + 2); }
    }
    const ug = new T.BufferGeometry(); ug.setAttribute('position', new T.Float32BufferAttribute(up, 3)); ug.setAttribute('color', new T.Float32BufferAttribute(uc, 3)); ug.setIndex(ui); const uf = ug.toNonIndexed(); uf.computeVertexNormals();
    this.g.add(new T.Mesh(uf, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })));
    // small stones that came along
    const st = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: '#847b7c', roughness: 1, flatShading: true }), 9), M = new T.Matrix4(); this.sat = []; for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = R0 + r.range(0.8, 3.6); this.sat.push([Math.cos(a) * d, r.range(-3.4, -0.7), Math.sin(a) * d, r.range(0.1, 0.42), r() * 6]); } this.satM = st; this.g.add(st); void M;
  }
  pond() {
    const g = new T.CircleGeometry(POND.r * 1.3, 48); g.rotateX(-Math.PI / 2); const U = this.pU = { uTime: shared.uTime, uSky: this.sU.uTop, uLow: this.sU.uLow, uSunC: this.sU.uSunC, uSun: this.sU.uSun, uNight: shared.uNight, uRain: { value: 0 } };
    const m = new T.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: 'varying vec3 vW; void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying vec3 vW; uniform float uTime,uNight,uRain; uniform vec3 uSky,uLow,uSunC,uSun; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
        float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        float w(vec2 p){return nn(p*3.2+uTime*vec2(.35,.2))*.6+nn(p*6.1-uTime*vec2(.3,.45))*.32;}
        void main(){vec2 p=vW.xz; vec3 n=normalize(vec3(w(p+vec2(.05,0.))-w(p),.62,w(p+vec2(0.,.05))-w(p))); if(uRain>.01){vec2 g=p*3.;vec2 i=floor(g);float t=fract(uTime*1.3+h(i));vec2 f=fract(g)-.5-(vec2(h(i+2.),h(i+5.))-.5)*.4;float d=length(f);float rg=sin((d-t*.5)*50.)*smoothstep(.06,0.,abs(d-t*.5))*(1.-t);n=normalize(n+vec3(f.x,0.,f.y)*rg*3.*uRain);}
        vec3 v=normalize(cameraPosition-vW),r=reflect(-v,n); float f=.08+.8*pow(1.-max(dot(n,v),0.),3.); vec3 sk=mix(uLow,uSky,smoothstep(0.,.6,r.y)); vec3 c=mix(mix(uSky*.5+vec3(.02,.16,.17),vec3(.03,.06,.14),uNight),sk,f); c+=uSunC*pow(max(dot(r,uSun),0.),220.)*3.; gl_FragColor=vec4(c,.86);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` });
    const k = new T.Mesh(g, m); k.position.set(POND.x, PONDY, POND.z); this.g.add(k);
    const lily = new T.CircleGeometry(0.17, 14, 0.35, 5.6); lily.rotateX(-Math.PI / 2); const lm = new T.MeshStandardMaterial({ color: '#5d9a4c', roughness: 0.6, side: T.DoubleSide }); for (const [x, z, s] of [[0.35, 0.3, 1], [0.62, 0.05, 0.7], [-0.4, -0.45, 1.1]]) { const l = new T.Mesh(lily, lm); l.scale.setScalar(s); l.position.set(POND.x + x, PONDY + 0.012, POND.z + z); l.rotation.y = x * 9; this.g.add(l); }
  }
  grass(r) {
    const n = Math.round(15000 * this.q * this.q + 2500), b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.32, 0.5, 0, 0.32, 0.5, 0, 0, 1, 0], 3)); b.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]); b.setAttribute('normal', new T.Float32BufferAttribute(Array(5).fill([0, 1, 0]).flat(), 3));
    const U = this.gU = { uTime: shared.uTime, uPush: { value: Array.from({ length: 16 }, () => new T.Vector4(0, -99, 0, 0)) }, uWind: { value: 0.5 } }, m = new T.MeshStandardMaterial({ roughness: 0.95, side: T.DoubleSide });
    m.onBeforeCompile = p => { Object.assign(p.uniforms, U); p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind; uniform vec4 uPush[16]; varying float vH;')
      .replace('#include <begin_vertex>', `vec3 transformed=position; vH=position.y; vec3 o=instanceMatrix[3].xyz; `)
      .replace('#include <project_vertex>', `vec4 w=instanceMatrix*vec4(transformed,1.); float k=vH*vH; w.x+=k*(sin(uTime*1.6+o.x*1.3+o.z*.8)*.035+sin(uTime*3.7+o.x*4.)*.012)*(.4+uWind*2.2)+k*uWind*.05; w.z+=k*cos(uTime*1.3+o.z*1.7)*.025*(.4+uWind*2.);
        for(int i=0;i<16;i++){vec2 d=o.xz-uPush[i].xz;float l=length(d),a=uPush[i].w;if(a>.0&&l<a&&uPush[i].y<.4){float q=1.-l/a;w.xz+=normalize(d+.001)*q*.13*vH;w.y-=q*.11*vH;}}
        vec4 mvPosition=viewMatrix*modelMatrix*w; gl_Position=projectionMatrix*mvPosition;`);
      p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(.62,1.32,vH);').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); vec3 nonPerturbedNormal=normal; float faceDirection=1.;'); };
    const I = this.grassM = new T.InstancedMesh(b, m, n), M = new T.Matrix4(), Q = new T.Quaternion(), up = new V(0, 1, 0), c = new T.Color(), a = C('#6fa347'), d = C('#a8c25a'), e = C('#4f8a44'); let k = 0;
    for (let i = 0; i < n * 4 && k < n; i++) { const an = r() * 6.283, dd = Math.sqrt(r()) * (R0 + 0.8), x = Math.cos(an) * dd, z = Math.sin(an) * dd, nn = N(x * 0.8 + 50, z * 0.8); if (dd > edge(an) - 0.12 || pondD(x, z) < 1.16 || Math.hypot(x - NEST.x, z - NEST.z) < 0.55 || r() > 0.35 + nn) continue; Q.setFromAxisAngle(up, r() * 6.28); const h = (0.07 + 0.11 * r()) * (0.6 + nn * 0.9); M.compose(new V(x, height(x, z) - 0.01, z), Q, new V(0.028 + r() * 0.012, h, 1)); I.setMatrixAt(k, M); c.copy(a).lerp(r() < 0.5 ? d : e, r() * 0.8); I.setColorAt(k++, c); }
    I.count = k; I.receiveShadow = true; I.frustumCulled = false; this.g.add(I);
  }
  rocks(r) {
    const rock = new T.IcosahedronGeometry(1, 1), p = rock.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.8 + 0.35 * N(p.getX(i) * 2 + 5, p.getY(i) * 2 + p.getZ(i) * 3); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.75, p.getZ(i) * k); } rock.computeVertexNormals();
    const l = []; for (let i = 0; i < 17; i++) { const [x, z] = i < 8 ? (() => { const a = i / 8 * 6.28 + r(); return [POND.x + Math.cos(a) * POND.r * 1.22, POND.z + Math.sin(a) * POND.r * 1.2]; })() : spot(r, 0.4); l.push([x, z, r.range(0.07, 0.24)]); } l.push([3.2, -3.3, 0.62], [3.75, -2.9, 0.4], [2.6, -3.7, 0.36]);
    const I = new T.InstancedMesh(rock, new T.MeshStandardMaterial({ roughness: 1, flatShading: true }), l.length), M = new T.Matrix4(), Q = new T.Quaternion(); l.forEach(([x, z, s], i) => { Q.setFromEuler(new T.Euler(r(), r() * 6, r() * 0.4)); M.compose(new V(x, height(x, z) + s * 0.25, z), Q, new V(s, s, s)); I.setMatrixAt(i, M); I.setColorAt(i, C('#a9a199').lerp(C('#7f8a78'), r())); }); I.castShadow = I.receiveShadow = true; this.g.add(I);
  }
  nest(r) {
    const n = 90, I = new T.InstancedMesh(new T.CylinderGeometry(0.012, 0.016, 0.42, 5), new T.MeshStandardMaterial({ roughness: 1 }), n), M = new T.Matrix4(), Q = new T.Quaternion(), y = height(NEST.x, NEST.z);
    for (let i = 0; i < n; i++) { const a = r() * 6.28, d = 0.33 + r() * 0.1, h = r() * 0.15; Q.setFromEuler(new T.Euler(r.range(-0.25, 0.25), 0, 1.57 + r.range(-0.3, 0.3))); Q.premultiply(new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), -a + 1.57 + r.range(-0.4, 0.4))); M.compose(new V(NEST.x + Math.cos(a) * d, y + 0.02 + h, NEST.z + Math.sin(a) * d), Q, new V(1, 1, 1)); I.setMatrixAt(i, M); I.setColorAt(i, C('#a37c4e').lerp(C('#d8bd86'), r())); } I.castShadow = I.receiveShadow = true; this.g.add(I);
  }
  motes(r) {
    const n = 60, p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { const [x, z] = spot(r, 0.2); p.set([x, height(x, z) + 0.15 + r() * 1.1, z], i * 3); s[i] = r() * 50; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('s', new T.BufferAttribute(s, 1));
    this.fly = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: shared.uTime, uNight: shared.uNight, uPx: { value: 1 } }, vertexShader: 'attribute float s; uniform float uTime,uPx; varying float vA; void main(){vec3 p=position+vec3(sin(uTime*.31+s),sin(uTime*.43+s*2.)*.4,cos(uTime*.27+s*3.))*.7; vA=pow(max(sin(uTime*(.7+fract(s)*.6)+s*5.),0.),3.); vec4 m=modelViewMatrix*vec4(p,1.); gl_PointSize=uPx*150./-m.z*.42; gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float vA; uniform float uNight; void main(){float d=length(gl_PointCoord-.5); float k=exp(-d*d*60.)+.35*exp(-d*d*14.); gl_FragColor=vec4(vec3(1.,.86,.42)*k*vA*uNight*1.4,1.);}' })); this.g.add(this.fly);
    // rain or snow
    const k = Math.round(700 * this.q + 150), q = new Float32Array(k * 6), e = new Float32Array(k * 2); for (let i = 0; i < k; i++) { const x = r.range(-7.5, 7.5), y = r() * 9, z = r.range(-7.5, 7.5); q.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; } const w = new T.BufferGeometry(); w.setAttribute('position', new T.BufferAttribute(q, 3)); w.setAttribute('e', new T.BufferAttribute(e, 1));
    this.rainM = new T.LineSegments(w, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: shared.uTime, uC: this.sU.uCl }, vertexShader: 'attribute float e; uniform float uTime; void main(){vec3 p=position; p.y=mod(p.y-uTime*8.,9.)-.4+e*.26; p.x+=e*.03; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform vec3 uC; void main(){gl_FragColor=vec4(uC,.34);}' })); this.rainM.visible = false; this.rainM.frustumCulled = false; this.g.add(this.rainM);
    const sn = new T.BufferGeometry(); sn.setAttribute('position', new T.BufferAttribute(q.filter((_, i) => i % 6 < 3), 3)); this.snowM = new T.Points(sn, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: shared.uTime, uPx: this.fly.material.uniforms.uPx, uC: this.sU.uCl }, vertexShader: 'uniform float uTime,uPx; void main(){vec3 p=position; p.y=mod(p.y-uTime*.7,9.)-.4; p.x+=sin(uTime*.6+position.y*4.)*.35; vec4 m=modelViewMatrix*vec4(p,1.); gl_PointSize=uPx*60./-m.z; gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform vec3 uC; void main(){float d=length(gl_PointCoord-.5); gl_FragColor=vec4(uC,smoothstep(.5,.2,d)*.9);}' })); this.snowM.visible = false; this.snowM.frustumCulled = false; this.g.add(this.snowM);
  }
  setWeather(w) { this.weather = w; this.rainM.visible = w === 'rain'; this.snowM.visible = w === 'snow'; this.sU.uCover.value = { clear: 0.3, breeze: 0.42, cloud: 0.7, rain: 0.92, snow: 0.8, fog: 0.8 }[w] ?? 0.35; this.pU.uRain.value = w === 'rain' ? 1 : 0; this.gU.uWind.value = { breeze: 0.95, rain: 0.5, clear: 0.22 }[w] ?? 0.3; this.scene.fog = w === 'fog' ? new T.FogExp2('#cdd6dc', 0.055) : null; this.hour = -1; }
  setHour(h) {
    if (Math.abs(h - this.hour) < 0.04) return; const relight = this.hour < 0 || Math.abs(h - this.hEnv) > 0.4; this.hour = h; const [, top, low, sun, str, amb, cl, cd, night] = light(h), U = this.sU, grey = { rain: 0.6, cloud: 0.35, snow: 0.45, fog: 0.5 }[this.weather] || 0, k = C('#8793a3').multiplyScalar(1 - night * 0.75);
    U.uTop.value.copy(top).lerp(k, grey * 0.7); U.uLow.value.copy(low).lerp(k, grey * 0.5); U.uSunC.value.copy(sun); U.uCl.value.copy(cl).lerp(k, grey * 0.35); U.uCd.value.copy(cd).lerp(k, grey * 0.6); shared.uNight.value = night; this.night = night;
    const day = night < 0.5, t = day ? (h - 5.6) / 14.4 : ((h + (h < 12 ? 24 : 0)) - 19.5) / 11, a = lerp(-1.25, 1.25, clamp(t)), el = Math.max(Math.cos(a * 1.05), 0.13) * (day ? 0.95 : 0.8); U.uSun.value.set(Math.sin(a) * 0.95, el, day ? 0.62 : -0.75).normalize();
    this.sun.position.copy(U.uSun.value).multiplyScalar(18); if (!day) this.sun.position.z = Math.abs(this.sun.position.z) * 0.5; this.sun.color.copy(sun); this.sun.intensity = str * (1 - grey * 0.75) * (1 + 0.35 * night); this.amb = amb * (1 + grey * 0.25);
    if (this.scene.fog) this.scene.fog.color.copy(U.uLow.value); if (relight) { this.hEnv = h; this.bakeEnv(); } this.scene.environmentIntensity = this.amb * (0.62 + 0.6 * night);
  }
  bakeEnv() {
    const s = new T.Scene(), U = this.sU, m = new T.ShaderMaterial({ side: T.BackSide, uniforms: { a: { value: U.uTop.value.clone() }, b: { value: U.uLow.value.clone() }, s: { value: U.uSun.value.clone() }, c: { value: U.uSunC.value.clone().multiplyScalar(this.night > 0.5 ? 0.6 : 2.2) }, g: { value: C('#6d8f4a').multiplyScalar(lerp(0.75, 0.2, this.night)) } }, vertexShader: 'varying vec3 d; void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d; uniform vec3 a,b,c,g,s; void main(){vec3 n=normalize(d); vec3 k=n.y>0.?mix(b,a,smoothstep(0.,.7,n.y)):mix(b*.8,g,smoothstep(0.,-.25,n.y)); k+=c*pow(max(dot(n,normalize(s)),0.),90.)*2.; gl_FragColor=vec4(k,1.);}' });
    s.add(new T.Mesh(new T.SphereGeometry(5, 24, 16), m)); const o = this.pm.fromScene(s, 0.02); if (this.env) this.env.dispose(); this.env = o; this.scene.environment = o.texture;
  }
  update(dt, t, pushers) {
    shared.uTime.value = t; const P = this.gU.uPush.value; for (let i = 0; i < 16; i++) { const c = pushers[i]; if (c) P[i].set(c.pos.x, (c.bodyY || 0) - c.legLen, c.pos.z, 0.36 * c.scale + 0.1); else P[i].w = 0; }
    const M = new T.Matrix4(), Q = new T.Quaternion(); this.sat.forEach(([x, y, z, s, o], i) => { Q.setFromEuler(new T.Euler(t * 0.05 + o, t * 0.07 + o, 0)); M.compose(new V(x, y + Math.sin(t * 0.4 + o) * 0.12, z), Q, new V(s, s * 0.8, s)); this.satM.setMatrixAt(i, M); }); this.satM.instanceMatrix.needsUpdate = true;
    this.dome.position.copy(this.cam?.position || this.dome.position);
  }
}
