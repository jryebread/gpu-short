// A human eye in macro: fibrous iris under a clear cornea, wet white, lids with pores, lashes. Units: eyeball
// radius 1 (12 mm), looking along +z. The cornea's highest point is at z = APEX. set({pupil}) = pupil radius.
import * as T from 'three';
import {GLSL_NOISE} from '../kit/realism/noise.ts';
import {rand, range} from '../kit/motion/time.ts';

export const APEX = 1.1007, IRIS = 0.5;
const CR = 0.65, CZ = APEX - CR; // cornea sphere

const irisMaterial = () => new T.ShaderMaterial({
  uniforms: {pupil: {value: 0.19}, glow: {value: 1}, key: {value: new T.Vector3(-0.5, 0.75, 0.6).normalize()}},
  vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 p; uniform float pupil,glow; uniform vec3 key; ${GLSL_NOISE}
    float rid(float v){ return 1.-abs(v*2.-1.); }
    // height of the fibres at radius r (0 pupil edge, 1 outer edge) and direction d
    float fib(vec2 d,float r,float fw){ vec3 w=vec3(d*2.6,r*2.2); float bend=(rzNoise(w)-.5)*.22+(rzNoise(vec3(d*9.,r*5.))-.5)*.055; float ca=cos(bend),sa=sin(bend); d=mat2(ca,sa,-sa,ca)*d;
      float a=rid(rzNoise(vec3(d*17.,r*1.3+4.))), b=rid(rzNoise(vec3(d*38.,r*2.4+9.))), c=rzNoise(vec3(d*85.,r*4.));
      float k=smoothstep(.50,.80,rzNoise(vec3(d*5.5,r*3.1+20.)))*smoothstep(.22,.42,r)*(1.-smoothstep(.62,.9,r)); // crypts: gaps in the weave
      float h=pow(a,2.2)*.55+pow(b,1.8)*.38*clamp(1.6-fw*60.,0.,1.)+c*.16*clamp(1.4-fw*130.,0.,1.); h*=1.-.72*k; h+=.22*exp(-pow((r-.30-.05*rid(rzNoise(vec3(d*7.,1.))))*13.,2.)); return h; }
    void main(){ float R=length(p.xy)/${IRIS.toFixed(2)}; vec2 d=normalize(p.xy+1e-6); float pr=pupil/${IRIS.toFixed(2)}, r=(R-pr)/(1.-pr), fw=length(fwidth(p.xy));
      float e=.012; float h=fib(d,r,fw), hr=fib(d,r+.025,fw); vec2 d2=normalize(d+vec2(-d.y,d.x)*e); float ha=fib(d2,r,fw);
      vec3 n=normalize(vec3(-d*(hr-h)*1.5-vec2(-d.y,d.x)*(ha-h)*2.6,1.)); float df=max(0.,dot(n,key)), spec=pow(max(0.,dot(reflect(-key,n),vec3(0.,0.,1.))),14.);
      vec3 amber=vec3(.62,.25,.045), teal=vec3(.045,.25,.30), blue=vec3(.05,.15,.33), pale=vec3(.42,.62,.62); float am=1.-smoothstep(.10,.50,r+.22*(rzNoise(vec3(d*6.,2.))-.5)+.1*(h-.5));
      vec3 c=mix(mix(teal,blue,smoothstep(.35,.95,r)),amber,am); c=mix(c*.20,mix(c*1.9,pale,.30*(1.-am)),smoothstep(.12,.95,h));
      c*=.35+1.25*df; c+=spec*vec3(.30,.32,.30)*h; float caustic=smoothstep(-.1,1.,dot(d,normalize(-key.xy)))*smoothstep(.15,.75,r); c*=1.+1.5*caustic; // light gathered by the cornea on the far side
      c*=smoothstep(1.02,.80,R+.03*(rzNoise(vec3(d*14.,0.))-.5))*.93+.07; c*=1.-.55*smoothstep(.28,.62,p.y/${IRIS.toFixed(2)}*.5+.12); // limbal ring; shade of the upper lid
      float ruff=smoothstep(.035,.0,abs(r-.012))*(.5+.5*rzNoise(vec3(d*60.,0.))); c=mix(c,vec3(.10,.035,.012),ruff*.8);
      c=mix(vec3(.0012,.0012,.002),c,smoothstep(-.012,.02,r)); gl_FragColor=vec4(c*glow,1.); }`,
});

const corneaMaterial = () => new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {k: {value: 1}},
  vertexShader: 'varying vec3 n,v; void main(){ n=normalize(normalMatrix*normal); vec4 q=modelViewMatrix*vec4(position,1.); v=normalize(q.xyz); gl_Position=projectionMatrix*q; }',
  fragmentShader: `varying vec3 n,v; uniform float k; float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
    void main(){ vec3 N=normalize(n),r=reflect(normalize(v),N); float f=.03+.97*pow(1.-max(0.,-dot(normalize(v),N)),5.); vec3 c=vec3(0.);
      vec2 w=r.xy/max(.05,r.z+1.)-vec2(-.40,.49); w=mat2(.97,.24,-.24,.97)*w; float s=smoothstep(.012,-.012,box(w,vec2(.105,.15),.02)); s*=1.-smoothstep(.012,.006,abs(w.x))*.9; s*=1.-smoothstep(.012,.006,abs(w.y-.01))*.9; c+=vec3(1.,1.02,1.1)*s*1.9;
      c+=vec3(.30,.42,.75)*f*.35*smoothstep(-.2,.8,r.y)*step(0.,r.z+.6); vec2 w2=r.xy/max(.05,r.z+1.)-vec2(.52,-.44); c+=vec3(1.,.72,.45)*exp(-dot(w2,w2)*70.)*.30; gl_FragColor=vec4(c*k,1.); }`});

// lids: the rim of the opening in angles on the ball
const open = (t: number) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t) / 1.02, 2.3)), 0.85);
const rimU = (t: number) => 0.485 * open(t + 0.05) - 0.03 * t - 0.012, rimL = (t: number) => -0.50 * open(t - 0.03) - 0.03 * t - 0.012;
const on = (t: number, f: number, r: number) => new T.Vector3(Math.sin(t) * Math.cos(f) * r, Math.sin(f) * r, Math.cos(t) * Math.cos(f) * r);
const lid = (up: boolean) => {
  const NU = 240, NV = 130, pos: number[] = [], col: number[] = [], idx: number[] = [], s = up ? 1 : -1;
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const t = (i / NU - 0.5) * 3.3, vv = j / NV, v = Math.min(1, vv / 0.72), beyond = Math.max(0, vv - 0.72) / 0.28, rim = up ? rimU(t) : rimL(t); let f = rim, r = 1.005, tone = 1, wet = 0;
    if (v < 0.09) { const k = v / 0.09; r = 1.0 + 0.068 * k; f = rim + s * 0.012 * Math.sin(k * 1.57); wet = 1 - k * 0.7; tone = 1.0; }
    else { const k = (v - 0.09) / 0.91, a = k * (up ? 1.15 : 1.05); f = rim + s * (0.012 + a); const crease = up ? Math.exp(-Math.pow((a - 0.37 + 0.06 * t * t) / 0.045, 2)) : 0.45 * Math.exp(-Math.pow((a - 0.30) / 0.05, 2));
      r = 1.068 + (up ? 0.055 : 0.075) * Math.sin(Math.min(1, a / 0.34) * 1.57) - 0.075 * crease * open(t * 0.8) + 0.30 * T.MathUtils.smoothstep(a, 0.34, 1.0); tone = 1 - 0.42 * crease; if (!up) tone *= 1 - 0.10 * Math.exp(-Math.pow((a - 0.2) / 0.12, 2)); }
    const p = on(t, f, r), side = T.MathUtils.smoothstep(Math.abs(t), 0.85, 1.6); p.z = T.MathUtils.lerp(p.z, 0.55 + 0.10 * Math.cos(t), side * 0.8); p.x *= 1 + 0.35 * side; if (beyond > 0) { p.y += s * beyond * 1.6; p.z += 0.10 * Math.sin(beyond * 2.4) * (up ? 1 : 0.4); } // forehead and cheek
    const flat = T.MathUtils.smoothstep(Math.abs(p.y), 0.75, 1.3); p.z = T.MathUtils.lerp(p.z, 0.86 + (up ? 0.12 : 0.02) - 0.16 * t * t, flat); p.x = T.MathUtils.lerp(p.x, t * 1.3, Math.max(side, flat));
    pos.push(p.x, p.y, p.z); col.push(tone, wet, 0); if (i < NU && j < NV) { const q = j * (NU + 1) + i, w = q + NU + 1; if (up) idx.push(q, q + 1, w, w, q + 1, w + 1); else idx.push(q, w, q + 1, w, w + 1, q + 1); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('tone', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const skinMaterial = () => {
  const m = new T.MeshPhysicalMaterial({color: 0xcc9a82, roughness: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.45, sheen: 0.35, sheenColor: new T.Color(0xff9a78), sheenRoughness: 0.55, side: T.DoubleSide});
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 tone; varying vec3 vO,vTone;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vTone=tone;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vTone; ${GLSL_NOISE}
      float skinH(vec3 p,float fw){ float w=fbmAA(p*vec3(26.,60.,26.),fw*60.)*.9; float c=rzNoise(p*95.); float pores=-smoothstep(.62,.86,c)*clamp(1.5-fw*150.,0.,1.); vec3 q=p*vec3(40.,16.,40.); float lines=-pow(1.-abs(rzNoise(q)*2.-1.),6.)*.8; return w*.5+pores*.7+lines; }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat fwS=length(fwidth(vO)); float bl=fbmAA(vO*7.,fwS*7.); diffuseColor.rgb*=vTone.x*(1.+.22*bl); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.25,.72,.66),clamp(vTone.y+.25*bl,0.,1.)*.8); float sh=skinH(vO,fwS); diffuseColor.rgb*=1.+.10*sh;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor+.12*sh,.14,vTone.y*.85);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition); float hx=dFdx(sh),hy=dFdy(sh); vec3 r1=cross(dpy,normal),r2=cross(normal,dpx); float det=dot(dpx,r1); vec3 gr=sign(det)*(hx*r1+hy*r2)*.02*length(dpx+dpy)/max(length(dpx+dpy),1e-9); normal=normalize(abs(det)*normal-gr); }');
  };
  return m;
};
const lashes = () => {
  const SEG = 9, pos: number[] = [], idx: number[] = [], one = (p: T.Vector3[], r: number) => {
    const b = pos.length / 3; for (let j = 0; j < SEG; j++) { const t = p[Math.min(SEG - 1, j + 1)].clone().sub(p[Math.max(0, j - 1)]).normalize(), a = new T.Vector3(1, 0, 0).cross(t).normalize(), c = t.clone().cross(a), w = r * Math.pow(1 - j / (SEG - 1), 0.7) + 0.0004;
      for (let q = 0; q < 5; q++) { const an = (q / 5) * 6.2832; pos.push(p[j].x + (a.x * Math.cos(an) + c.x * Math.sin(an)) * w, p[j].y + (a.y * Math.cos(an) + c.y * Math.sin(an)) * w, p[j].z + (a.z * Math.cos(an) + c.z * Math.sin(an)) * w); if (j < SEG - 1) { const u = b + j * 5 + q, v = b + j * 5 + ((q + 1) % 5); idx.push(u, v, u + 5, u + 5, v, v + 5); } } } };
  const row = (n: number, up: boolean) => { for (let i = 0; i < n; i++) {
    const sd = up ? 1 : 2, t = -0.93 + 1.86 * ((i + rand(sd, i) * 1.4) / n), clump = Math.round(t * 17) / 17, root = on(t, (up ? rimU(t) : rimL(t)) + (up ? 1 : -1) * 0.012, 1.052 + 0.02 * rand(sd, i, 2)), len = (up ? range(sd, i, 3, 0.26, 0.40) : range(sd, i, 3, 0.10, 0.19)) * (0.65 + 0.5 * open(t)) , fan = t * 0.75 + (clump - t) * 2.2 + (rand(sd, i, 4) - 0.5) * (up ? 0.42 : 0.3), p: T.Vector3[] = [];
    for (let j = 0; j < SEG; j++) { const s = j / (SEG - 1), z = Math.sin(s * 1.25) * len * 1.0, y = (up ? 1 : -1) * (len * (up ? 1.0 * s * s - 0.34 * Math.sin(s * 2.6) : 0.55 * s * s + 0.12 * s)); p.push(new T.Vector3(root.x + Math.sin(fan) * len * s * 0.75, root.y + y, root.z + z)); }
    one(p, up ? 0.0078 : 0.0048); } };
  row(150, true); row(90, false);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};

export const eye = () => {
  const g = new T.Group(), iris = irisMaterial(), cornea = corneaMaterial();
  const disc = new T.Mesh(new T.CircleGeometry(IRIS * 1.03, 96), iris); disc.position.z = 0.852; g.add(disc);
  // the white, open in front where the cornea sits
  const wm = new T.MeshPhysicalMaterial({color: 0xe9dfd8, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.2});
  wm.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; ${GLSL_NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
      { float R=length(vO.xy); vec3 q=vO*3.2; q+=(vec3(rzNoise(vO*6.),rzNoise(vO*6.+7.),rzNoise(vO*6.+13.))-.5)*1.1; float v1=pow(1.-abs(rzNoise(q*vec3(1.,2.4,1.))*2.-1.),22.), v2=pow(1.-abs(rzNoise(q*vec3(2.4,6.,2.4)+5.)*2.-1.),16.); float far=smoothstep(.55,1.,R);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.07,.05),clamp(v1*.75+v2*.40,0.,1.)*(.18+.62*far)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.42,.36),far*.38); diffuseColor.rgb=mix(vec3(.10,.13,.16),diffuseColor.rgb,smoothstep(.485,.575,R+.02*(rzNoise(vO*9.)-.5))); diffuseColor.rgb*=1.-.35*smoothstep(.2,.55,vO.y); }`);
  };
  const white = new T.Mesh(new T.SphereGeometry(1, 128, 96, 0, 6.2832, 0.5236 * 0.99, 2.4), wm); white.geometry.rotateX(Math.PI / 2); white.receiveShadow = true; g.add(white);
  const dome = new T.Mesh(new T.SphereGeometry(CR, 96, 48, 0, 6.2832, 0, Math.asin((IRIS * 1.02) / CR)), cornea); dome.geometry.rotateX(Math.PI / 2); dome.position.z = CZ; dome.renderOrder = 6; g.add(dome);
  const skin = skinMaterial(), U = new T.Mesh(lid(true), skin), L = new T.Mesh(lid(false), skin); for (const m of [U, L]) { m.castShadow = m.receiveShadow = true; g.add(m); }
  const lash = new T.Mesh(lashes(), new T.MeshPhysicalMaterial({color: 0x120a07, roughness: 0.4, clearcoat: 0.3})); lash.castShadow = true; g.add(lash);
  // the tear line along the lower lid
  const tl = new T.CatmullRomCurve3(Array.from({length: 40}, (_, i) => { const t = -0.92 + (1.84 * i) / 39; return on(t, rimL(t) + 0.008, 1.008); })), tear = new T.Mesh(new T.TubeGeometry(tl, 120, 0.011, 8), new T.MeshPhysicalMaterial({color: 0xffe9e0, roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.55})); g.add(tear);
  return {group: g, iris, cornea, skin, lids: [U, L, lash, tear], set: (o: {pupil?: number; glow?: number}) => { if (o.pupil !== undefined) iris.uniforms.pupil.value = o.pupil; if (o.glow !== undefined) iris.uniforms.glow.value = o.glow; }};
};
