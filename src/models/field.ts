// The whole chip: 21,760 cores, 136 across and 160 deep, in blocks of 17 x 20 with streets between them. The hero core
// of the film stands at the origin. Near ones are full models; far ones are blocks. Each can throw its pane of colour up,
// and together the panes are the picture.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {rand} from '../kit/motion/time.ts';
import {coreMats, coreParts, HEAD_DOWN, HEAD_UP, panes, PITCH} from './core.ts';
import type {picture} from './picture.ts';

export const NX = 136, NZ = 160, CORES = NX * NZ, HX = 68, HZ = 84, STREET = 1.3;
const px = (i: number) => i * PITCH + Math.floor(i / 17) * STREET, pz = (j: number) => j * PITCH + Math.floor(j / 20) * STREET;
export const cellX = (i: number) => px(i) - px(HX), cellZ = (j: number) => pz(j) - pz(HZ);
export const FIELD = {x0: cellX(0) - PITCH / 2, x1: cellX(NX - 1) + PITCH / 2, z0: cellZ(0) - PITCH / 2, z1: cellZ(NZ - 1) + PITCH / 2};
export const FIELD_W = FIELD.x1 - FIELD.x0, FIELD_D = FIELD.z1 - FIELD.z0, FIELD_C = new T.Vector3((FIELD.x0 + FIELD.x1) / 2, 0, (FIELD.z0 + FIELD.z1) / 2);
const ZERO = new T.Matrix4().makeScale(0, 0, 0);
export type Cell = {i: number; j: number; x: number; z: number; r: number; near: number; col: T.Color};

// uv of the picture that falls on a core: an upright crop around the figure and the sun
const CROP = {u: 0.455, w: (9 / 16) * (FIELD_W / FIELD_D)};
export const field = (pic: ReturnType<typeof picture>, nearR = 22) => {
  const g = new T.Group(), cells: Cell[] = []; let nn = 0;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = cellX(i), z = cellZ(j), r = Math.hypot(x, z), col = pic.at(CROP.u + ((i + 0.5) / NX - 0.5) * CROP.w, 1 - (j + 0.5) / NZ); cells.push({i, j, x, z, r, near: r < nearR ? nn++ : -1, col: new T.Color(Math.min(col.r, 2.6), Math.min(col.g, 2.6), Math.min(col.b, 2.6))}); }
  const M = coreMats(), P = coreParts(true), o = new T.Object3D(), inst = (geo: T.BufferGeometry, m: T.Material, n: number) => { const q = new T.InstancedMesh(geo, m, n); q.frustumCulled = false; q.castShadow = q.receiveShadow = true; g.add(q); return q; };
  const near = (['body', 'steel', 'copper'] as const).map((k) => inst(P[k], M[k], nn)), head = inst(P.head, M.head, nn);
  const lensM = new T.MeshBasicMaterial({toneMapped: false}), lens = inst(new T.BoxGeometry(0.66, 0.11, 0.05), lensM, nn), lc = new T.Color(); lens.castShadow = false; lens.setColorAt(0, lc);
  const farGeo = new RoundedBoxGeometry(1.86, 1.4, 1.5, 1, 0.09); farGeo.translate(0, 0.7, -0.1); const far = inst(farGeo, new T.MeshPhysicalMaterial({color: 0x33405a, roughness: 0.55, metalness: 0.4}), CORES);
  const pn = panes(CORES, 1.9); g.add(pn.mesh); pn.mesh.castShadow = false; const v = new T.Vector3();
  // up(c): 0 = not there yet, 1 = standing. press/light for near ones; pane(c): [height, power, scale] or null
  const set = (s: {up: (c: Cell) => number; press?: (c: Cell) => number; light?: (c: Cell) => [number, number, number]; pane?: (c: Cell) => [number, number, number] | null; skipHero?: boolean; flat?: boolean}) => { // flat: from high up every core is a block
    pn.begin();
    for (let k = 0; k < cells.length; k++) {
      const c = cells[k], u = c.r === 0 && s.skipHero ? 0 : s.up(c); o.rotation.set(0, 0, 0); o.position.set(c.x, (Math.min(1, u) - 1) * 0.9, c.z); o.scale.set(u > 0.001 ? Math.min(1, u * 1.4) : 0, u > 0.001 ? u : 0, u > 0.001 ? Math.min(1, u * 1.4) : 0);
      if (c.near >= 0 && s.flat) { for (const m of [...near, head, lens]) m.setMatrixAt(c.near, ZERO); } else if (c.near >= 0) { o.updateMatrix(); near.forEach((m) => m.setMatrixAt(c.near, o.matrix)); const p = s.press?.(c) ?? 0, y0 = o.position.y; o.position.y = y0 + (HEAD_UP + (HEAD_DOWN - HEAD_UP) * p) * o.scale.y; o.position.z = c.z - 0.22; o.updateMatrix(); head.setMatrixAt(c.near, o.matrix); o.position.set(c.x, y0 + 0.46 * o.scale.y, c.z + 0.105); o.updateMatrix(); lens.setMatrixAt(c.near, o.matrix); const l = s.light?.(c) ?? [0.05, 0.5, 0.65]; lens.setColorAt(c.near, lc.setRGB(l[0], l[1], l[2])); o.scale.setScalar(0); }
      o.updateMatrix(); far.setMatrixAt(k, o.matrix);
      const q = u > 0.5 ? s.pane?.(c) : null; if (q && q[1] > 0.004) pn.add(v.set(c.x, q[0], c.z), c.col, q[1], q[2]);
    }
    for (const m of [...near, head, lens, far]) m.instanceMatrix.needsUpdate = true; lens.instanceColor!.needsUpdate = true; pn.end();
  };
  return {group: g, cells, set, mats: M, far, wob: (c: Cell) => rand(3, c.i * 200 + c.j)};
};
