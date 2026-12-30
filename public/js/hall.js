// The building, seen from inside: two skins, the light between them, and everything that light touches.
import * as T from '../vendor/three.js';
import { W, H as FH } from './film.js';
import { PAGES, STEP, HOLE, BLUR, PITCH, LANE, GAP, LANES } from './plates.js';
import { FIRST } from './story.js';
import { SITE } from './astro.js';
const f1 = x => `(${Number(x).toFixed(5)})`;
export const TILT = SITE.lat * Math.PI / 180, ROOM = { x: 9, s: 4.5, n: -20.5, hc: 7.4, half: 2.95, ax: 6.75 };
export const U = new T.Vector3(1, 0, 0), V = new T.Vector3(0, Math.sin(TILT), -Math.cos(TILT)), N = new T.Vector3(0, Math.cos(TILT), Math.sin(TILT)), C = new T.Vector3(0, ROOM.hc, 0);
export const DOOR = { z0: -4.6, z1: -3.2, h: 2.3 };
export const onSkin = (u, v, n = 0) => C.clone().addScaledVector(U, u / 1000).addScaledVector(V, v / 1000).addScaledVector(N, n / 1000);
const yS = ROOM.hc - ROOM.half * Math.sin(TILT), yN = ROOM.hc + ROOM.half * Math.sin(TILT), zS = ROOM.half * Math.cos(TILT), zN = -zS;
export const SECTION = { yS, yN, zS, zN };

export const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
vec3 floorTone(vec2 p){float n=fbm(p*1.7),m=fbm(p*9.+n*3.);vec3 c=mix(vec3(.60,.54,.45),vec3(.74,.69,.60),n*.8+.2);c*=.86+.2*m;
  float line=smoothstep(.016,.010,abs(p.x));return mix(c,vec3(.62,.42,.16),line*step(-20.2,p.y));}
`;
const NV = 24;
export function makeHall(pl) {
  const group = new T.Group();
  const shared = {
    uShift: { value: new T.Vector2() }, uTime: { value: 0 }, uSun: { value: new T.Vector3(0, 1, 0) }, uTint: { value: new T.Color(1, .93, .8) }, uPower: { value: 1 },
    uMoonOff: { value: new T.Vector3(9999, 0, 0) }, uPhase: { value: new T.Vector3(0, 0, -1) }, uAp: { value: 1 },
    uV: { value: Array.from({ length: NV }, () => new T.Vector4()) }, uAmb: { value: 0 }, uSky: { value: new T.Color(.3, .5, .9) }, uDust: { value: 1 }, uNear: { value: 6 }, uPx: { value: 1 / 900 },
  };
  // --- walls, floor, ceiling
  const inside = new T.ShaderMaterial({
    uniforms: shared, vertexShader: `attribute float kind;varying vec3 vP,vN;varying float vK;void main(){vP=position;vN=normal;vK=kind;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform vec4 uV[${NV}];uniform vec3 uTint,uSky;uniform float uAmb;varying vec3 vP,vN;varying float vK;${NOISE}
    void main(){
      vec3 alb,n=normalize(vN),p=vP;
      if(vK<.5)alb=floorTone(p.xz);
      else if(vK<1.5){ // rammed earth: each layer was one afternoon
        vec2 q=abs(n.x)>.5?p.zy:p.xy;float wob=(vn(q*vec2(.35,.0)+3.)-.5)*.10+(vn(q*vec2(2.3,.0))-.5)*.03;float y=(q.y+wob)/.155,id=floor(y),fr=fract(y);
        float a=h21(vec2(id,3.7)),b=h21(vec2(id,9.1));alb=mix(vec3(.50,.29,.17),vec3(.70,.50,.33),a);alb=mix(alb,vec3(.40,.30,.24),step(.86,b));
        alb*=.80+.28*fbm(q*vec2(7.,16.)+id*5.);alb*=1.-.35*smoothstep(.12,.0,fr)-.10*smoothstep(.75,1.,fr);
        vec2 g=q*70.;alb*=1.+.16*(h21(floor(g))-.5);}
      else{alb=vec3(.34,.31,.28)*(.85+.3*fbm(p.xz*3.));float bd=abs(fract(p.x/.9)-.5);alb*=1.-.3*smoothstep(.49,.5,bd);}
      float e=0.;for(int i=0;i<${NV};i++){vec3 d=vec3(uV[i].x,0.,uV[i].y)-p;float r2=dot(d,d)+.05;vec3 l=d/sqrt(r2);e+=uV[i].z*max(0.,dot(n,l))*max(0.,-l.y)/(3.1416*r2+uV[i].w);}
      float ao=1.;ao*=.55+.45*smoothstep(0.,1.2,vK<.5?min(min(9.-abs(p.x),4.5-p.z),p.z+20.5):p.y);
      vec3 c=uTint*vec3(1.,.86,.68)*(e*2.6+uAmb*ao);
      vec3 dd=vec3(-9.,1.2,${f1((DOOR.z0 + DOOR.z1) / 2)})-p;float dr=dot(dd,dd)+.3;vec3 dl=dd/sqrt(dr);c+=uSky*2.2*max(0.,dot(n,dl))*max(0.,-dl.x)/(3.1416*dr);c+=(uSky*.0035+vec3(.0030,.0032,.0042))*ao;
      gl_FragColor=vec4(c*alb,1.);}` });
  const pos = [], nor = [], kind = [], idx = [];
  const quad = (a, b, c, d, k) => { const i = pos.length / 3, n = new T.Vector3().crossVectors(new T.Vector3().subVectors(new T.Vector3(...b), new T.Vector3(...a)), new T.Vector3().subVectors(new T.Vector3(...d), new T.Vector3(...a))).normalize(); for (const p of [a, b, c, d]) { pos.push(...p); nor.push(n.x, n.y, n.z); kind.push(k); } idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const { x: X, s: S, n: Z, ax } = ROOM;
  quad([-X, 0, S], [X, 0, S], [X, 0, Z], [-X, 0, Z], 0);
  quad([X, 0, S], [-X, 0, S], [-X, yS, S], [X, yS, S], 1); quad([-X, 0, Z], [X, 0, Z], [X, yN, Z], [-X, yN, Z], 1);
  const side = (x, z0, z1, y0a, y1a, y1b, y0b = y0a) => x > 0 ? quad([x, y0a, z0], [x, y0b, z1], [x, y1b, z1], [x, y1a, z0], 1) : quad([x, y0b, z1], [x, y0a, z0], [x, y1a, z0], [x, y1b, z1], 1);
  for (const x of [X, -X]) {
    side(x, zS, S, 0, yS, yS); side(x, zN, zS, 0, yN, yS);
    if (x > 0) side(x, Z, zN, 0, yN, yN); else { side(x, DOOR.z1, zN, 0, yN, yN); side(x, Z, DOOR.z0, 0, yN, yN); side(x, DOOR.z0, DOOR.z1, DOOR.h, yN, yN); }
  }
  const x2 = -X - .6; // the doorway's own thickness
  quad([x2, 0, DOOR.z0], [-X, 0, DOOR.z0], [-X, DOOR.h, DOOR.z0], [x2, DOOR.h, DOOR.z0], 1); quad([-X, 0, DOOR.z1], [x2, 0, DOOR.z1], [x2, DOOR.h, DOOR.z1], [-X, DOOR.h, DOOR.z1], 1);
  quad([x2, 0, DOOR.z1], [-X, 0, DOOR.z1], [-X, 0, DOOR.z0], [x2, 0, DOOR.z0], 0); quad([x2, DOOR.h, DOOR.z0], [-X, DOOR.h, DOOR.z0], [-X, DOOR.h, DOOR.z1], [x2, DOOR.h, DOOR.z1], 2);
  quad([-X, yS, zS], [X, yS, zS], [X, yS, S], [-X, yS, S], 2); quad([-X, yN, Z], [X, yN, Z], [X, yN, zN], [-X, yN, zN], 2);
  quad([-X, yN, zN], [-ax, yN, zN], [-ax, yS, zS], [-X, yS, zS], 2); quad([ax, yN, zN], [X, yN, zN], [X, yS, zS], [ax, yS, zS], 2);
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('kind', new T.Float32BufferAttribute(kind, 1)); geo.setIndex(idx);
  group.add(new T.Mesh(geo, inside));

  // --- the skins, with every hole in its place
  const ot = new Float32Array(W * FH * 4), lane = new Uint8Array(W * LANES);
  for (let i = 0; i < W * FH; i++) { ot[4 * i] = pl.outer[2 * i]; ot[4 * i + 1] = pl.outer[2 * i + 1]; }
  for (let x = 0; x < W; x++) { const us = [...Array(LANES).keys()].map(y => [pl.outer[2 * (y * W + x)], y]).sort((a, b) => a[0] - b[0]); us.forEach(([, y], l) => lane[l * W + x] = y); }
  const tex = (d, w, h, fmt, type) => { const t = new T.DataTexture(d, w, h, fmt, type); t.needsUpdate = true; return t; };
  const film = new Uint8Array(W * FH * PAGES); pl.frames.forEach((f, p) => { for (let i = 0; i < f.length; i++) film[p * W * FH + i] = f[i] * 255; });
  const film3 = new T.Data3DTexture(film, W, FH, PAGES); film3.format = T.RedFormat; film3.unpackAlignment = 1; film3.needsUpdate = true;
  const laneT = tex(lane, W, LANES, T.RedFormat, T.UnsignedByteType); laneT.unpackAlignment = 1;
  Object.assign(shared, { tOuter: { value: tex(ot, W, FH, T.RGBAFormat, T.FloatType) }, tLane: { value: laneT }, tFilm: { value: film3 } });
  const HOLES = `uniform sampler2D tOuter,tLane;uniform highp sampler3D tFilm;
    float disc(float d,float px){return 1.-smoothstep(${f1(HOLE / 2)}-px*.6,${f1(HOLE / 2)}+px*.6,d);}
    float outerHole(vec2 p,float px){vec2 c=vec2(floor(p.x/${f1(PITCH)}+${f1(W / 2)}),floor(${f1(FH / 2)}-p.y/${f1(PITCH)}));if(c.x<0.||c.y<0.||c.x>=${f1(W)}||c.y>=${f1(FH)})return 0.;vec2 o=texelFetch(tOuter,ivec2(c),0).xy;return disc(length(p-o),px);}
    float innerHole(vec2 p,float px){float cx=floor(p.x/${f1(PITCH)}+${f1(W / 2)});if(cx<0.||cx>=${f1(W)})return 0.;float r=0.;
      float base=texelFetch(tOuter,ivec2(int(cx),0),0).x;float l0=0.;for(int l=0;l<${LANES};l++){int y=int(texelFetch(tLane,ivec2(int(cx),l),0).r*255.+.5);float u=texelFetch(tOuter,ivec2(int(cx),y),0).x;if(abs(p.x-u)>${f1(HOLE)})continue;
        for(int k=0;k<9;k++){int yy=y+k*${LANES};if(yy>=${FH})break;float v=${f1(PITCH)}*(${f1(FH / 2)}-float(yy)-.5);float f=floor((v-p.y)/${f1(STEP)}+.5)-${f1(FIRST)};if(f<0.||f>=${f1(PAGES)})continue;
          if(texelFetch(tFilm,ivec3(int(cx),yy,int(f)),0).r>.5)r=max(r,disc(length(vec2(p.x-u,p.y-v+(f+${f1(FIRST)})*${f1(STEP)})),px));}}return r;}`;
  const skinGeo = new T.PlaneGeometry(2 * ax + .06, 2 * ROOM.half + .06); const basis = new T.Matrix4().makeBasis(U, V, N);
  const skin = (off, body, sideMode) => { const m = new T.Mesh(skinGeo, new T.ShaderMaterial({ uniforms: shared, side: sideMode, vertexShader: `varying vec2 vS;varying vec3 vP;void main(){vS=position.xy*1000.;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec2 vS;varying vec3 vP;uniform vec3 uTint,uSky,uSun;uniform float uPower,uAmb,uAp;uniform vec4 uV[${NV}];${NOISE}${HOLES}
      const vec3 aU=vec3(1,0,0),aV=vec3(0,${f1(V.y)},${f1(V.z)}),aN=vec3(0,${f1(N.y)},${f1(N.z)});void main(){vec2 fw=fwidth(vS);float px=max(fw.x,fw.y);${body}}` })); m.applyMatrix4(basis); m.position.copy(onSkin(0, 0, off)); group.add(m); return m; };
  // Seen from below: dark steel with the light of the floor on it. Look closely and you look through both skins at the sky.
  const inner = skin(0, `float e=0.;for(int i=0;i<${NV};i++){vec3 d=vec3(uV[i].x,0.,uV[i].y)-vP;float r2=dot(d,d);vec3 l=d/sqrt(r2);e+=uV[i].z*max(0.,dot(-aN,l))*max(0.,-l.y)/(3.1416*r2);}
      vec3 c=uTint*vec3(1.,.86,.68)*(e*2.6+uAmb*.7)*vec3(.34,.29,.24)*(.8+.4*fbm(vS*.004));vec2 seam=abs(fract(vS/vec2(1687.5,1475.)+.5)-.5)*vec2(1687.5,1475.);c*=1.-.6*(1.-smoothstep(4.,9.,min(seam.x,seam.y)));
      float fade=1.-smoothstep(2.,7.,px);if(fade>0.){float h=innerHole(vS,px);vec3 r=normalize(vP-cameraPosition);float dn=dot(r,aN);vec3 thru=c*.05;if(dn>.05){vec2 q=vS+vec2(dot(r,aU),dot(r,aV))/dn*${f1(GAP)};float o=outerHole(q,px*1.5);thru=mix(thru,uSky*1.6+uTint*uPower*40.*smoothstep(.99993,.99999,dot(r,uSun)),o);}
      c=mix(c,thru,h*fade);}gl_FragColor=vec4(c,1.);`, T.BackSide);
  const mid = skin(0, `vec3 c=vec3(.05)*uSky+uTint*.004;c*=.8+.4*fbm(vS*.004);float h=innerHole(vS,px)*(1.-smoothstep(2.,7.,px));gl_FragColor=vec4(c*(1.-h*.95),1.);`, T.FrontSide);
  const under = skin(GAP, `vec3 c=vec3(.028)*uSky+uTint*.002;float h=outerHole(vS,px)*(1.-smoothstep(4.,12.,px));gl_FragColor=vec4(mix(c,uSky*1.5,h),1.);`, T.BackSide);
  // Seen from outside: weathered steel, one hole for every dot of the picture.
  const top = skin(GAP + 4, `float n=fbm(vS*.0016),m=fbm(vS*.012+n*4.);vec3 alb=mix(vec3(.36,.17,.09),vec3(.50,.27,.14),n)*(.7+.5*m);vec2 seam=abs(fract(vS/vec2(1687.5,1475.)+.5)-.5)*vec2(1687.5,1475.);alb*=1.-.55*(1.-smoothstep(4.,10.,min(seam.x,seam.y)));
      vec3 c=alb*(uTint*uPower*max(0.,dot(aN,uSun))*uAp*1.5+uSky*.5);float h=outerHole(vS,px);c*=1.-h*.96*(1.-smoothstep(12.,40.,px));gl_FragColor=vec4(c,1.);`, T.FrontSide);

  // --- light: one patch and one shaft for each pair of holes that agree
  const MAX = 9000, buf = { pos: new Float32Array(MAX * 2), off: new Float32Array(MAX * 2), lum: new Float32Array(MAX), id: new Int32Array(MAX), count: 0, total: 0 };
  const aP = new T.InstancedBufferAttribute(buf.pos, 2).setUsage(T.DynamicDrawUsage), aO = new T.InstancedBufferAttribute(buf.off, 2).setUsage(T.DynamicDrawUsage), aL = new T.InstancedBufferAttribute(buf.lum, 1).setUsage(T.DynamicDrawUsage);
  const LAND = `uniform vec2 uShift;attribute vec2 iP,iO;attribute float iL;const vec3 aU=vec3(1,0,0),aV=vec3(0,${f1(V.y)},${f1(V.z)}),aN=vec3(0,${f1(N.y)},${f1(N.z)});
    vec3 ro(){return vec3(0,${f1(C.y)},0)+(iP.x*aU+iP.y*aV)*.001+aN*${f1(GAP / 1000)};}
    vec3 rd(vec2 s){return (aU*s.x+aV*s.y-aN*${f1(GAP)})*.001;}
    vec4 surf(vec3 o,vec3 d){vec4 best=vec4(0,1,0,0);float t=-o.y/d.y;if(d.y>=0.)t=1e9;float tx=((d.x>0.?${f1(X)}:-${f1(X)})-o.x)/d.x;if(abs(d.x)>1e-6&&tx<t){t=tx;best=vec4(d.x>0.?-1.:1.,0,0,-${f1(X)});}float tz=(${f1(Z)}-o.z)/d.z;if(d.z<-1e-6&&tz<t){t=tz;best=vec4(0,0,1,${f1(Z)});}return best;}
    vec3 hit(vec3 o,vec3 d,vec4 s){return o+d*((s.w-dot(s.xyz,o))/dot(s.xyz,d));}`;
  const inst = (g, vs, fs, order) => { const ig = new T.InstancedBufferGeometry(); ig.index = g.index; ig.setAttribute('position', g.attributes.position); ig.setAttribute('iP', aP); ig.setAttribute('iO', aO); ig.setAttribute('iL', aL); const m = new T.Mesh(ig, new T.ShaderMaterial({ uniforms: shared, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = order; group.add(m); return m; };
  const dots = inst(new T.PlaneGeometry(2, 2), `${LAND}varying vec2 vQ,vE;varying vec3 vW;varying float vC;void main(){vec3 o=ro();vec4 s=surf(o,rd(uShift));vQ=position.xy*${f1(BLUR / 2 * 1.08)}*length(vec3(uShift/${f1(GAP)},1.));vE=iO;vec3 d=rd(uShift+vQ);vW=hit(o,d,s)+s.xyz*.004;vC=abs(dot(s.xyz,normalize(d)));gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
    `varying vec2 vQ,vE;varying vec3 vW;varying float vC;uniform vec3 uTint,uMoonOff,uPhase;uniform float uPower;${NOISE}
     float ov(float d){d=min(d/${f1(HOLE)},1.);return .63662*(acos(d)-d*sqrt(1.-d*d));}
     void main(){float R=${f1(BLUR / 2)},r=length(vQ),aa=fwidth(r);float I=1.-smoothstep(R-aa,R+aa,r);I*=ov(length(vE-vQ));
      if(uMoonOff.x<900.){float m=length(vQ-uMoonOff.xy);I*=smoothstep(uMoonOff.z-aa,uMoonOff.z+aa,m);}
      if(uPhase.z>-.999){vec2 q=vQ/R;float x=dot(q,uPhase.xy),y=dot(q,vec2(-uPhase.y,uPhase.x));float e=x-uPhase.z*sqrt(max(0.,1.-y*y));I*=smoothstep(-aa/R,aa/R,e);}
      vec3 alb=vW.y<.01?floorTone(vW.xz):vec3(.6,.42,.28);gl_FragColor=vec4(alb*uTint*(I*uPower*vC*6.),0.);}`, 2);
  const ribbon = new T.PlaneGeometry(2, 1, 1, 1); ribbon.translate(0, .5, 0);
  const beams = inst(ribbon, `${LAND}uniform float uPx,uNear;varying float vX,vY,vI;varying vec3 vW;void main(){vec3 o=ro(),d=rd(uShift);vec4 s=surf(o,d);vec3 b=hit(o,d,s),a=o+d;vec3 p=mix(a,b,position.y),c=cameraPosition-p;float dist=length(c);vec3 dir=normalize(b-a),sd=normalize(cross(dir,c));float w=mix(.006,.034,position.y),m=dist*uPx*1.1;float ww=max(w,m);p+=sd*position.x*ww;vX=position.x;vY=position.y;
      float g=.72,mu=dot(-dir,-c/dist);float ph=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);vI=iL*(w/ww)*(.35+.65*ph)*smoothstep(.05,uNear,dist)/max(.35,length(cross(dir,c/dist)));vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `varying float vX,vY,vI;varying vec3 vW;uniform vec3 uTint;uniform float uPower,uTime,uDust;${NOISE}void main(){float n=vn3(vW*1.3+vec3(uTime*.05,-uTime*.03,uTime*.02))*.7+vn3(vW*5.+vec3(-uTime*.06,uTime*.04,0.))*.5;float I=exp(-vX*vX*4.5)*vI*n*mix(1.6,.7,vY);gl_FragColor=vec4(uTint*uPower*uDust*I*.0125,0.);}`, 5);

  // --- brass marks along the meridian line, one for each page, longer at the solstices and the equinox
  const marks = []; const floorZ = f => { const t = f * STEP / GAP, d = V.clone().multiplyScalar(-t).addScaledVector(N, -1); return -C.y / d.y * d.z; };
  for (let f = FIRST; f < FIRST + PAGES; f++) { const big = Math.abs(f) === 44 || f === 0, g = new T.PlaneGeometry(big ? 1.1 : f % 4 ? .10 : .22, big ? .02 : .009); g.rotateX(-Math.PI / 2); g.translate(0, .003, floorZ(f)); marks.push(g); }
  const mk = new T.Mesh(T.mergeGeometries(marks), new T.ShaderMaterial({ uniforms: shared, vertexShader: `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 vP;uniform float uAmb;uniform vec3 uTint,uSky;void main(){gl_FragColor=vec4(vec3(.75,.48,.17)*(uTint*uAmb*1.3+uSky*.01),1.);}`, polygonOffset: true, polygonOffsetFactor: -2 })); group.add(mk);

  // --- a chair, for size and for company
  const parts = []; const box = (w, h, d, x, y, z, rx = 0) => { const g = new T.BoxGeometry(w, h, d); g.rotateX(rx); g.translate(x, y, z); parts.push(g); };
  box(.44, .035, .42, 0, .45, 0); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(.035, b > 0 ? .95 : .45, .035, a * .2, b > 0 ? .475 : .225, b * .19); box(.40, .09, .02, 0, .86, .19); box(.40, .05, .02, 0, .68, .19);
  const cg = T.mergeGeometries(parts); cg.rotateY(.5); cg.translate(7.3, 0, -2.2); const ck = new Float32Array(cg.attributes.position.count).fill(2); cg.setAttribute('kind', new T.BufferAttribute(ck, 1)); group.add(new T.Mesh(cg, inside));

  const cells = Array.from({ length: NV }, () => [0, 0, 0]);
  function update({ count, total }, su, sv, cosFloor) {
    for (const a of [aP, aO, aL]) { a.clearUpdateRanges(); a.addUpdateRange(0, count * a.itemSize); a.needsUpdate = true; }
    dots.geometry.instanceCount = beams.geometry.instanceCount = count; dots.visible = beams.visible = count > 0;
    for (const c of cells) c[0] = c[1] = c[2] = 0;
    const d = V.clone().multiplyScalar(sv).addScaledVector(U, su).addScaledVector(N, -GAP); let fl = 0;
    for (let k = 0; k < count; k++) {
      const u = buf.pos[2 * k], v = buf.pos[2 * k + 1], c = cells[Math.min(5, (u / (PITCH * W) + .5) * 6 | 0) + 6 * Math.min(3, (v / (PITCH * FH) + .5) * 4 | 0)], l = buf.lum[k];
      const oy = C.y + v / 1000 * V.y + .5 * N.y, oz = v / 1000 * V.z + .5 * N.z, t = -oy / d.y; let x = u / 1000 + d.x * t, z = oz + d.z * t; x = Math.max(-X, Math.min(X, x)); z = Math.max(Z, z);
      c[0] += x * l; c[1] += z * l; c[2] += l;
    }
    const area = .0021 * 7 * shared.uPower.value * cosFloor; // light carried by one full patch
    cells.forEach((c, i) => { const v = shared.uV.value[i]; if (c[2]) v.set(c[0] / c[2], c[1] / c[2], c[2] * area, 1.2); else v.set(0, 0, 0, 1); fl += c[2] * area; });
    shared.uAmb.value = fl * .0050;
  }
  return { group, shared, buf, update, floorZ, dots, beams, skins: { inner, mid, under, top } };
}
