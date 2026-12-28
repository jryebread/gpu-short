// The twist and the building. sum(): one matrix sum made of number plaques. hall(): 1,568 racks of 64 cards each, a
// little over 100,000, in one room; the lights on their roofs turn into the bars of a screen's pixels.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {C, canvasTex, hdr} from '../kit/studio.ts';
import {rand} from '../kit/motion/time.ts';

const FONT = '"Inter Variable", Inter, sans-serif';
export const ROWS = 28, PER = 56, RW = 0.8, RD = 1.15, RH = 2.35, ROW_GAP = 2.7; // racks stand shoulder to shoulder along z; rows run along z
export const HALL_X = ROWS * ROW_GAP, HALL_Z = PER * RD * 1.04;
export const rackX = (r: number) => (r - (ROWS - 1) / 2) * ROW_GAP, rackZ = (k: number) => (k - (PER - 1) / 2) * RD * 1.04;
export const hall = () => {
  const g = new T.Group(), n = ROWS * PER, o = new T.Object3D();
  const front = canvasTex(256, 512, (x) => { x.fillStyle = '#0b0e14'; x.fillRect(0, 0, 256, 512); for (let i = 0; i < 16; i++) { const y = 10 + i * 31; x.fillStyle = i % 5 === 4 ? '#1c2230' : '#232a38'; x.fillRect(12, y, 232, 26); x.fillStyle = '#0a0d13'; for (let k = 0; k < 22; k++) x.fillRect(60 + k * 8, y + 5, 4, 16); x.fillStyle = '#4b566a'; x.fillRect(16, y + 6, 6, 14); x.fillRect(234, y + 6, 6, 14); } });
  const led = canvasTex(256, 512, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 256, 512); for (let i = 0; i < 16; i++) { const y = 10 + i * 31; for (let k = 0; k < 4; k++) { x.fillStyle = rand(3, i * 4 + k) > 0.25 ? '#36d4ff' : '#ffb347'; x.fillRect(28 + k * 7, y + 6, 4, 4); } x.fillStyle = '#2fb8ff'; x.globalAlpha = 0.85; x.fillRect(46, y + 1, 180, 2.2); x.globalAlpha = 1; } });
  const m = new T.MeshPhysicalMaterial({color: 0xffffff, map: front, emissive: 0xffffff, emissiveMap: led, emissiveIntensity: 2.4, roughness: 0.42, metalness: 0.4}), dark = new T.MeshPhysicalMaterial({color: 0x171b23, roughness: 0.5, metalness: 0.4});
  const racks = new T.InstancedMesh(new T.BoxGeometry(RW, RH, RD), [m, m, dark, dark, dark, dark], n), tops = new T.InstancedMesh(new RoundedBoxGeometry(RW * 0.72, 0.09, RD * 0.86, 3, 0.04), new T.MeshBasicMaterial({toneMapped: false}), n), c = new T.Color();
  for (let i = 0; i < n; i++) { const r = Math.floor(i / PER), k = i % PER; o.position.set(rackX(r), RH / 2, rackZ(k)); o.updateMatrix(); racks.setMatrixAt(i, o.matrix); o.position.y = RH + 0.05; o.updateMatrix(); tops.setMatrixAt(i, o.matrix); } racks.frustumCulled = tops.frustumCulled = false; racks.castShadow = racks.receiveShadow = true; tops.setColorAt(0, c); g.add(racks, tops);
  // cable trays over the rows, floor, walls
  const tray = new T.InstancedMesh(new T.BoxGeometry(0.34, 0.08, HALL_Z), new T.MeshPhysicalMaterial({color: 0x3a4454, metalness: 0.8, roughness: 0.4}), ROWS), cab = new T.InstancedMesh(new T.CylinderGeometry(0.035, 0.035, HALL_Z, 8), new T.MeshPhysicalMaterial({color: 0x2b9ad0, roughness: 0.5}), ROWS * 4); for (let r = 0; r < ROWS; r++) { o.rotation.set(0, 0, 0); o.position.set(rackX(r) + 0.62, RH + 0.55, 0); o.updateMatrix(); tray.setMatrixAt(r, o.matrix); for (let k = 0; k < 4; k++) { o.rotation.set(Math.PI / 2, 0, 0); o.position.set(rackX(r) + 0.62 + (k - 1.5) * 0.075, RH + 0.62, 0); o.updateMatrix(); cab.setMatrixAt(r * 4 + k, o.matrix); } } tray.frustumCulled = cab.frustumCulled = false; g.add(tray, cab);
  const tile = canvasTex(256, 256, (x) => { x.fillStyle = '#39414f'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#1b2029'; x.lineWidth = 5; x.strokeRect(0, 0, 256, 256); }); tile.repeat.set(70, 60); const floor = new T.Mesh(new T.PlaneGeometry(HALL_X + 8, HALL_Z + 9), new T.MeshPhysicalMaterial({map: tile, roughness: 0.32, metalness: 0.35, envMapIntensity: 0.4, emissive: 0x0c3a58, emissiveIntensity: 0.55})); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const wallM = new T.MeshPhysicalMaterial({color: 0x5a6678, roughness: 0.6, metalness: 0.3, side: T.DoubleSide}), wall = (w: number, x: number, z: number, ry: number) => { const q = new T.Mesh(new T.BoxGeometry(w, 4.6, 0.5), wallM); q.position.set(x, 2.3, z); q.rotation.y = ry; q.receiveShadow = true; g.add(q); }; wall(HALL_X + 8, 0, -HALL_Z / 2 - 4.5, 0); wall(HALL_X + 8, 0, HALL_Z / 2 + 4.5, 0); wall(HALL_Z + 9, -HALL_X / 2 - 4, 0, Math.PI / 2); wall(HALL_Z + 9, HALL_X / 2 + 4, 0, Math.PI / 2);
  // light strips over every aisle: single-sided, so they vanish when the camera rises above them
  const stripG = new T.PlaneGeometry(0.16, 2.2), strip = new T.InstancedMesh(stripG, new T.MeshBasicMaterial({color: hdr(0xcfe2ff, 3.2), toneMapped: false}), (ROWS - 1) * 18); for (let r = 0; r < ROWS - 1; r++) for (let k = 0; k < 18; k++) { o.rotation.set(Math.PI / 2, 0, 0); o.position.set((rackX(r) + rackX(r + 1)) / 2, 3.7, (k - 8.5) * 3.7); o.updateMatrix(); strip.setMatrixAt(r * 18 + k, o.matrix); } strip.frustumCulled = false; g.add(strip);
  const ground = new T.Mesh(new T.PlaneGeometry(600, 600), new T.MeshStandardMaterial({color: 0x0d121b, roughness: 0.9})); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.3; g.add(ground);

  // roofs 0..1: from plain status lights to red, green, blue bars
  const RGB = [[3.0, 0.05, 0.03], [0.05, 2.3, 0.10], [0.05, 0.14, 3.2]];
  return {group: g, led: m, set: (roofs: number, wave = 0) => { for (let i = 0; i < n; i++) { const r = Math.floor(i / PER), k = i % PER, q = RGB[r % 3], d = Math.hypot(rackX(r), rackZ(k)), w = Math.min(1, Math.max(0, (roofs * 60 - d) / 8)), b = 0.55 + 0.45 * rand(9, i), idle = 0.10 + 0.05 * Math.sin(wave * 0.2 + rand(8, i) * 6.3); tops.setColorAt(i, c.setRGB(idle * 1.2 * (1 - w) + q[0] * b * w, idle * 3.6 * (1 - w) + q[1] * b * w, idle * 5.0 * (1 - w) + q[2] * b * w)); } tops.instanceColor!.needsUpdate = true; }};
};

// a pane with a word on it (for the machine that talks)
export const wordPane = (text: string, w = 1.5, h = 0.86) => {
  const tex = canvasTex(512, Math.round((512 * h) / w), (x) => { const H = Math.round((512 * h) / w); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, H); x.fillStyle = '#0b0d12'; x.font = `800 ${text.length > 4 ? 150 : 190}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, H / 2 + 8); });
  const g = new RoundedBoxGeometry(w, h, 0.12, 3, 0.05), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  const m = new T.MeshPhysicalMaterial({color: 0x101010, roughness: 0.2, clearcoat: 1, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1}), o = new T.Mesh(g, m); o.castShadow = true; return {mesh: o, mat: m};
};
export const sign = (t: '×' | '=') => { const g = new T.Group(), m = new T.MeshPhysicalMaterial({color: 0xdfe6f0, metalness: 1, roughness: 0.2}), b = (r: number, y: number) => { const o = new T.Mesh(new RoundedBoxGeometry(0.5, 0.12, 0.12, 3, 0.04), m); o.rotation.z = r; o.position.y = y; o.castShadow = true; g.add(o); }; if (t === '×') { b(0.785, 0); b(-0.785, 0); } else { b(0, 0.13); b(0, -0.13); } return g; };
