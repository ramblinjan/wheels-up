// Outside: the desert, the sky, 4,105 real stars, and the building's back.
import * as T from '../vendor/three.js';
import { ROOM, SECTION, NOISE, DOOR, TILT } from './hall.js';
const { yS, yN, zS, zN } = SECTION, TH = .6, f1 = x => `(${Number(x).toFixed(4)})`;
export function makeLand() {
  const group = new T.Group();
  const u = { uKey: { value: new T.Vector3(0, 1, 0) }, uSun: { value: new T.Vector3(0, 1, 0) }, uSunCol: { value: new T.Color() }, uSky: { value: new T.Color() }, uHaze: { value: new T.Color() }, uDim: { value: 0 }, uDusk: { value: 0 }, uEcl: { value: 1 }, uMoon: { value: new T.Vector3(0, -1, 0) }, uMoonSun: { value: new T.Vector3() }, uStar: { value: 0 }, uRot: { value: new T.Matrix4() }, uTime: { value: 0 }, uPx: { value: 1 }, uExp: { value: 1 } };
  // sky: single scattering, worked out per pixel
  const dome = new T.Mesh(new T.SphereGeometry(5000, 48, 32), new T.ShaderMaterial({ uniforms: u, side: T.BackSide, depthWrite: false, vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}`,
    fragmentShader: `varying vec3 vD;uniform vec3 uSun,uMoon,uMoonSun;uniform float uEcl,uStar,uDusk;
    const float RE=6371e3,RA=6471e3;const vec3 bR=vec3(5.5e-6,13.0e-6,22.4e-6);const float bM=9e-6;
    vec2 rs(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
    vec3 sky(vec3 d,vec3 s){vec3 o=vec3(0,RE+300.,0);float t1=rs(o,d,RA).y;vec2 g=rs(o,d,RE);if(g.x>0.)t1=min(t1,g.x);float ds=t1/14.,mu=dot(d,s);float pr=.0597*(1.+mu*mu),gg=.758*.758,pm=.1194*((1.-gg)*(1.+mu*mu))/((2.+gg)*pow(1.+gg-2.*.758*mu,1.5));
      vec3 sr=vec3(0),sm=vec3(0);float or=0.,om=0.;for(int i=0;i<14;i++){vec3 p=o+d*(ds*(float(i)+.5));float h=length(p)-RE,hr=exp(-h/8000.)*ds,hm=exp(-h/1200.)*ds;or+=hr;om+=hm;float tl=rs(p,s,RA).y/5.,lr=0.,lm=0.;bool ok=true;for(int j=0;j<5;j++){float hl=length(p+s*(tl*(float(j)+.5)))-RE;if(hl<0.){ok=false;break;}lr+=exp(-hl/8000.)*tl;lm+=exp(-hl/1200.)*tl;}
        if(ok){vec3 a=exp(-(bR*(or+lr)+bM*1.1*(om+lm)));sr+=a*hr;sm+=a*hm;}}return 20.*(sr*bR*pr+sm*bM*pm);}
    void main(){vec3 d=normalize(vD);d.y=max(d.y,-.02);vec3 c=sky(d,uSun)*uEcl;float m=dot(d,uSun);
      float el=max(0.,d.y),az=.5+.5*dot(normalize(d.xz+1e-5),normalize(uSun.xz+1e-5));c+=uDusk*(vec3(.30,.105,.03)*exp(-el*(16.-9.*az))*(.15+.85*az*az)+vec3(.050,.048,.075)*exp(-el*4.)+vec3(.010,.016,.040));
      c+=vec3(1.,.85,.6)*60.*smoothstep(.999985,.99999,m)*uEcl*smoothstep(-.02,.0,uSun.y);
      float mm=dot(d,uMoon);if(mm>.99998){vec3 x=normalize(uMoonSun-uMoon*dot(uMoonSun,uMoon));vec3 y=cross(uMoon,x);vec2 q=vec2(dot(d,x),dot(d,y))/.00465;float r=dot(q,q);if(r<1.){vec3 n=x*q.x+y*q.y-uMoon*sqrt(1.-r);c+=vec3(.95,.92,.85)*(.35*max(0.,dot(n,uMoonSun))+.004);}}
      c+=vec3(.0010,.0013,.0024)*uStar;gl_FragColor=vec4(c,1.);}` })); dome.renderOrder = -10; group.add(dome);
  // stars
  const stars = new T.Points(new T.BufferGeometry(), new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute vec2 mc;uniform mat4 uRot;uniform float uStar,uTime,uPx;varying vec3 vC;void main(){vec3 d=(uRot*vec4(position,0.)).xyz;vec4 p=projectionMatrix*viewMatrix*vec4(d*4000.+cameraPosition,1.);gl_Position=p.xyww;float f=pow(2.512,-mc.x);gl_PointSize=clamp(1.6+f*2.2,1.6,5.)*uPx;float tw=1.+.25*sin(uTime*5.+position.x*900.)*(1.-d.y);vC=mix(vec3(.65,.78,1.),vec3(1.,.72,.45),clamp(mc.y*.6+.1,0.,1.))*pow(f,.62)*1.1*uStar*tw*smoothstep(-.02,.12,d.y);}`,
    fragmentShader: `varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*exp(-r*r*3.),1.);}` })); stars.frustumCulled = false; stars.renderOrder = -9; group.add(stars);
  fetch('data/stars.bin').then(r => r.arrayBuffer()).then(b => { const a = new Int16Array(b), n = a.length / 4, p = new Float32Array(n * 3), m = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const ra = (a[4 * i] / 32767 + 1) * Math.PI, de = a[4 * i + 1] / 32767 * Math.PI / 2; p[3 * i] = Math.cos(de) * Math.cos(ra); p[3 * i + 1] = Math.cos(de) * Math.sin(ra); p[3 * i + 2] = Math.sin(de); m[2 * i] = a[4 * i + 2] / 1000; m[2 * i + 1] = a[4 * i + 3] / 1000; } stars.geometry.setAttribute('position', new T.BufferAttribute(p, 3)); stars.geometry.setAttribute('mc', new T.BufferAttribute(m, 2)); }).catch(() => {});

  const LIT = `uniform vec3 uKey,uSunCol,uSky,uHaze;uniform float uDim;${NOISE}
    vec3 air(vec3 c,float d){return mix(uHaze,c,exp(-d*.00010));}
    float boxShade(vec3 p){vec3 s=uKey;if(s.y<=.01)return 1.;vec3 a=vec3(-${f1(ROOM.x + TH)},0.,${f1(ROOM.n - TH)}),b=vec3(${f1(ROOM.x + TH)},${f1(yN + .5)},${f1(zN + .6)}),c=vec3(${f1(ROOM.x + TH)},${f1((yN + yS) / 2 + .4)},${f1(ROOM.s + TH)});
      vec3 i=1./s;vec3 t0=(a-p)*i,t1=(b-p)*i,mn=min(t0,t1),mx=max(t0,t1);float e=max(max(mn.x,mn.y),mn.z),x=min(min(mx.x,mx.y),mx.z);float r=(x>max(e,.01))?0.:1.;t1=(c-p)*i;mn=min(t0,t1);mx=max(t0,t1);e=max(max(mn.x,mn.y),mn.z);x=min(min(mx.x,mx.y),mx.z);return (x>max(e,.01))?0.:r;}`;
  const hgt = (x, z) => { const r = Math.hypot(x, z), k = Math.min(1, Math.max(0, (r - 55) / 260)); return k * k * (9 * Math.sin(x * .011 + 1) * Math.cos(z * .013) + 5 * Math.sin(x * .031 + z * .021)) - .02; };
  // ground
  const g = [], gi = [], R = 72, S = 128; for (let i = 0; i <= R; i++) { const r = 2 * Math.pow(2500, i / R) - 2; for (let j = 0; j < S; j++) { const a = j / S * 6.2832, x = r * Math.cos(a), z = r * Math.sin(a); g.push(x, hgt(x, z), z); } }
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S; gi.push(a, b, a + S, b, b + S, a + S); }
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(g, 3)); gg.setIndex(gi); gg.computeVertexNormals();
  group.add(new T.Mesh(gg, new T.ShaderMaterial({ uniforms: u, vertexShader: `varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 vP,vN;${LIT}
    void main(){if(abs(vP.x)<9.&&vP.z<4.5&&vP.z>-20.5)discard;float d=length(vP-cameraPosition);float n=fbm(vP.xz*.05),m=fbm(vP.xz*.9),k=vn(vP.xz*14.);vec3 a=mix(vec3(.36,.235,.145),vec3(.50,.355,.225),n);a*=.82+.3*m*smoothstep(150.,10.,d)+.10*k*smoothstep(40.,4.,d);
      float ripple=sin(vP.z*7.+n*24.+vP.x*1.3)*.5+.5;a*=1.-.10*ripple*smoothstep(50.,8.,d)*smoothstep(.45,.6,n);
      float path=smoothstep(1.3,.7,abs(vP.z-${f1((DOOR.z0 + DOOR.z1) / 2)}+sin(vP.x*.12)*.8*smoothstep(-9.,-30.,vP.x)))*step(vP.x,-9.);a=mix(a,a*1.22,path*.7);
      vec3 N=normalize(vN);float l=max(0.,dot(N,uKey))*boxShade(vP);vec3 c=a*(uSunCol*l+uSky*.55);gl_FragColor=vec4(air(c,d),1.);}` })));
  // mountains
  const mp = [], mi = [], MS = 420; const ridge = a => { let s = 0, k = 1, f = 3; for (let i = 0; i < 7; i++) { s += k * Math.abs(Math.sin(a * f + i * 2.1 + Math.sin(a * f * .37) * 1.4)); f *= 1.93; k *= .52; } return s; };
  for (let L = 0; L < 2; L++) { const base = mp.length / 3; for (let j = 0; j <= MS; j++) { const a = j / MS * 6.28318, r = 3300 + L * 1200, h = (L ? 210 : 95) * Math.max(.05, ridge(a + L * 3) - .55) * (.6 + .4 * Math.sin(a * 2 + L)); mp.push(r * Math.cos(a), -30, r * Math.sin(a), r * Math.cos(a), h, r * Math.sin(a)); if (j < MS) { const b = base + j * 2; mi.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } } }
  const mg = new T.BufferGeometry(); mg.setAttribute('position', new T.Float32BufferAttribute(mp, 3)); mg.setIndex(mi);
  group.add(new T.Mesh(mg, new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, vertexShader: `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 vP;${LIT}void main(){float n=fbm(vec2(atan(vP.z,vP.x)*60.,vP.y*.02)),d=length(vP);vec3 a=vec3(.42,.28,.21)*(.55+.8*n);float face=.35+.65*max(0.,dot(normalize(-vec3(vP.x,-d*.5,vP.z)+vec3(n-.5)*d*1.6),uKey));vec3 c=a*(uSunCol*face*.8*smoothstep(-.02,.1,uKey.y)+uSky*.5);gl_FragColor=vec4(mix(uHaze,c,d<4000.?.52:.30),1.);}` })));

  // the building's outside: rammed earth
  const P = [], NN = [], I = []; const quad = (a, b, c, d) => { const i = P.length / 3, A = new T.Vector3(...a), n = new T.Vector3(...b).sub(A).cross(new T.Vector3(...d).sub(A)).normalize(); for (const p of [a, b, c, d]) { P.push(...p); NN.push(n.x, n.y, n.z); } I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const X = ROOM.x + TH, S0 = ROOM.s + TH, Z0 = ROOM.n - TH, up = .5 / Math.cos(TILT), a = yS + .45, b = yN + .45, ax = ROOM.ax;
  quad([-X, 0, S0], [X, 0, S0], [X, a, S0], [-X, a, S0]); quad([X, 0, Z0], [-X, 0, Z0], [-X, b, Z0], [X, b, Z0]);
  for (const s of [1, -1]) { const q = (z0, z1, h0, h1, y = 0) => s > 0 ? quad([X, y, z1], [X, y, z0], [X, h0, z0], [X, h1, z1]) : quad([-X, y, z0], [-X, y, z1], [-X, h1, z1], [-X, h0, z0]); q(zS, S0, a, a); q(zN, zS, b, a); if (s > 0) q(Z0, zN, b, b); else { q(DOOR.z1, zN, b, b); q(Z0, DOOR.z0, b, b); q(DOOR.z0, DOOR.z1, b, b, DOOR.h); } }
  quad([-X, a, S0], [X, a, S0], [X, a, zS], [-X, a, zS]); quad([-X, b, zN], [X, b, zN], [X, b, Z0], [-X, b, Z0]);
  for (const s of [1, -1]) { const x0 = s > 0 ? ax : -X, x1 = s > 0 ? X : -ax; quad([x0, a, zS], [x1, a, zS], [x1, b, zN], [x0, b, zN]); }
  // a frame around the skins
  const cy = Math.cos(TILT) * .5, sz = Math.sin(TILT) * .5; const fr = (x0, x1, y0, z0, y1, z1) => { const t = .62, dy = Math.cos(TILT) * t, dz = Math.sin(TILT) * t; quad([x0, y0, z0], [x1, y1, z1], [x1, y1 + dy, z1 + dz], [x0, y0 + dy, z0 + dz]); quad([x1, y1, z1], [x0, y0, z0], [x0, y0 + dy, z0 + dz], [x1, y1 + dy, z1 + dz]); };
  fr(-ax, ax, yS, zS, yS, zS); fr(ax, -ax, yN, zN, yN, zN); fr(ax, ax, yS, zS, yN, zN); fr(-ax, -ax, yN, zN, yS, zS); void up; void cy; void sz;
  const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); bg.setAttribute('normal', new T.Float32BufferAttribute(NN, 3)); bg.setIndex(I);
  group.add(new T.Mesh(bg, new T.ShaderMaterial({ uniforms: u, vertexShader: `varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 vP,vN;${LIT}void main(){vec3 p=vP,n=normalize(vN),alb;if(abs(n.y)>.3)alb=vec3(.52,.40,.29)*(.8+.35*fbm(p.xz*2.));else{vec2 q=abs(n.x)>.5?p.zy:p.xy;float w=(vn(vec2(q.x*.35+3.,0.))-.5)*.10;float y=(q.y+w)/.155,id=floor(y),f=fract(y);alb=mix(vec3(.50,.29,.17),vec3(.72,.51,.33),h21(vec2(id,3.7)));alb=mix(alb,vec3(.40,.30,.24),step(.86,h21(vec2(id,9.1))));alb*=.8+.28*fbm(q*vec2(7.,16.)+id*5.);alb*=1.-.3*smoothstep(.12,0.,f);}
    vec3 c=alb*(uSunCol*max(0.,dot(n,uKey))+uSky*(.35+.2*n.y)+uSunCol*.10*max(0.,uKey.y)*(1.-max(0.,n.y)));gl_FragColor=vec4(c,1.);}` })));

  // saguaros and brush, with flat shadows
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const col = (r, h, x, y, z) => { const c = new T.CapsuleGeometry(r, h, 4, 10); c.translate(x, y + h / 2, z); return c; };
  const saguaro = v => T.mergeGeometries([col(.24, 5.2, 0, 0, 0), ...(v ? [col(.15, 1.7, .85, 2.7, 0), (() => { const e = new T.CapsuleGeometry(.14, .75, 4, 8); e.rotateZ(Math.PI / 2); e.translate(.45, 2.6, 0); return e; })()] : []), ...(v > 1 ? [col(.15, 1.3, -.75, 3.3, .1), (() => { const e = new T.CapsuleGeometry(.13, .65, 4, 8); e.rotateZ(Math.PI / 2); e.translate(-.4, 3.2, .05); return e; })()] : [])]);
  const bush = () => { const b = []; for (let i = 0; i < 26; i++) { const c = new T.ConeGeometry(.02, .9 + rnd() * .5, 3); c.translate(0, .45, 0); c.rotateX((rnd() - .5) * 1.9); c.rotateZ((rnd() - .5) * 1.9); b.push(c); } for (let i = 0; i < 34; i++) { const s = new T.OctahedronGeometry(.05 + rnd() * .06); const q = rnd() * 6.28, r = .2 + rnd() * .5; s.translate(Math.cos(q) * r, .35 + rnd() * .65, Math.sin(q) * r); b.push(s); } return T.mergeGeometries(b.map(x => { const y = x.index ? x.toNonIndexed() : x; for (const k in y.attributes) if (k !== 'position' && k !== 'normal') y.deleteAttribute(k); return y; })); };
  const kinds = [[saguaro(0), 60, 1], [saguaro(1), 80, 1], [saguaro(2), 70, 1], [bush(), 900, 0]];
  const vs = shadow => `uniform vec3 uKey;varying vec3 vP,vN,vL;void main(){vL=position;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(instanceMatrix)*normal);${shadow ? 'vec4 b=instanceMatrix*vec4(0.,0.,0.,1.);float h=w.y-b.y;w.xz-=uKey.xz/max(uKey.y,.06)*h;w.y=b.y+.03;' : ''}vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  for (const [geo, n, cactus] of kinds) {
    const m = new T.InstancedMesh(geo, new T.ShaderMaterial({ uniforms: u, vertexShader: vs(false), fragmentShader: `varying vec3 vP,vN,vL;${LIT}void main(){vec3 n=normalize(vN);float d=length(vP-cameraPosition);${cactus ? 'float a=atan(vL.z,vL.x);vec3 alb=vec3(.115,.15,.075)*(.65+.5*(sin(a*16.)*.5+.5)*smoothstep(80.,10.,d)+.2*vn(vP.xy*2.));' : 'vec3 alb=vec3(.17,.16,.085);'}vec3 c=alb*(uSunCol*(max(0.,dot(n,uKey))*.85+.08)*boxShade(vP)+uSky*(.4+.15*n.y));gl_FragColor=vec4(air(c,d),1.);}` }), n);
    const sh = new T.InstancedMesh(geo, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, stencilWrite: true, stencilFunc: T.EqualStencilFunc, stencilRef: 0, stencilZPass: T.IncrementStencilOp, vertexShader: vs(true), fragmentShader: `uniform vec3 uKey;uniform float uDim;void main(){gl_FragColor=vec4(0.,0.,0.,.45*smoothstep(.03,.15,uKey.y));}` }), n);
    const o = new T.Object3D(); for (let i = 0; i < n; i++) { let x, z; do { const r = cactus ? 22 + 330 * rnd() ** 1.5 : 13 + 210 * rnd() ** 1.4, q = rnd() * 6.2832; x = r * Math.cos(q); z = r * Math.sin(q) - 5; } while (Math.abs(x) < 13 && z < 9 && z > -26 || x < -8 && Math.abs(z + 4) < 3.5); o.position.set(x, hgt(x, z) - .05, z); o.rotation.y = rnd() * 6.28; const k = cactus ? .6 + rnd() * .75 : .6 + rnd() * .9; o.scale.set(k, k, k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); sh.setMatrixAt(i, o.matrix); }
    m.frustumCulled = sh.frustumCulled = false; sh.renderOrder = 1; group.add(m, sh);
  }
  return { group, u };
}
