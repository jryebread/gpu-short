// The screen, as big as it really is next to one core: 3,840 x 2,160 sockets, each as large as the pane of light a core
// makes. count = how many of them stand in line, one for every redraw in a second.
import * as T from 'three';
import type {picture} from './picture.ts';

export const WP = 0.72, WALL_W = 3840 * WP, WALL_H = 2160 * WP, WALL_Z = -9;
export const wall = (pic: ReturnType<typeof picture>) => {
  const g = new T.Group(), N = 120, u = {map: {value: pic.tex}, power: {value: 1}, time: {value: 0}, count: {value: 1}, lit: {value: 3}};
  const m = new T.ShaderMaterial({uniforms: u, side: T.DoubleSide, toneMapped: false, transparent: true, depthWrite: true,
    vertexShader: 'attribute float idx; varying vec2 vUv; varying float vI; void main(){ vUv=uv; vI=idx; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D map; uniform float power,count,lit; varying vec2 vUv; varying float vI;
      void main(){ if(vI>=count) discard; vec2 px=vUv*vec2(3840.,2160.),f=fract(px); float w=max(length(dFdx(px)),length(dFdy(px))); vec2 q=abs(f-.5); float sock=smoothstep(.44+w*.6,.44-w*.6,max(q.x,q.y)); float k=smoothstep(.9,.25,w);
        vec2 b=abs(fract(px/120.)-.5); float w2=w/120., big=smoothstep(.5-.012-w2,.5-w2*.2,max(b.x,b.y))*(1.-k); // sockets melt into tiles of 120 when far
        vec3 ghost=texture2D(map,vUv).rgb; float l=dot(ghost,vec3(.3,.55,.15)); vec3 c=mix(vec3(.020,.028,.046),vec3(.055,.075,.115),sock*k+(1.-k)*.55)+vec3(.05,.09,.15)*min(l,1.2)*.30; c+=vec3(.05,.12,.18)*big*.9;
        vec2 e=min(vUv,1.-vUv)*vec2(3840.,2160.); float ed=smoothstep(max(w*2.4,2.),0.,min(e.x,e.y)); c+=vec3(.18,.95,1.35)*ed*(vI<.5?1.:.55); float back=exp(-vI*.012); gl_FragColor=vec4(c*back*power,1.); }`});
  const geo = new T.PlaneGeometry(WALL_W, WALL_H); geo.setAttribute('idx', new T.InstancedBufferAttribute(Float32Array.from({length: N}, (_, i) => i), 1));
  const im = new T.InstancedMesh(geo, m, N), o = new T.Object3D(); for (let i = 0; i < N; i++) { o.position.set(0, WALL_H / 2, WALL_Z - i * 62); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.frustumCulled = false; g.add(im);
  return {group: g, height: WALL_H, z: WALL_Z, set: (s: {count: number; lit: number; time: number; power: number; px: number}) => { u.count.value = s.count; u.power.value = s.power; u.lit.value = s.lit; }};
};
