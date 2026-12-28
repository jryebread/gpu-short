// One core: a tiny calculator. Numbers ride in on two chutes at the back, a press comes down on them, and a coloured
// tile of light leaves at the front. Units: a core stands on a 2 x 2 tile of silicon. The same parts, instanced, make
// the field of 21,760. NumberTex / plaque() are the numbers, wherever they travel.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {C, canvasTex, hdr} from '../kit/studio.ts';
import {rand} from '../kit/motion/time.ts';

const FONT = '"Inter Variable", Inter, sans-serif';
export const PITCH = 2.3;
// 64 numbers on one sheet
export const numberTex = () => canvasTex(1024, 1024, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); x.fillStyle = '#fff'; x.font = `700 54px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 0; i < 64; i++) x.fillText((rand(77, i) * (rand(78, i) > 0.6 ? 9 : 1)).toFixed(2), (i % 8) * 128 + 64, Math.floor(i / 8) * 128 + 66); });
// glowing number plaques, instanced. at(i, matrix, number 0..63, brightness, colour)
export const plaques = (max: number, tex: T.Texture, size = 0.46) => {
  const g = new RoundedBoxGeometry(size, 0.075, size * 0.62, 3, 0.03), cell = new T.InstancedBufferAttribute(new Float32Array(max * 2), 2), tint = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3); g.setAttribute('cell', cell); g.setAttribute('tint', tint);
  const m = new T.MeshPhysicalMaterial({color: 0x0b1a26, roughness: 0.22, metalness: 0.2, clearcoat: 1, emissive: 0xffffff});
  m.customProgramCacheKey = () => `plaque${size}`; // the size is written into the shader, so each size is its own program
  m.onBeforeCompile = (s) => { s.uniforms.num = {value: tex};
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cell; attribute vec3 tint; varying vec2 vC; varying vec3 vT,vO; varying float vUp;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvO=position; vT=tint; vUp=normal.y; vC=(cell+vec2(.5+position.x/${(size * 1.0).toFixed(3)}*.98,.5+position.z/${size.toFixed(3)}*.98))/8.;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D num; varying vec2 vC; varying vec3 vT,vO; varying float vUp;').replace('#include <emissivemap_fragment>', `float nn=texture2D(num,vec2(vC.x,1.-vC.y)).r*step(.6,vUp); float ed=smoothstep(.80,.97,max(abs(vO.x)/${(size / 2).toFixed(3)},abs(vO.z)/${(size * 0.31).toFixed(3)})); totalEmissiveRadiance=vT*(nn*1.5+ed*.55+.10);`); };
  const mesh = new T.InstancedMesh(g, m, max); mesh.frustumCulled = false; mesh.castShadow = true; mesh.count = 0; const o = new T.Object3D(), c = new T.Color(); let n = 0;
  return {mesh, begin: () => { n = 0; }, add: (p: T.Vector3, k: number, power = 1, color = C.data, s = 1, rx = 0, ry = 0) => { if (n >= max) return; o.position.copy(p); o.scale.setScalar(s); o.rotation.set(rx, ry, 0); o.updateMatrix(); mesh.setMatrixAt(n, o.matrix); cell.setXY(n, k % 8, Math.floor((k % 64) / 8)); c.copy(hdr(color, power)); tint.setXYZ(n, c.r, c.g, c.b); n++; },
    end: () => { mesh.count = n; mesh.instanceMatrix.needsUpdate = cell.needsUpdate = tint.needsUpdate = true; }};
};
// result tiles: small panes of coloured light
export const panes = (max: number, size = 0.62) => {
  const m = new T.MeshPhysicalMaterial({color: 0x101010, roughness: 0.12, clearcoat: 1, emissive: 0xffffff}); m.customProgramCacheKey = () => `pane${size}`; m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( vec3(.02), opacity );').replace('#include <emissivemap_fragment>', `float q=max(abs(vO.x),abs(vO.z))/${(size / 2).toFixed(3)}; totalEmissiveRadiance=vColor.rgb*(.62+.5*smoothstep(.75,1.,q));`); };
  const mesh = new T.InstancedMesh(new RoundedBoxGeometry(size, 0.10, size, 3, 0.04), m, max), o = new T.Object3D(), c = new T.Color(); mesh.setColorAt(0, c); mesh.frustumCulled = false; mesh.castShadow = true; mesh.count = 0; let n = 0;
  return {mesh, begin: () => { n = 0; }, add: (p: T.Vector3, col: T.Color, power = 1, s = 1, rot?: T.Euler) => { if (n >= max) return; o.position.copy(p); o.scale.setScalar(s); if (rot) o.rotation.copy(rot); else o.rotation.set(0, 0, 0); o.updateMatrix(); mesh.setMatrixAt(n, o.matrix); mesh.setColorAt(n, c.copy(col).multiplyScalar(power)); n++; }, end: () => { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true; }};
};

const rb = (w: number, h: number, d: number, x = 0, y = 0, z = 0, r = 0.03) => { const g = new RoundedBoxGeometry(w, h, d, 2, r); g.translate(x, y, z); return g; };
const cyl = (r: number, h: number, x: number, y: number, z: number, n = 24) => { const g = new T.CylinderGeometry(r, r, h, n).toNonIndexed(); g.translate(x, y, z); return g; };
const merge = (l: T.BufferGeometry[]) => mergeGeometries(l.map((g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; }))!;
// geometry by material: body (dark ceramic), steel, copper wiring; head = the press
export const coreParts = (light = false) => {
  const rb = (w: number, h: number, d: number, x = 0, y = 0, z = 0, r = 0.03) => { const g = light && Math.min(w, h, d) < 0.15 ? new T.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, light ? 1 : 2, r); g.translate(x, y, z); return g; }; // light: for hundreds of copies
  const cyl = (r: number, h: number, x: number, y: number, z: number, n = 24) => { const g = new T.CylinderGeometry(r, r, h, light ? 8 : n).toNonIndexed(); g.translate(x, y, z); return g; };
  const body: T.BufferGeometry[] = [rb(2.0, 0.16, 2.0, 0, 0.08, 0, 0.04), rb(1.42, 0.5, 0.62, 0, 0.41, -0.22, 0.05), rb(0.16, 1.28, 0.34, -0.72, 0.8, -0.22, 0.04), rb(0.16, 1.28, 0.34, 0.72, 0.8, -0.22, 0.04), rb(1.64, 0.2, 0.42, 0, 1.5, -0.22, 0.05)];
  const steel: T.BufferGeometry[] = [], copper: T.BufferGeometry[] = [];
  for (const s of [-1, 1]) { steel.push(rb(0.05, 0.12, 0.72, s * 0.35 - 0.27, 0.62, -0.72, 0.02), rb(0.05, 0.12, 0.72, s * 0.35 + 0.27, 0.62, -0.72, 0.02), cyl(0.055, 1.0, s * 0.45, 1.12, -0.22), cyl(0.09, 0.1, s * 0.45, 1.63, -0.22)); body.push(rb(0.54, 0.07, 0.72, s * 0.35, 0.56, -0.72, 0.02)); }
  steel.push(rb(1.44, 0.06, 0.64, 0, 0.665, -0.22, 0.02), rb(0.05, 0.10, 0.52, -0.4, 0.28, 0.42, 0.02), rb(0.05, 0.10, 0.52, 0.4, 0.28, 0.42, 0.02)); body.push(rb(0.82, 0.10, 0.56, 0, 0.2, 0.42, 0.02));
  for (let i = 0; i < 9; i++) copper.push(rb(0.045, 0.03, 0.55, -0.88 + i * 0.22, 0.17, 0.76 - (i % 2) * 0.06, 0.01), rb(0.045, 0.03, 0.4, -0.88 + i * 0.22, 0.17, -0.82, 0.01)); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) copper.push(rb(0.2, 0.03, 0.045, s * 0.86, 0.17, -0.4 + i * 0.24, 0.01), rb(0.035, 0.44, 0.035, s * 0.66, 0.42, 0.10 + (i - 1.5) * 0.0 + 0.02 * i, 0.01));
  for (const s of [-1, 1]) for (const z of [-0.86, 0.86]) steel.push(cyl(0.055, 0.06, s * 0.88, 0.18, z, 14));
  const head = [rb(1.18, 0.16, 0.52, 0, 0, 0, 0.04), rb(0.9, 0.08, 0.4, 0, -0.11, 0, 0.02), cyl(0.15, 0.36, 0, 0.24, 0), cyl(0.2, 0.06, 0, 0.12, 0)];
  return {body: merge(body), steel: merge(steel), copper: merge(copper), head: merge(head)};
};
export const coreMats = () => ({
  body: new T.MeshPhysicalMaterial({color: 0x2b3548, roughness: 0.34, metalness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25, emissive: hdr(C.hot, 1), emissiveIntensity: 0}),
  steel: new T.MeshPhysicalMaterial({color: 0xb4bfce, roughness: 0.22, metalness: 1, emissive: hdr(C.hot, 1), emissiveIntensity: 0}), copper: new T.MeshPhysicalMaterial({color: 0xe39a5c, roughness: 0.26, metalness: 1, emissive: hdr(C.hot, 1), emissiveIntensity: 0}),
  head: new T.MeshPhysicalMaterial({color: 0xd5dde8, roughness: 0.18, metalness: 1, emissive: hdr(C.hot, 1), emissiveIntensity: 0}), lens: new T.MeshPhysicalMaterial({color: 0x06141c, roughness: 0.08, clearcoat: 1, emissive: hdr(C.data, 1), emissiveIntensity: 0.4}),
});
export const HEAD_UP = 1.12, HEAD_DOWN = 0.80;
export const core = () => {
  const g = new T.Group(), P = coreParts(), M = coreMats(); for (const k of ['body', 'steel', 'copper'] as const) { const m = new T.Mesh(P[k], M[k]); m.castShadow = m.receiveShadow = true; g.add(m); }
  const head = new T.Mesh(P.head, M.head); head.castShadow = true; head.position.set(0, HEAD_UP, -0.22); g.add(head);
  const lens = new T.Mesh(rb(0.66, 0.11, 0.05, 0, 0, 0, 0.02), M.lens); lens.position.set(0, 0.46, 0.105); g.add(lens);
  return {group: g, head, mats: M, lens, set: (press: number, light: number, heat = 0) => { head.position.y = HEAD_UP + (HEAD_DOWN - HEAD_UP) * press; M.lens.emissiveIntensity = 0.35 + 5 * light; M.body.emissiveIntensity = heat * 0.30; M.steel.emissiveIntensity = M.copper.emissiveIntensity = heat * 1.5; M.head.emissiveIntensity = heat * 3.2; }};
};
// silicon floor with etched lines, repeating every PITCH
export const silicon = (size: number, y = 0) => {
  const t = canvasTex(1024, 1024, (x) => { x.fillStyle = '#1a2336'; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 150; i++) { x.strokeStyle = rand(5, i) > 0.75 ? '#a06f47' : rand(5, i) > 0.3 ? '#33456b' : '#4a6296'; x.lineWidth = 2 + 5 * rand(6, i); const a = Math.floor(rand(7, i) * 32) * 32 + 16, b = rand(8, i) * 1024, l = 120 + 500 * rand(9, i); x.beginPath(); if (i % 2) { x.moveTo(a, b); x.lineTo(a, b + l); x.lineTo(a + 32, b + l + 32); x.lineTo(a + 32, b + l + 200); } else { x.moveTo(b, a); x.lineTo(b + l, a); x.lineTo(b + l + 32, a + 32); x.lineTo(b + l + 200, a + 32); } x.stroke(); } });
  t.repeat.set(size / (PITCH * 3), size / (PITCH * 3)); const m = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshPhysicalMaterial({map: t, color: 0x7f8cab, roughness: 0.78, metalness: 0.2, envMapIntensity: 0.3})); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; return m;
};
