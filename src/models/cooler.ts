// The cooler: a hollow copper plate with water in it (cut open at the front so the boiling shows), a stack of fins on
// top, then a frame with two fans. Same units and place as board.ts; the plate's underside rests on the die.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {C, hdr} from '../kit/studio.ts';
import {GLSL_NOISE} from '../kit/realism/noise.ts';
import {rand} from '../kit/motion/time.ts';
import {boxes, CL, CW} from './board.ts';

export const PLATE_W = 8.8, PLATE_H = 1.15, PLATE_BACK = -4.4, PLATE_CUT = 1.9; // it runs from z = -4.4 to the cut at z = 1.9 (and to 4.4 whole)
export const vaporPlate = () => {
  const g = new T.Group(), copper = new T.MeshPhysicalMaterial({color: 0xd87440, metalness: 1, roughness: 0.33, envMapIntensity: 0.75}), rough = new T.MeshPhysicalMaterial({color: 0xb4643a, metalness: 0.85, roughness: 0.7, emissive: hdr(C.hot, 1), emissiveIntensity: 0});
  rough.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; ${GLSL_NOISE}`).replace('#include <color_fragment>', '#include <color_fragment>\nfloat gr=rzNoise(vW*26.); diffuseColor.rgb*=.55+.9*gr;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=exp(-dot(vW.xz,vW.xz)*.42)*(.6+.8*gr);'); };
  const D = PLATE_CUT - PLATE_BACK, zc = (PLATE_CUT + PLATE_BACK) / 2, t = 0.11, rb = (w: number, h: number, d: number, x: number, y: number, z: number, m: T.Material, r = 0.03) => { const o = new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  rb(PLATE_W, t, D, 0, t / 2, zc, copper); rb(PLATE_W, t, D, 0, PLATE_H - t / 2, zc, copper); rb(PLATE_W, PLATE_H, t, 0, PLATE_H / 2, PLATE_BACK, copper); for (const s of [-1, 1]) rb(t, PLATE_H, D, s * (PLATE_W / 2 - t / 2), PLATE_H / 2, zc, copper);
  rb(PLATE_W - 0.25, 0.07, D - 0.1, 0, t + 0.035, zc, rough, 0.02); rb(PLATE_W - 0.25, 0.06, D - 0.1, 0, PLATE_H - t - 0.03, zc, rough, 0.02); // the wick, top and bottom
  const post = new T.InstancedMesh(new T.CylinderGeometry(0.1, 0.1, PLATE_H - 2 * t, 20), rough, 30), o = new T.Object3D(); for (let i = 0; i < 30; i++) { o.position.set(-3.75 + (i % 6) * 1.5, PLATE_H / 2, PLATE_CUT - 0.55 - Math.floor(i / 6) * 1.0); o.updateMatrix(); post.setMatrixAt(i, o.matrix); } post.castShadow = true; g.add(post);
  const water = new T.Mesh(new RoundedBoxGeometry(PLATE_W - 0.3, 0.13, D - 0.12, 2, 0.03), new T.MeshPhysicalMaterial({color: 0x9fe4ff, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.34, clearcoat: 1, envMapIntensity: 1.0})); water.position.set(0, t + 0.13, zc); g.add(water);
  // boiling: bubbles swell on the hot spot, burst into steam, the steam spreads and rains back at the edges
  const NB = 130, bub = new T.InstancedMesh(new T.SphereGeometry(1, 20, 14), new T.MeshPhysicalMaterial({color: 0xe8f8ff, roughness: 0.02, transparent: true, opacity: 0.36, clearcoat: 1, envMapIntensity: 1.7, depthWrite: false}), NB); bub.frustumCulled = false; bub.renderOrder = 3; g.add(bub);
  const ND = 90, drop = new T.InstancedMesh(new T.SphereGeometry(1, 16, 12), new T.MeshPhysicalMaterial({color: 0xbfeaff, roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.85, envMapIntensity: 2}), ND); drop.frustumCulled = false; g.add(drop);
  const inner = new T.PointLight(0xffa060, 0, 6, 1.4); inner.position.set(0, 0.6, 0.3); g.add(inner);
  return {group: g, rough, set: (time: number, boil: number) => {
    rough.emissiveIntensity = 0.55 * boil; inner.intensity = 2.2 * boil;
    for (let i = 0; i < NB; i++) { const per = 0.5 + 0.7 * rand(71, i), k = ((time / per + rand(72, i)) % 1 + 1) % 1, cyc = Math.floor(time / per + rand(72, i)), an = rand(73 + cyc, i) * 6.28, r = 1.6 * Math.sqrt(rand(74 + cyc, i)); const s = boil * (0.03 + 0.10 * rand(75, i)) * Math.min(1, k * 2.4) * (k > 0.92 ? (1 - k) / 0.08 : 1); o.position.set(Math.cos(an) * r * 1.1, 0.2 + 0.26 * k * k, Math.min(PLATE_CUT - 0.12, Math.sin(an) * r * 0.9 + 0.2)); o.scale.setScalar(Math.max(1e-4, s)); o.updateMatrix(); bub.setMatrixAt(i, o.matrix); } bub.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < ND; i++) { const per = 0.9 + 0.8 * rand(76, i), k = ((time / per + rand(77, i)) % 1 + 1) % 1, sd = rand(78, i) > 0.5 ? 1 : -1, x = sd * (2.0 + 2.1 * rand(79, i)), z = PLATE_CUT - 0.15 - 3.2 * rand(80, i) ** 2, fall = Math.max(0, (k - 0.72) / 0.28); const s = boil * (0.03 + 0.03 * rand(81, i)) * Math.min(1, k * 1.6); o.position.set(x, PLATE_H - 0.2 - 0.75 * fall * fall, z); o.scale.set(s, s * (1 + 0.6 * Math.min(1, fall * 4) * (1 - fall)), s); o.updateMatrix(); drop.setMatrixAt(i, o.matrix); } drop.instanceMatrix.needsUpdate = true;
  }};
};

export const FIN_Y = 0.62 + PLATE_H; // the plate's top face, standing on the die
export const fins = () => {
  const g = new T.Group(), al = new T.MeshPhysicalMaterial({color: 0xb9c2ce, metalness: 1, roughness: 0.32}), n = 92, L: [number, number, number, number, number, number][] = []; for (let i = 0; i < n; i++) L.push([0, 0.8, -CL / 2 + 0.45 + ((CL - 0.9) * i) / (n - 1), CW - 0.9, 1.5, 0.045]); g.add(boxes(L, al, 0.02, 1));
  const cu = new T.MeshPhysicalMaterial({color: 0xe08a55, metalness: 1, roughness: 0.22}); for (let i = 0; i < 6; i++) { const x = -3.6 + i * 1.44, m = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, CL - 0.7, 20), cu); m.rotation.x = Math.PI / 2; m.position.set(x, 0.55, 0); g.add(m); } return g;
};

const blade = () => { // a swept, twisted blade with thickness
  const NU = 16, NV = 7, pos: number[] = [], idx: number[] = []; const R0 = 0.8, R1 = 2.98;
  for (const side of [0, 1]) for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const s = i / NU, w = j / NV - 0.5, r = R0 + (R1 - R0) * s, half = 0.34 + 0.20 * s, a = 0.62 * s * s + w * half * (1.15 - 0.35 * s) * 1.5, tw = 0.62 - 0.26 * s, y = w * half * 2.0 * Math.sin(tw) * 1.15 + (side ? -0.028 : 0.028) + 0.05 * Math.sin(w * 3.14 + 1.57); pos.push(Math.cos(a) * r, y, -Math.sin(a) * r); }
  const S = (NU + 1) * (NV + 1); for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const p = j * (NU + 1) + i, q = p + NU + 1; idx.push(p, p + 1, q, q, p + 1, q + 1, S + p, S + q, S + p + 1, S + q, S + q + 1, S + p + 1); } for (let i = 0; i < NU; i++) { const p = i, q = NV * (NU + 1) + i; idx.push(p, S + p, p + 1, p + 1, S + p, S + p + 1, q, q + 1, S + q, q + 1, S + q + 1, S + q); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
export const FAN_Z = 3.64, FAN_R = 3.12;
export const shroud = () => {
  const g = new T.Group(), W = CW / 2, H = CL / 2, r = 0.67, sh = new T.Shape(); sh.moveTo(-W + r, -H); sh.lineTo(W - r, -H); sh.absarc(W - r, -H + r, r, -Math.PI / 2, 0, false); sh.lineTo(W, H - r); sh.absarc(W - r, H - r, r, 0, Math.PI / 2, false); sh.lineTo(-W + r, H); sh.absarc(-W + r, H - r, r, Math.PI / 2, Math.PI, false); sh.lineTo(-W, -H + r); sh.absarc(-W + r, -H + r, r, Math.PI, 1.5 * Math.PI, false);
  for (const s of [-1, 1]) { const h = new T.Path(); h.absarc(0, s * FAN_Z, FAN_R + 0.12, 0, Math.PI * 2, true); sh.holes.push(h); }
  const body = new T.MeshPhysicalMaterial({color: 0x4a515e, metalness: 0.8, roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.25}), geo = new T.ExtrudeGeometry(sh, {depth: 0.5, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.10, bevelSegments: 5, curveSegments: 72}); geo.rotateX(-Math.PI / 2);
  const top = new T.Mesh(geo, body); top.castShadow = top.receiveShadow = true; g.add(top); const side = new T.MeshPhysicalMaterial({color: 0x1a1d23, metalness: 0.6, roughness: 0.42});
  g.add(boxes([[-W + 0.08, -0.85, -H + 1.6, 0.18, 1.9, 2.6], [W - 0.08, -0.85, -H + 1.6, 0.18, 1.9, 2.6], [-W + 0.08, -0.85, H - 1.6, 0.18, 1.9, 2.6], [W - 0.08, -0.85, H - 1.6, 0.18, 1.9, 2.6], [0, -0.85, -H + 0.08, CW - 1, 1.9, 0.18], [0, -0.85, H - 0.08, CW - 1, 1.9, 0.18]], side, 0.04, 3));
  const lineM = new T.MeshStandardMaterial({color: 0, emissive: hdr(C.data, 1), emissiveIntensity: 0}), dk = new T.MeshPhysicalMaterial({color: 0x0f1115, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.2, side: T.DoubleSide}), hubM = new T.MeshPhysicalMaterial({color: 0xaeb6c1, metalness: 1, roughness: 0.28}), B = blade(), rot: T.Group[] = [];
  for (const s of [-1, 1]) {
    const lip = new T.Mesh(new T.TorusGeometry(FAN_R + 0.10, 0.085, 14, 120), new T.MeshPhysicalMaterial({color: 0xc98a5a, metalness: 1, roughness: 0.24})); lip.rotation.x = Math.PI / 2; lip.position.set(0, 0.62, s * FAN_Z); g.add(lip); const light = new T.Mesh(new T.TorusGeometry(FAN_R - 0.02, 0.028, 8, 120), lineM); light.rotation.x = Math.PI / 2; light.position.set(0, 0.52, s * FAN_Z); g.add(light);
    const f = new T.Group(); f.position.set(0, 0.12, s * FAN_Z); g.add(f); rot.push(f); for (let k = 0; k < 9; k++) { const b = new T.Mesh(B, dk); b.rotation.y = (k / 9) * 6.2832; b.castShadow = true; f.add(b); }
    const hub = new T.Mesh(new T.LatheGeometry(([[0, 0.36], [0.55, 0.35], [0.82, 0.28], [0.92, 0.12], [0.92, -0.35], [0, -0.35]] as [number, number][]).map(([x, y]) => new T.Vector2(x, y)), 56), dk); hub.castShadow = true; f.add(hub); const cap = new T.Mesh(new T.CylinderGeometry(0.42, 0.46, 0.05, 48), hubM); cap.position.y = 0.375; f.add(cap); const ringO = new T.Mesh(new T.TorusGeometry(2.99, 0.05, 8, 100), dk); ringO.rotation.x = Math.PI / 2; f.add(ringO);
  }
  // the bridge between the fans: a raised copper-edged bar with slots
  g.add(boxes([[0, 0.66, 0, 6.6, 0.10, 0.74]], new T.MeshPhysicalMaterial({color: 0x15181e, metalness: 0.5, roughness: 0.3, clearcoat: 0.7}), 0.25, 4), boxes([[0, 0.70, 0.30, 6.0, 0.05, 0.045], [0, 0.70, -0.30, 6.0, 0.05, 0.045]], new T.MeshPhysicalMaterial({color: 0xc98a5a, metalness: 1, roughness: 0.24}), 0.3)); const slots: [number, number, number, number, number, number][] = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 7; i++) slots.push([sx * (W - 0.62 - i * 0.0), 0.62, sz * (H - 1.5 - i * 0.30), 0.62, 0.03, 0.13]); g.add(boxes(slots, new T.MeshStandardMaterial({color: 0x050608, roughness: 0.8}), 0.3)); g.add(boxes([[0, 0.715, 0, 2.6, 0.03, 0.07]], lineM, 0.4));
  for (const [x, z] of [[-W + 0.55, -H + 0.55], [W - 0.55, -H + 0.55], [-W + 0.55, H - 0.55], [W - 0.55, H - 0.55], [-W + 0.55, 0], [W - 0.55, 0]]) { const m = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.08, 6), hubM); m.position.set(x, 0.63, z); g.add(m); }
  return {group: g, set: (turn: number, light: number) => { rot[0].rotation.y = turn; rot[1].rotation.y = -turn; lineM.emissiveIntensity = 2.6 * light; }};
};
