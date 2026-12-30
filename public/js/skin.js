// Materials. Three's standard material, bent to our purposes: it squashes, leans and wriggles, and wears patterns.
import * as T from '../vendor/three.js';
export const shared = { uTime: { value: 0 }, uNight: { value: 0 } };
export const DEFORM = `
uniform float uSq,uH,uTw,uPh,uAmp,uWob,uTime; uniform vec2 uLean;
vec3 deform(vec3 p){ float s=1./sqrt(uSq); p*=vec3(s,uSq,s); float h=p.y/uH; h=max(h,0.);
 float a=uTw*h; float c=cos(a),q=sin(a); p.xz=mat2(c,-q,q,c)*p.xz; p.xz+=uLean*h*h; p.x+=sin(p.z*3.4-uPh)*uAmp;
 p+=uWob*.045*sin(p.yzx*7.+uTime*vec3(9.,11.,10.)); return p; }`;
const NOISE = `
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float dots(vec3 x,float r){vec3 i=floor(x),f=fract(x);float d=9.;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 g=vec3(a,b,c);vec3 o=vec3(h31(i+g),h31(i+g+7.1),h31(i+g+13.7));d=min(d,length(g+.15+.7*o-f)-r*(.55+.6*o.x));}return d;}`;
const PAT = ['plain', 'stripes', 'spots', 'rings', 'checks', 'patches', 'freckles', 'fade'];
const SKIN = {
  fuzz: [0.95, 0], smooth: [0.5, 0], wet: [0.1, 0], cloud: [1, 0], paper: [0.95, 0], stone: [0.96, 0], metal: [0.27, 0.85], glass: [0.06, 0], glow: [0.6, 0], moss: [1, 0],
};
export const SHELLS = 14;
export function skin(g, s, shell) {
  const [rough, metal] = SKIN[g.cover], U = {
    uSq: { value: 1 }, uH: { value: s.H }, uTw: { value: 0 }, uPh: { value: 0 }, uAmp: { value: 0 }, uWob: { value: 0 }, uLean: { value: new T.Vector2() }, uTime: shared.uTime, uNight: shared.uNight,
    uC1: { value: new T.Color(g.c1) }, uC2: { value: new T.Color(g.c2) }, uPat: { value: PAT.indexOf(g.pattern) }, uOff: { value: (g.seed % 977) / 31 }, uLong: { value: s.long ? 1 : 0 },
    uCheek: { value: new T.Vector4() }, uBlush: { value: 0.35 }, uMouth: { value: new T.Vector3() }, uGlow: { value: g.cover === 'glow' ? 1 : g.cover === 'cloud' ? 0.12 : 0 }, uFur: { value: g.cover === 'moss' ? 0.07 : 0.13 }, uFade: { value: 1 }, uFlash: { value: 0 },
  };
  const m = new T.MeshStandardMaterial({ roughness: rough, metalness: metal, flatShading: !shell && (g.cover === 'paper' || g.cover === 'stone') });
  if (g.cover === 'glass') { m.transparent = true; m.envMapIntensity = 1.6; }
  m.customProgramCacheKey = () => 'skin' + (shell ? 'S' : '') + g.cover;
  m.onBeforeCompile = p => {
    Object.assign(p.uniforms, U);
    p.vertexShader = p.vertexShader.replace('#include <common>', `#include <common>\n${DEFORM}\nvarying vec3 vO; varying vec3 vON; varying float vL; uniform float uFur; uniform vec3 uMouth;`)
      .replace('#include <begin_vertex>', `vO=position; vON=normal; vL=0.;
        ${shell ? `vL=(float(gl_InstanceID)+1.)/${SHELLS}.; float md=smoothstep(.1,.3,distance(position,uMouth)); vec3 q=position+normal*uFur*vL*(.25+.75*md)*(.8+.35*sin(position.x*5.)*sin(position.y*6.)); q.y-=uFur*.45*vL*vL; q.xz-=uLean*vL*vL*.22;` : 'vec3 q=position;'}
        vec3 transformed=deform(q);`);
    p.fragmentShader = p.fragmentShader.replace('#include <common>', `#include <common>\n${NOISE}
      varying vec3 vO; varying vec3 vON; varying float vL; uniform vec3 uC1,uC2; uniform int uPat; uniform float uOff,uLong,uH,uBlush,uGlow,uTime,uNight,uFade,uFlash; uniform vec4 uCheek;
      vec3 coat(vec3 o){ vec3 p=o+uOff; float y=o.y/uH, m=0.; float ax=mix(o.y,o.z,uLong);
        if(uPat==1) m=smoothstep(-.12,.12,sin(ax*15.+n3(p*3.)*3.5)-.25);
        else if(uPat==2) m=1.-smoothstep(-.02,.03,dots(p*3.6,.3));
        else if(uPat==3) m=smoothstep(-.1,.1,sin(ax*11.+uOff));
        else if(uPat==4){vec3 k=sin(o*11.+.6);m=smoothstep(-.03,.03,k.x*k.y*(abs(k.z)<.0?1.:k.z));}
        else if(uPat==5) m=smoothstep(.5,.56,n3(p*2.7)+.12*n3(p*8.));
        else if(uPat==6) m=(1.-smoothstep(-.02,.05,dots(p*8.5,.2)))*smoothstep(.25,.6,y+.25*n3(p*3.));
        else if(uPat==7) m=smoothstep(.2,.95,y+.12*n3(p*4.)-.06);
        vec3 c=mix(uC1,uC2,m*(uPat==6?.85:1.));
        float belly=smoothstep(.55,.95,normalize(vON).z)*smoothstep(.62,.2,y)*(1.-uLong*.6); c=mix(c,mix(c,vec3(1.,.95,.86),.55),belly*.65);
        return c; }`)
      .replace('#include <color_fragment>', `
        ${shell ? `vec3 cc=vO*58.; vec3 ci=floor(cc); float hh=h31(ci+3.); vec3 cf=fract(cc)-.5; if(hh<vL*.93||length(cf)>.72*(1.-vL*.75)+.12) discard;` : ''}
        vec3 co=coat(vO);
        ${shell ? 'co*=mix(.52,1.12,vL)*(.9+.2*hh);' : g.cover === 'fuzz' || g.cover === 'moss' ? 'co*=.5;' : ''}
        ${g.cover === 'moss' && shell ? 'co=mix(co,mix(co,vec3(.45,.6,.2),.6),vL);' : ''}
        ${g.cover === 'stone' ? 'co*=.78+.4*n3(vO*14.)*n3(vO*31.)+.12*n3(vO*60.); co=mix(co,vec3(.36,.44,.2),smoothstep(.62,.8,n3(vO*3.+4.)*.6+.5*normalize(vON).y)*.55);' : ''}
        ${g.cover === 'paper' ? 'co*=.93+.1*n3(vO*vec3(40.,220.,40.));' : ''}
        float ck=min(distance(vO,uCheek.xyz),distance(vO,uCheek.xyz*vec3(-1.,1.,1.))); co=mix(co,vec3(.93,.38,.4),(1.-smoothstep(uCheek.w*.35,uCheek.w,ck))*uBlush);
        diffuseColor.rgb=co*(.72+.28*smoothstep(-.05,.35,vO.y));`)
      .replace('#include <emissivemap_fragment>', `
        vec3 vd=normalize(vViewPosition); float rim=pow(1.-clamp(dot(normal,vd),0.,1.),3.);
        totalEmissiveRadiance+=co*uGlow*(.42+.12*sin(uTime*1.7+uOff))*(1.+uNight*.9);
        totalEmissiveRadiance+=co*rim*.22*(1.-uNight*.6)+vec3(1.,.93,.75)*uFlash;
        ${g.cover === 'glass' ? 'diffuseColor.a=clamp(.38+rim*.75,0.,1.); totalEmissiveRadiance+=co*(.12+.25*uNight);' : ''}`);
    if (g.cover === 'smooth' || g.cover === 'fuzz' || g.cover === 'cloud' || g.cover === 'moss') // light bleeds a little past the edge
      p.fragmentShader = p.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nreflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.55,.4)*.09;`);
  };
  return { m, U };
}
export function eyeMat(g) {
  const U = { uGaze: { value: new T.Vector3(0, 0, 1) }, uLid: { value: 0 }, uLow: { value: 0 }, uSkin: { value: new T.Color(g.c1).multiplyScalar(0.82) }, uIris: { value: new T.Color(g.c2) }, uSlant: { value: 0 }, uPupil: { value: 0.5 } };
  const h = {}; U.uIris.value.getHSL(h); U.uIris.value.setHSL(h.h, Math.max(h.s, 0.45), Math.min(0.42, Math.max(0.25, h.l * 0.7)));
  const m = new T.MeshStandardMaterial({ roughness: 0.12, metalness: 0 });
  m.customProgramCacheKey = () => 'eye';
  m.onBeforeCompile = p => {
    Object.assign(p.uniforms, U);
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying float vS;').replace('#include <begin_vertex>', 'vec3 transformed=position; vO=position; vS=sign(instanceMatrix[3].x+.0001);');
    p.fragmentShader = p.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; varying float vS; uniform vec3 uGaze,uSkin,uIris; uniform float uLid,uLow,uSlant,uPupil;`)
      .replace('#include <color_fragment>', `vec3 n=normalize(vO),g=normalize(uGaze); float d=acos(clamp(dot(n,g),-1.,1.));
        vec3 c=vec3(.96,.94,.9); c=mix(c,c*.72,smoothstep(.2,1.,n.y)*.6);
        vec3 ir=mix(uIris*1.7,uIris*.6,smoothstep(.45,.84,d)); c=mix(ir,c,smoothstep(.8,.86,d)); c=mix(vec3(.025,.02,.035),c,smoothstep(uPupil,uPupil+.06,d));
        float hl=1.-smoothstep(.17,.22,acos(clamp(dot(n,normalize(g+vec3(.42,.5,0.))),-1.,1.))); hl=max(hl,.6*(1.-smoothstep(.08,.12,acos(clamp(dot(n,normalize(g+vec3(-.35,-.32,0.))),-1.,1.)))));
        float y=n.y+uSlant*n.x*vS; float up=mix(1.1,-.12,uLid),lo=mix(-1.1,-.12,max(uLow,smoothstep(.75,1.,uLid)));
        float lid=max(smoothstep(up-.03,up+.03,y),1.-smoothstep(lo-.03,lo+.03,y)); float edge=1.-smoothstep(.0,.09,min(abs(y-up),abs(y-lo)));
        c=mix(c,uSkin*(1.-.55*edge),lid); hl*=1.-lid; diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.7,lid);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(hl)*.9;');
  };
  return { m, U };
}
export function mouthMat(dark) {
  const U = { uOpen: { value: 0 }, uSmile: { value: 0.6 }, uLine: { value: new T.Color(dark ? '#e9d9cf' : '#3a1f28') } };
  const m = new T.MeshStandardMaterial({ roughness: 0.6, transparent: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  m.customProgramCacheKey = () => 'mouth';
  m.onBeforeCompile = p => {
    Object.assign(p.uniforms, U);
    p.vertexShader = p.vertexShader.replace('#include <common>', `#include <common>\n${DEFORM}\nattribute vec2 muv; varying vec2 vM;`).replace('#include <begin_vertex>', 'vec3 transformed=deform(position); vM=muv;');
    p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vM; uniform float uOpen,uSmile; uniform vec3 uLine;')
      .replace('#include <color_fragment>', `float w=mix(.8,.62,uOpen); float x=vM.x/w; float k=1.-x*x; if(k<-.06) discard; k=max(k,0.); float c=-uSmile*.42*k+uSmile*.16; float e=pow(k,.6);
        float a=c+uOpen*.38*e,b=c-uOpen*.62*e; float th=.085; float dd=max(vM.y-a,b-vM.y); if(dd>th) discard;
        vec3 mc=uLine; if(dd<0.){ mc=vec3(.2,.05,.09); float t=smoothstep(.0,.05,-(vM.y-(b+.34*uOpen-.25*x*x))); mc=mix(mc,vec3(.9,.42,.45),t);} diffuseColor.rgb=mc;`);
  };
  return { m, U };
}
