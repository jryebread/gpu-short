// The boss: the control unit that gives one order to 32 cores. A tower with a horn, lit in yellow, the colour of orders.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {C, canvasTex, hdr} from '../kit/studio.ts';

export const boss = () => {
  const g = new T.Group(), dark = new T.MeshPhysicalMaterial({color: 0x39301c, roughness: 0.32, metalness: 0.55, clearcoat: 0.7}), brass = new T.MeshPhysicalMaterial({color: 0xf0b63e, roughness: 0.2, metalness: 1}), lit = new T.MeshStandardMaterial({color: 0x1a1204, emissive: hdr(C.order, 1), emissiveIntensity: 1});
  const add = (geo: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  add(new RoundedBoxGeometry(5.2, 0.35, 2.6, 3, 0.06), dark, 0, 0.17, 0); add(new RoundedBoxGeometry(3.6, 2.6, 1.7, 4, 0.12), dark, 0, 1.6, 0); add(new RoundedBoxGeometry(3.0, 0.5, 1.4, 4, 0.08), dark, 0, 3.1, 0);
  for (let i = 0; i < 7; i++) add(new RoundedBoxGeometry(3.66, 0.045, 1.76, 2, 0.02), brass, 0, 0.55 + i * 0.32, 0); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) add(new RoundedBoxGeometry(0.1, 0.12, 1.5, 2, 0.03), brass, s * (2.0 + 0.1 * i), 0.36, 0);
  const prof = ([[0.16, 0], [0.18, 0.5], [0.30, 0.95], [0.62, 1.35], [1.16, 1.62], [1.22, 1.66], [1.14, 1.68], [0.58, 1.42], [0.2, 1.0], [0.05, 0.5]] as [number, number][]).map(([x, y]) => new T.Vector2(x, y)), horn = new T.Group();
  const bell = new T.Mesh(new T.LatheGeometry(prof, 64), new T.MeshPhysicalMaterial({color: 0xf6bd45, roughness: 0.18, metalness: 1, side: T.DoubleSide})); bell.castShadow = true; horn.add(bell); const throat = new T.Mesh(new T.SphereGeometry(0.3, 24, 16), lit); throat.position.y = 0.95; horn.add(throat); horn.position.set(0, 3.7, 0.1); horn.rotation.set(1.15, 0, -0.75, 'ZXY'); const inside = new T.Mesh(new T.LatheGeometry(prof.slice(5).map((q) => new T.Vector2(Math.max(0.02, q.x - 0.03), q.y + 0.012)), 64), new T.MeshStandardMaterial({color: 0x1c0f02, roughness: 0.6, side: T.DoubleSide, emissive: hdr(C.order, 1), emissiveIntensity: 0.10})); horn.add(inside); g.add(horn);
  const face = add(new RoundedBoxGeometry(2.5, 0.72, 0.08, 3, 0.03), new T.MeshStandardMaterial({color: 0x000000, emissive: 0xffffff, emissiveMap: canvasTex(512, 148, (x) => { x.fillStyle = '#241803'; x.fillRect(0, 0, 512, 148); x.fillStyle = '#ffc22e'; x.font = '800 92px "Inter Variable", Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MULTIPLY', 256, 78); }), emissiveIntensity: 1.6}), 0, 1.95, 0.9);
  // the box needs its front face mapped edge to edge
  { const p = face.geometry.attributes.position, uv = face.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.5 + 0.5, p.getY(i) / 0.72 + 0.5); }
  return {group: g, horn, lit, set: (shout: number) => { lit.emissiveIntensity = 1 + 7 * shout; horn.scale.setScalar(1 + 0.13 * shout); }};
};
// order slips: yellow plaques with real instruction names, one sheet of 64
export const orderTex = () => canvasTex(1024, 1024, (x) => { const w = ['ADD', 'MUL', 'LOAD', 'MOVE', 'MAX', 'SQRT', 'DOT', 'STORE', 'SUB', 'MIN', 'AND', 'SHIFT']; x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); x.fillStyle = '#fff'; x.font = '800 40px "Inter Variable", Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 64; i++) x.fillText(w[(i * 7) % 12], (i % 8) * 128 + 64, Math.floor(i / 8) * 128 + 66); });
