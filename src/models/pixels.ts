// The screen itself, down to its lamps. Units: 1 = one pixel. screen(): the whole 3,840 x 2,160 panel as one surface
// whose pixel structure appears as the camera gets close; it can be bent onto the eye's cornea as a reflection.
// lamps(): real little lamps (red, green, blue) for the pixels around the hero one, which sits at the origin.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type {picture} from './picture.ts';

export const SW = 3840, SH = 2160, HERO_UV = new T.Vector2(0.3540, 0.4815); // the hero pixel: the light on the figure's staff
export const SCREEN_AT = new T.Vector3((0.5 - HERO_UV.x) * SW, (0.5 - HERO_UV.y) * SH, 0); // the panel's centre
type Pic = ReturnType<typeof picture>;

export const screen = (pic: Pic) => {
  const u = {map: {value: pic.tex}, power: {value: 1}, mixIn: {value: 1}, bend: {value: 0}, R: {value: 4026}, dots: {value: 1}, hole: {value: 0}, dim: {value: 1}};
  const m = new T.ShaderMaterial({uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
    vertexShader: `uniform float bend,R; varying vec2 vUv; varying vec2 vP; void main(){ vUv=uv; vP=position.xy; vec3 p=position; float r=length(p.xy); float a=r/R; vec3 q=vec3(p.xy/max(r,1e-3)*sin(a)*R,(cos(a)-1.)*R); p=mix(p,q,bend); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform sampler2D map; uniform float power,mixIn,dots,hole,dim,bend; varying vec2 vUv,vP;
      float bar(vec2 f,float x,float w){ vec2 q=abs(f-vec2(x,.5))-vec2(.105,.40)+.05; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.05; return clamp(.5-d/max(w,.002),0.,1.); }
      void main(){ vec2 e=min(vUv,1.-vUv)*vec2(${SW}.,${SH}.); float edge=smoothstep(0.,mix(6.,46.,bend),min(e.x,e.y)); vec2 px=vP+.5; vec2 id=floor(px),f=px-id; float w=max(length(dFdx(px)),length(dFdy(px)));
        vec2 uq=(vUv*vec2(${SW}.,${SH}.)-f+.5)/vec2(${SW}.,${SH}.); vec3 a=min(texture2D(map,vUv).rgb,vec3(3.6)), c=textureLod(map,uq,0.).rgb; float k=smoothstep(.55,.12,w)*dots; c=min(c,vec3(3.2));
        vec3 s=vec3(bar(f,.19,w),bar(f,.5,w),bar(f,.81,w))*c*3.1; vec3 o=mix(a,s,k); if(hole>0.) o*=smoothstep(hole*.8,hole,length(vP)); gl_FragColor=vec4(o*power*mixIn*edge*dim,1.); }`});
  const g = new T.PlaneGeometry(SW, SH, 64, 36); g.translate(SCREEN_AT.x, SCREEN_AT.y, 0);
  const mesh = new T.Mesh(g, m); mesh.renderOrder = 5; mesh.frustumCulled = false; return {mesh, u};
};

export const NX = 47, NY = 71;
export const lamps = (pic: Pic) => {
  const g = new T.Group(), n = NX * NY, o = new T.Object3D(), c = new T.Color();
  const cell = new T.InstancedMesh(new RoundedBoxGeometry(0.985, 0.985, 0.34, 2, 0.03), new T.MeshPhysicalMaterial({color: 0x07080c, roughness: 0.62, metalness: 0.3}), n);
  const geo = new RoundedBoxGeometry(0.21, 0.8, 0.16, 4, 0.075), glassM = new T.MeshStandardMaterial({color: 0x10131a, roughness: 0.25, metalness: 0.1, emissive: 0xffffff, emissiveIntensity: 1});
  glassM.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( vec3(.02), opacity );').replace('#include <emissivemap_fragment>', 'float core=1.-.55*smoothstep(.0,.42,abs(vO.y))-.35*smoothstep(.03,.105,abs(vO.x)); totalEmissiveRadiance=vColor.rgb*core*(.35+.65*smoothstep(-.02,.075,vO.z));'); };
  const lamp = new T.InstancedMesh(geo, glassM, n * 3); lamp.setColorAt(0, c); lamp.frustumCulled = cell.frustumCulled = false; cell.receiveShadow = true;
  const base: number[] = [], pos: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const x = (i % NX) - (NX - 1) / 2, y = Math.floor(i / NX) - (NY - 1) / 2; pos.push([x, y]); o.position.set(x, y, -0.2); o.updateMatrix(); cell.setMatrixAt(i, o.matrix);
    pic.at(HERO_UV.x + x / SW, HERO_UV.y + y / SH, c); base.push(Math.min(c.r, 3.2), Math.min(c.g, 3.2), Math.min(c.b, 3.2));
    for (let k = 0; k < 3; k++) { o.position.set(x + (k - 1) * 0.31, y, 0.0); o.updateMatrix(); lamp.setMatrixAt(i * 3 + k, o.matrix); }
  }
  g.add(cell, lamp);
  // set(level(x, y)): brightness of each pixel; mono(x, y) replaces its colour (linear rgb) if it returns one
  return {group: g, set: (level: (x: number, y: number) => number, paint?: (x: number, y: number) => [number, number, number] | null) => {
    pos.forEach(([x, y], i) => { const l = level(x, y) * 3.1, p = paint?.(x, y); for (let k = 0; k < 3; k++) { const v = (p ? p[k] : base[i * 3 + k]) * l; lamp.setColorAt(i * 3 + k, c.setRGB(k === 0 ? v : v * 0.02, k === 1 ? v : v * 0.05, k === 2 ? v : v * 0.02)); } }); lamp.instanceColor!.needsUpdate = true;
  }};
};
