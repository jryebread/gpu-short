// The film's shared light and place: a studio environment for reflections, a key/rim/fill rig,
// and light beams.
import * as T from 'three';
import {GLSL_NOISE} from './realism/noise.ts';

// What each colour means, for the whole film. Linear values above 1 glow.
export const C = {
  ground: 0x0a0d14, // the dark the film lives in
  data: 0x2fd4ff, // cyan: numbers, wherever they travel
  order: 0xffc22e, // yellow: an order from the boss
  hot: 0xff5a1c, // orange: heat
  lamp: 0xffd9a0, // warm white: ordinary light
}; // every other colour belongs to the picture that is being drawn
export const hdr = (c: number, k: number) => new T.Color(c).multiplyScalar(k);

export const studioEnv = (gl: T.WebGLRenderer) => {
  const s = new T.Scene(); s.background = new T.Color(0x05070b);
  const box = (w: number, h: number, x: number, y: number, z: number, c: number, k: number) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  box(7, 3, 0, 9, 1, 0xffffff, 9); // overhead softbox
  box(1.2, 9, -8, 3, 3, 0xa9c4ff, 7); box(1.0, 9, 8, 2.5, 1, 0xffe2c4, 6); // tall strips, cool left, warm right
  box(9, 0.7, 0, 2.5, -9, 0x9db8ff, 6); box(5, 0.5, 2, 5.5, 8, 0xffffff, 3); box(30, 30, 0, -9, 0, 0x10141c, 1);
  const p = new T.PMREMGenerator(gl), t = p.fromScene(s, 0.02).texture; p.dispose(); return t;
};

// Key with shadows, cool rim, weak fill. `size` = half-extent of the area that needs shadows.
export const lightRig = (scene: T.Scene, o: {size?: number; key?: number; rim?: number; target?: T.Vector3} = {}) => {
  const s = o.size ?? 8, tgt = o.target ?? new T.Vector3();
  const key = new T.DirectionalLight(0xfff1e0, o.key ?? 2.6), rim = new T.DirectionalLight(0x7fa6ff, o.rim ?? 2.2), fill = new T.HemisphereLight(0x8fa8d8, 0x0b0d12, 0.35);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0004;
  const fit = (size: number, at: T.Vector3) => {
    const c = key.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = size * 0.1; c.far = size * 8; c.updateProjectionMatrix();
    key.shadow.normalBias = size * 0.004;
    key.position.copy(at).add(new T.Vector3(0.55, 1, 0.5).normalize().multiplyScalar(size * 4)); key.target.position.copy(at); key.target.updateMatrixWorld();
    rim.position.copy(at).add(new T.Vector3(-0.7, 0.5, -1)); rim.target.position.copy(at); rim.target.updateMatrixWorld();
  };
  fit(s, tgt); scene.add(key, key.target, rim, rim.target, fill);
  return {key, rim, fill, fit};
};

const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t;
};
export {canvasTex};

export const darkFog = (s: T.Scene, near = 12, far = 34, c = 0x070a10) => { s.background = new T.Color(c); s.fog = new T.Fog(c, near, far); };

// A shaft of light from a to b (world units), radius r0 -> r1. set({color, power, cut}): `cut` 0..1 is
// how far along the shaft the light gets (it fades out there). Additive, soft edged, dusty.
export const beam = (o: {color?: number; soft?: number} = {}) => {
  const geo = new T.CylinderGeometry(1, 1, 1, 40, 24, true); geo.translate(0, -0.5, 0);
  const uni = {col: u3(o.color ?? C.data), power: {value: 1}, cut: {value: 1}, r0: {value: 0.1}, r1: {value: 0.1}, time: {value: 0}, soft: {value: o.soft ?? 1.6}, len: {value: 1}};
  const m = new T.ShaderMaterial({uniforms: uni, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false,
    vertexShader: `uniform float r0,r1; varying float vL; varying vec3 vN,vV,vP; void main(){ vL=-position.y; float r=mix(r0,r1,vL); vec3 p=vec3(position.x*r,position.y,position.z*r); vec4 w=modelViewMatrix*vec4(p,1.); vP=vec3(position.x,vL*4.,position.z); vN=normalize(normalMatrix*vec3(position.x,0.,position.z)); vV=normalize(-w.xyz); gl_Position=projectionMatrix*w; }`,
    fragmentShader: `uniform vec3 col; uniform float power,cut,time,soft; varying float vL; varying vec3 vN,vV,vP; ${GLSL_NOISE}
      void main(){ float e=pow(abs(dot(normalize(vN),normalize(vV))),soft); float n=.75+.5*rzNoise(vP*vec3(3.,1.5,3.)+vec3(0.,time*.03,0.)); float c=1.-smoothstep(cut-.25*step(cut,.999),cut+.001,vL); if(cut>=.999)c=1.; gl_FragColor=vec4(col*power*e*n*c,1.); }`});
  const mesh = new T.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 20;
  const up = new T.Vector3(0, -1, 0), d = new T.Vector3();
  return {mesh, uniforms: uni, place: (a: T.Vector3, b: T.Vector3, r0: number, r1 = r0) => {
    d.subVectors(b, a); mesh.position.copy(a); mesh.scale.set(1, d.length(), 1); mesh.quaternion.setFromUnitVectors(up, d.normalize()); uni.r0.value = r0; uni.r1.value = r1;
  }};
};
const u3 = (c: number) => ({value: new T.Color(c)});

// A soft round glow sprite (additive), for the core of something that really emits light.
let glowTex: T.Texture | null = null;
export const glow = (color: number, k = 1) => {
  glowTex ??= canvasTex(256, 256, (x) => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.15, 'rgba(255,255,255,.45)'); g.addColorStop(0.45, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
  return new T.Sprite(new T.SpriteMaterial({map: glowTex, color: hdr(color, k), blending: T.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false}));
};
