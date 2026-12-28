// The graphics card's board: dark circuit board, the GPU package with its die, 16 memory chips around it, power parts,
// the gold edge. Also what the story sets beside it: far-away memory sticks and a stove burner. Units: the card is
// 10.4 wide (x) and 15.45 long (z), lying flat, its cooler side up; the die's centre is above the origin.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {C, canvasTex, hdr} from '../kit/studio.ts';
import {rand} from '../kit/motion/time.ts';
import type {picture} from './picture.ts';

export const CW = 10.4, CL = 15.45, DIE_W = 2.75, DIE_L = 3.2, DIE_Y = 0.62; // top face of the die
type B = [x: number, y: number, z: number, w: number, h: number, d: number];
export const boxes = (list: B[], m: T.Material, r = 0.12, seg = 2) => { const im = new T.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, seg, r), m, list.length), o = new T.Object3D(); list.forEach((b, i) => { o.position.set(b[0], b[1], b[2]); o.scale.set(b[3], b[4], b[5]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; return im; };
const metal = (color: number, roughness = 0.25) => new T.MeshPhysicalMaterial({color, metalness: 1, roughness});

// where the 16 chips sit: five down each side, three across each end
export const MEM: [number, number][] = []; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) MEM.push([s * 3.92, (i - 2) * 1.68]); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) MEM.push([(i - 1) * 1.72, s * 4.05]);

const boardTex = (w: number, h: number, seed: number, base: string, line: string) => canvasTex(1024, Math.round((1024 * h) / w), (x) => {
  const W = 1024, H = Math.round((1024 * h) / w); x.fillStyle = base; x.fillRect(0, 0, W, H); x.strokeStyle = line; x.lineCap = 'round';
  for (let b = 0; b < 46; b++) { let X = rand(seed, b) * W, Y = rand(seed, b, 1) * H; const n = 3 + Math.floor(rand(seed, b, 2) * 9), hor = rand(seed, b, 3) > 0.5, l1 = 60 + 260 * rand(seed, b, 4), l2 = 60 + 260 * rand(seed, b, 5), dg = 30 + 90 * rand(seed, b, 6), sg = rand(seed, b, 7) > 0.5 ? 1 : -1; x.lineWidth = 2.6;
    for (let i = 0; i < n; i++) { const o = i * 8; x.beginPath(); if (hor) { x.moveTo(X, Y + o); x.lineTo(X + l1 - o * 0.4 * sg, Y + o); x.lineTo(X + l1 + dg - o * 0.4 * sg, Y + o + dg * sg); x.lineTo(X + l1 + dg + l2, Y + o + dg * sg); } else { x.moveTo(X + o, Y); x.lineTo(X + o, Y + l1 - o * 0.4 * sg); x.lineTo(X + o + dg * sg, Y + l1 + dg - o * 0.4 * sg); x.lineTo(X + o + dg * sg, Y + l1 + dg + l2); } x.stroke(); } }
  x.fillStyle = '#b98d4a'; for (let i = 0; i < 900; i++) { x.beginPath(); x.arc(rand(seed + 1, i) * W, rand(seed + 1, i, 1) * H, 2.2, 0, 7); x.fill(); }
});

export const board = (pic: ReturnType<typeof picture>) => {
  const g = new T.Group(), pcb = new T.Mesh(new RoundedBoxGeometry(CW, 0.18, CL, 3, 0.07), new T.MeshPhysicalMaterial({color: 0x9aa6b4, roughness: 0.42, metalness: 0.15, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.6})); pcb.position.y = 0; pcb.receiveShadow = pcb.castShadow = true; g.add(pcb);
  const top = new T.Mesh(new T.PlaneGeometry(CW - 0.1, CL - 0.1), new T.MeshPhysicalMaterial({map: boardTex(CW, CL, 3, '#0f1a1e', '#24424a'), roughness: 0.6, metalness: 0.15, envMapIntensity: 0.45})); (pcb.material as T.MeshPhysicalMaterial).color.setHex(0x0d1518); top.rotation.x = -Math.PI / 2; top.position.y = 0.093; top.receiveShadow = true; g.add(top);
  const gold = metal(0xf2bd58, 0.2), tin = metal(0xc3cad4, 0.28), black = new T.MeshPhysicalMaterial({color: 0x15181d, roughness: 0.45, clearcoat: 0.3}), choke = new T.MeshPhysicalMaterial({color: 0x3a3f49, roughness: 0.55, metalness: 0.3}), brown = new T.MeshPhysicalMaterial({color: 0x9a7552, roughness: 0.5});
  const edge: B[] = []; for (let i = 0; i < 44; i++) if (i !== 6) edge.push([-CW / 2 - 0.28, 0, -5.2 + i * 0.14, 0.62, 0.12, 0.085]); g.add(boxes([[-CW / 2 - 0.22, 0, -2.2, 0.6, 0.1, 6.4]], pcb.material as T.Material, 0.05), boxes(edge, gold));
  const ch: B[] = [], cp: B[] = [], ce: B[] = [], fet: B[] = []; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { ch.push([-4.1 + i * 1.02, 0.42, s * 6.3, 0.86, 0.62, 0.86]); fet.push([-4.1 + i * 1.02, 0.19, s * 7.15, 0.6, 0.16, 0.5]); }
  for (let i = 0; i < 150; i++) { const x = (rand(8, i) - 0.5) * 9.6, z = (rand(9, i) - 0.5) * 11.2; if (Math.abs(x) < 4.75 && Math.abs(z) < 4.85) continue; const v = rand(10, i) > 0.5; cp.push([x, 0.15, z, v ? 0.10 : 0.2, 0.11, v ? 0.2 : 0.10]); for (const q of [-1, 1]) ce.push([x + (v ? 0 : q * 0.1), 0.15, z + (v ? q * 0.1 : 0), v ? 0.11 : 0.05, 0.12, v ? 0.05 : 0.11]); }
  g.add(boxes(ch, choke, 0.1, 3), boxes(fet, black), boxes(cp, brown), boxes(ce, tin));
  const cans = new T.InstancedMesh(new T.CylinderGeometry(0.3, 0.3, 0.75, 28), tin, 10), o = new T.Object3D(); for (let i = 0; i < 10; i++) { o.position.set(-4.4 + (i % 5) * 2.2, 0.46, (i < 5 ? -1 : 1) * 5.35); o.updateMatrix(); cans.setMatrixAt(i, o.matrix); } cans.castShadow = true; g.add(cans);

  // the package: green-black laminate, a ring of tiny capacitors, the bare die
  const pk = new T.Group(); g.add(pk); const sub = new T.Mesh(new RoundedBoxGeometry(5.7, 0.2, 5.7, 3, 0.05), new T.MeshPhysicalMaterial({color: 0x143a34, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 0.7})); sub.position.y = 0.2; sub.castShadow = sub.receiveShadow = true; pk.add(sub);
  const sm: B[] = [], se: B[] = []; for (let s = 0; s < 4; s++) for (let i = 0; i < 26; i++) for (let r = 0; r < 2; r++) { const t = (i - 12.5) * 0.19, q = 2.15 + r * 0.26, v = s < 2; if (Math.abs(t) > q) continue; const x = v ? t : (s === 2 ? q : -q), z = v ? (s ? q + 0.1 : -q - 0.1) : t; sm.push([x, 0.335, z, 0.07, 0.07, 0.12]); se.push([x, 0.335, z - 0.05, 0.075, 0.075, 0.03], [x, 0.335, z + 0.05, 0.075, 0.075, 0.03]); } pk.add(boxes(sm, brown), boxes(se, tin));
  const frame = boxes([[0, 0.34, 2.62, 5.4, 0.1, 0.12], [0, 0.34, -2.62, 5.4, 0.1, 0.12], [2.62, 0.34, 0, 0.12, 0.1, 5.4], [-2.62, 0.34, 0, 0.12, 0.1, 5.4]], metal(0xaab2be, 0.32)); pk.add(frame);
  const u = {on: {value: 0}, heat: {value: 0}, map2: {value: pic.tex}};
  const dm = new T.MeshPhysicalMaterial({color: 0x20293c, roughness: 0.42, metalness: 0.6, emissive: 0xffffff});
  dm.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; uniform sampler2D map2; uniform float on,heat;').replace('#include <emissivemap_fragment>', `vec2 q=vec2(vO.x/${DIE_W.toFixed(2)}+.5,.5-vO.z/${DIE_L.toFixed(2)}); vec2 bl=abs(fract(q*8.)-.5); float street=smoothstep(.5,.47,max(bl.x,bl.y)); vec2 cq=q*vec2(136.,160.); float w=max(fwidth(cq.x),fwidth(cq.y)); vec2 cc=abs(fract(cq)-.5); float core=mix(.72,smoothstep(.46,.36,max(cc.x,cc.y)),smoothstep(1.1,.35,w));
      vec2 id=(floor(cq)+.5)/vec2(136.,160.); vec3 p=texture2D(map2,vec2(.455+(id.x-.5)*.479,id.y)).rgb; float topf=step(.0,vO.y-.05); vec3 hotc=mix(vec3(1.6,.16,.02),vec3(4.,1.9,.65),clamp(heat*1.2-.35-length(q-.5)*.55,0.,1.)); totalEmissiveRadiance=topf*street*(min(p,vec3(2.4))*core*on*(1.-.75*min(heat,1.))+hotc*heat*(.55+.45*core)+vec3(.012,.02,.035)*core);`); };
  const die = new T.Mesh(new RoundedBoxGeometry(DIE_W, 0.3, DIE_L, 2, 0.02), dm); die.position.y = DIE_Y - 0.15; die.castShadow = true; pk.add(die);
  const glowL = new T.PointLight(0xffffff, 0, 9, 1.4); glowL.position.y = DIE_Y + 1.8; g.add(glowL);
  return {group: g, die, pk, glowL, set: (o: {on: number; heat: number; lid?: number}) => { u.on.value = o.on; u.heat.value = o.heat; glowL.color.setRGB(1, lerp3(0.72, 0.36, o.heat), lerp3(0.6, 0.1, o.heat)); glowL.intensity = (o.on * 7 * (1 - Math.min(1, o.heat)) + o.heat * 15) * (1 - (o.lid ?? 0)); }};
};
const lerp3 = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, t);

// one memory chip: black epoxy with a printed name
export const memChips = (n: number) => {
  const tex = canvasTex(512, 512, (x) => { x.fillStyle = '#16191f'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#aab3c0'; x.font = '700 74px "Inter Variable", Inter, sans-serif'; x.textAlign = 'center'; x.fillText('GDDR7', 256, 236); x.font = '500 46px "Inter Variable", Inter, sans-serif'; x.fillText('2 GB', 256, 306); x.beginPath(); x.arc(62, 62, 17, 0, 7); x.fill(); });
  const geo = new RoundedBoxGeometry(1.36, 0.24, 1.36, 3, 0.04), uv = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getY(i) > 0.08 ? p.getX(i) / 1.36 + 0.5 : 0.02, p.getY(i) > 0.08 ? 0.5 - p.getZ(i) / 1.36 : 0.02);
  const m = new T.InstancedMesh(geo, new T.MeshPhysicalMaterial({map: tex, roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.35, emissive: hdr(C.data, 1), emissiveIntensity: 0}), n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
};

// far away: a bank of memory sticks standing in their sockets
export const sticks = () => {
  const g = new T.Group(), pcb = new T.MeshPhysicalMaterial({color: 0x10261f, roughness: 0.45, clearcoat: 0.4}), chip = new T.MeshPhysicalMaterial({color: 0x14171c, roughness: 0.4, clearcoat: 0.4}), sock = new T.MeshPhysicalMaterial({color: 0x1b2230, roughness: 0.5}), lamp = new T.MeshStandardMaterial({color: 0, emissive: hdr(C.data, 1), emissiveIntensity: 2.2});
  const P: B[] = [], K: B[] = [], S: B[] = [], Lm: B[] = []; for (let i = 0; i < 4; i++) { const z = i * -1.25; P.push([0, 1.9, z, 12, 2.7, 0.12]); S.push([0, 0.35, z, 12.8, 0.6, 0.42]); Lm.push([0, 3.3, z, 12, 0.10, 0.16]); for (let k = 0; k < 8; k++) K.push([-5.1 + k * 1.46, 1.95, z + 0.12, 1.1, 1.5, 0.12]); }
  g.add(boxes(P, pcb, 0.04), boxes(K, chip, 0.06), boxes(S, sock, 0.06), boxes(Lm, lamp, 0.1)); const l = new T.PointLight(C.data, 40, 16, 1.4); l.position.set(0, 4, 2); g.add(l); return g;
};
// the long board between them
export const motherboard = () => { const t = boardTex(1, 1, 21, '#0b1119', '#1d3350'); t.repeat.set(4, 4); const m = new T.Mesh(new T.PlaneGeometry(120, 120), new T.MeshPhysicalMaterial({map: t, roughness: 0.62, metalness: 0.2, envMapIntensity: 0.35})); m.rotation.x = -Math.PI / 2; m.position.y = -0.1; m.receiveShadow = true; return m; };

// an electric stove burner: a spiral element in a steel drip bowl
export const burner = () => {
  const g = new T.Group(), pts: T.Vector3[] = []; for (let i = 0; i <= 420; i++) { const a = (i / 420) * 6.2832 * 4.6, r = 0.55 + 0.445 * (a / 6.2832); pts.push(new T.Vector3(Math.cos(a) * r, 0.34, Math.sin(a) * r)); }
  const coil = new T.MeshStandardMaterial({color: 0x1a0d08, roughness: 0.6, emissive: new T.Color(0.75, 0.05, 0.006), emissiveIntensity: 1.0}), tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 900, 0.155, 12), coil); tube.castShadow = true; g.add(tube);
  const bowl = new T.Mesh(new T.LatheGeometry(([[0.2, 0.02], [2.4, 0.06], [2.85, 0.24], [3.05, 0.42], [3.25, 0.44], [3.3, 0.36], [3.1, 0.2], [2.9, -0.06]] as [number, number][]).map(([x, y]) => new T.Vector2(x, y)), 90), new T.MeshPhysicalMaterial({color: 0x9da5b0, metalness: 1, roughness: 0.3, side: T.DoubleSide})); bowl.receiveShadow = true; g.add(bowl);
  g.add(boxes([[0, 0.2, 0, 5.4, 0.07, 0.16], [0, 0.2, 0, 0.16, 0.07, 5.4]], metal(0x7e8792, 0.4))); const l = new T.PointLight(0xff3a14, 12, 8, 1.6); l.position.y = 1.2; g.add(l); return {group: g, coil, light: l};
};
