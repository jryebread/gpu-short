// Act 4: the chip starves because memory is far away, so memory moves in around it; the work makes heat, so a hollow
// copper plate with boiling water goes on top, then fins and fans: the finished card, in the pose of the hook's outline.
import * as T from 'three';
import {ACTS, cue, f} from '../lib.ts';
import type {BuildAct, Look} from '../kit/film-renderer.ts';
import {C, darkFog, lightRig} from '../kit/studio.ts';
import {clamp01, easeInOut, easeOut, flash, kick, lerp, move, rand, ramp, win} from '../kit/motion/time.ts';
import {aim, orbit, rig as camRig, shake, swing} from '../kit/motion/camera.ts';
import {puffs, streaks} from '../kit/motion/fx.ts';
import {board, burner, DIE_Y, MEM, memChips, motherboard, sticks} from '../models/board.ts';
import {FIN_Y, fins, PLATE_H, shroud, vaporPlate} from '../models/cooler.ts';
import {numberTex, plaques} from '../models/core.ts';
import {picture} from '../models/picture.ts';

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z), O = V(0, 0, 0);
export const EV = (() => {
  const start = f(ACTS.card[0]), end = f(ACTS.card[1]);
  return {start, end, far: f(cue('too far')), pack: f(cue('so you pack')) - 1, packed: f(cue('around the chip')) + 8, flow: f(cue('and move')) + 1, name: f(cue("that's VRAM")), heat: f(cue('but all that')) - 1, stove: f(cue('more per inch')) - 2, press: f(cue('so you press')) - 1, contact: f(cue('hollow')) - 1, dive: f(cue('with water')) - 5, vapor: f(cue("that's the vapor")), fins: f(cue('add some')) - 5, fans: f(cue('fans')) - 1, spin: f(cue('fans')) + 5, card: f(cue('your graphics')) - 6};
})();
export const FAR_Z = -46; // how far off the memory sticks are
export const SLOTS = MEM.map((_, i) => EV.pack + 7 + Math.round(((EV.packed - EV.pack - 7) * [0, 8, 1, 9, 2, 10, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15].indexOf(i)) / 15)); // frame each chip lands

export const card: BuildAct = ({gl, camera}) => {
  const scene = new T.Scene(); darkFog(scene, 30, 95, 0x05070d); const rig = lightRig(scene, {size: 9, key: 2.3, rim: 2.4});
  const pic = picture(gl), B = board(pic), ST = sticks(), MB = motherboard(), M = memChips(16), PL = plaques(120, numberTex(), 1.15), st = streaks(2600, {conserve: 0.4}), haze = puffs(90, {blend: 'normal', soft: 1, smoke: 0.6}); ST.position.set(0, 0, FAR_Z); scene.add(B.group, ST, MB, M, PL.mesh, st.mesh, haze.mesh);
  const BU = burner(), VP = vaporPlate(), FI = fins(), SH = shroud(); scene.add(BU.group); const cooler = new T.Group(); cooler.add(VP.group, FI, SH.group); scene.add(cooler);
  const face = new T.DirectionalLight(0xe6edff, 0); scene.add(face, face.target); const o = new T.Object3D(), a = V(0, 0, 0), b = V(0, 0, 0), soft = ramp({peak: 0.42, inP: 2, outP: 2.5}), lin = (t: number) => t;
  // whole trace lanes from the chips into the die
  const lanes = Array.from({length: 420}, (_, i) => { const m = MEM[i % 16], side = Math.abs(m[0]) > 3.5, s = side ? Math.sign(m[0]) : Math.sign(m[1]), u = (rand(5, i) - 0.5) * 1.1, p0 = side ? V(m[0], 0.22, m[1] + u) : V(m[0] + u, 0.22, m[1]), p1 = side ? V(s * 3.05, 0.22, m[1] * 0.80 + u) : V(m[0] * 0.8 + u, 0.22, s * 3.05), p2 = side ? V(s * 1.4, 0.42, m[1] * 0.40 + u) : V(m[0] * 0.62 + u, 0.42, s * 1.6); return {p: [p0, p1, p2], ph: rand(6, i), sp: 0.055 + 0.05 * rand(7, i)}; });
  const along = (p: T.Vector3[], k: number, out: T.Vector3) => (k < 0.45 ? out.lerpVectors(p[0], p[1], k / 0.45) : out.lerpVectors(p[1], p[2], (k - 0.45) / 0.55));
  const shot = camRig([
    {at: EV.start, pos: V(3.4, 4.4, 8.8), look: V(0, 0.4, -0.5), mm: 38}, {at: EV.start + 9, pos: V(3.2, 4.3, 9.4), look: V(0, 0.8, -3), mm: 38, ease: lin}, {at: EV.far + 4, pos: V(1.6, 5.6, 13.5), look: V(0, 1.4, -14), mm: 38, ease: soft}, {at: EV.pack, pos: V(1.2, 5.9, 13.9), look: V(0, 1.4, -14), mm: 38, ease: lin},
    {at: EV.pack + 16, pos: orbit(O, 11.0, 12.5, 18), look: V(0, 0.2, 0.1), mm: 42, ease: soft}, {at: EV.flow, pos: orbit(O, 9.0, 12.6, 4), look: V(0, 0.2, 0.1), mm: 42, ease: lin}, {at: EV.name, pos: orbit(O, 9.6, 10.6, -20), look: V(0, 0.3, 0), mm: 42, ease: lin}, {at: EV.heat, pos: orbit(O, 9.4, 9.4, -26), look: V(0, 0.4, 0), mm: 42, ease: lin},
    {at: EV.heat + 18, pos: orbit(O, 7.0, 4.4, -34), look: V(0, 0.7, 0), mm: 44, ease: soft}, {at: EV.stove, pos: orbit(O, 7.0, 4.6, -30), look: V(0, 0.7, 0), mm: 44, ease: lin}, {at: EV.stove + 14, pos: V(1.6, 12.4, 19.0), look: V(0.0, 0.2, 4.6), mm: 42, ease: soft}, {at: EV.press, pos: V(1.0, 12.2, 18.8), look: V(0, 0.2, 4.6), mm: 42, ease: lin},
    {at: EV.contact - 1, pos: V(3.0, 5.6, 13.2), look: V(0, 1.3, -0.2), mm: 42, ease: soft}, {at: EV.dive, pos: V(2.2, 3.6, 12.0), look: V(0, 1.2, 0), mm: 42, ease: lin}, {at: EV.dive + 13, pos: V(1.1, 2.05, 7.2), look: V(0.0, 1.0, 1.2), mm: 46, ease: soft}, {at: EV.vapor - 2, pos: V(-0.9, 1.95, 6.6), look: V(-0.1, 1.02, 1.2), mm: 46, ease: lin},
    {at: EV.vapor + 12, pos: V(-4.4, 5.6, 13.6), look: V(0, 1.2, -0.4), mm: 42, ease: soft}, {at: EV.fins, pos: V(-4.7, 6.2, 14.2), look: V(0, 1.2, -0.4), mm: 42, ease: lin}, {at: EV.fans + 6, pos: V(-5.2, 13.5, 17.5), look: V(0, 1.6, 0), mm: 40, ease: soft}, {at: EV.card, pos: V(-4.6, 15.5, 15.5), look: V(0, 1.6, 0), mm: 40, ease: lin}, {at: EV.card + 20, pos: V(-1.5, 24.5, 13.0), look: V(0, 1.6, 0.9), mm: 38, ease: soft}, {at: EV.end + 3, pos: V(1.6, 24.8, 12.0), look: V(0, 1.6, 0.9), mm: 38, ease: lin},
  ]);
  const pose = (fr: number) => swing(shot(fr), 1.5 * Math.sin(fr * 0.05)), hits = [...SLOTS.map((at) => ({at, amp: 0.32, len: 5})), {at: EV.contact, amp: 1, len: 11}, {at: EV.fins + 8, amp: 0.6, len: 8}, {at: EV.fans + 6, amp: 0.8, len: 9}];
  const burnAt = (fr: number) => easeOut(win(fr, EV.stove, 12)) * (1 - easeInOut(win(fr, EV.press - 2, 9)));
  const heatAt = (fr: number) => easeInOut(win(fr, EV.heat, 26)) * (1 - 0.35 * win(fr, EV.vapor, 20));
  return {
    scene,
    update: (fr) => {
      const c = pose(fr), d = c.pos.distanceTo(c.look), t = fr / 30; aim(camera, c, shake(fr, hits, {move: 1})); camera.near = Math.max(0.1, d * 0.03); camera.far = 150; camera.updateProjectionMatrix();
      const fed = win(fr, EV.flow, 12), ht = heatAt(fr), away = fr < EV.packed + 2; B.set({on: 0.05 * (fr < EV.flow ? 1 : 0) + 1.05 * fed, heat: ht * (1 - 0.55 * win(fr, EV.contact - 2, 8)), lid: win(fr, EV.contact - 3, 6)}); ST.visible = away; const inPlate = fr > EV.press;
      // starving: one number at a time, on a very long road
      PL.begin(); if (fr < EV.pack + 12) for (let i = 0; i < 7; i++) { const k = ((t * 0.16 + i / 7) % 1), z = lerp(FAR_Z + 2, -3.2, k); a.set(1.2 * Math.sin(i * 2.2) * (1 - k), 0.12, z); PL.add(a, i * 5, 1.5 * (1 - win(fr, EV.pack, 10)), C.data, 1.25); } PL.end();
      // memory flies in from the far bank and slams down around the chip
      MEM.forEach(([x, z], i) => { const at = SLOTS[i], k = ramp({peak: 0.9, inP: 2.0, outP: 1})(win(fr, at - 13, 13)), arc = Math.sin(Math.PI * Math.min(1, k)) * 5.5, sq = kick(fr, at, {freq: 6, decay: 3}); o.position.set(lerp(-5 + i * 0.66, x, k), lerp(3, 0.22, k) + arc + 0.05 * Math.abs(sq), lerp(FAR_Z, z, k)); o.rotation.set((1 - k) * 5, 0, (1 - k) * (i % 2 ? 1.2 : -1.2)); o.scale.setScalar(k > 0 ? 1 : 0); o.updateMatrix(); M.setMatrixAt(i, o.matrix); }); M.instanceMatrix.needsUpdate = true; (M.material as T.MeshPhysicalMaterial).emissiveIntensity = 0.022 * fed * (1 - ht) + 0.35 * flash(fr, EV.flow, {decay: 8});
      st.begin(); haze.begin();
      // the flood: every lane carries numbers into the die
      const fl = fed * (1 - 0.6 * win(fr, EV.stove, 10)); if (fl > 0 && fr < EV.dive) lanes.forEach((l, i) => { for (let q = 0; q < 2; q++) { const k = (l.ph + q * 0.5 + fr * l.sp) % 1; along(l.p, k, b); along(l.p, Math.max(0, k - 0.18), a); st.add(a, b, 0.045, [0.45, 1.9, 2.6], fl * (0.45 + 0.55 * rand(9, i)) * Math.min(1, (1 - k) * 6)); } });
      SLOTS.forEach((at, i) => { const e = fr - at; if (e < 0 || e > 9) return; const [x, z] = MEM[i]; for (let k = 0; k < 14; k++) { const an = rand(20 + i, k) * 6.28, r0 = 0.8 + 0.16 * e, r1 = r0 + 0.35; a.set(x + Math.cos(an) * r0, 0.16, z + Math.sin(an) * r0); b.set(x + Math.cos(an) * r1, 0.2, z + Math.sin(an) * r1); st.add(a, b, 0.02, [0.7, 1.2, 1.5], 0.9 * (1 - e / 9)); } });
      // heat rising off the bare die
      if (ht > 0.05 && fr < EV.contact + 6) for (let i = 0; i < 44; i++) { const per = 26 + 14 * rand(31, i), k = ((fr + 60 * rand(32, i)) % per) / per; a.set((rand(33, i) - 0.5) * 2.4, DIE_Y + 0.2 + k * 3.4, (rand(34, i) - 0.5) * 2.8); haze.add(a, 0.7 + 1.7 * k, [0.75, 0.22, 0.07], 0.13 * ht * Math.sin(k * 3.14) * (1 - win(fr, EV.contact - 4, 8)), i); }
      // the stove burner slides in beside it
      const bu = burnAt(fr); BU.group.visible = bu > 0.001; BU.group.position.set(lerp(12, 0, bu), 0.05, 9.2); BU.group.rotation.y = 0.6 * (1 - bu); BU.group.scale.setScalar(1.12); BU.light.intensity = 14 * bu;
      // the plate: falls, presses, boils
      const pd = move(fr, {start: EV.contact - 9, dur: 9, inP: 2.2, lock: {freq: 5, damp: 0.55}}), pr = kick(fr, EV.contact, {freq: 5, decay: 4}); VP.group.visible = inPlate; VP.group.position.y = DIE_Y + 9 * (1 - Math.min(1, pd)) + 0.10 * Math.max(0, pr); const boil = win(fr, EV.contact + 2, 16); VP.set(t, boil);
      if (boil > 0 && fr < EV.fins + 8) for (let i = 0; i < 40; i++) { const per = 20 + 10 * rand(41, i), k = ((fr + 50 * rand(42, i)) % per) / per, sd = rand(43, i) > 0.5 ? 1 : -1; a.set(sd * (0.2 + 3.4 * easeInOut(k) * rand(44, i)), DIE_Y + 0.32 + 0.52 * easeOut(Math.min(1, k * 1.7)), 1.4 - 2.4 * rand(45, i)); haze.add(a, 0.28 + 0.5 * k, [0.72, 0.80, 0.90], 0.075 * boil * Math.sin(k * 3.14), i); }
      // fins, then the frame with its fans
      const f1 = move(fr, {start: EV.fins - 1, dur: 9, inP: 2.2, lock: {freq: 5, damp: 0.6}}), f2 = move(fr, {start: EV.fans - 4, dur: 10, inP: 2.2, lock: {freq: 5, damp: 0.6}}); FI.visible = fr >= EV.fins - 1; FI.position.y = FIN_Y - 0.12 + 11 * (1 - f1); SH.group.visible = fr >= EV.fans - 4; SH.group.position.y = FIN_Y + 1.62 + 12 * (1 - f2);
      const e = Math.max(0, fr - EV.spin), turn = -(e < 24 ? (e * e) / 48 : e - 12) * 0.62; SH.set(turn, win(fr, EV.spin, 14));
      // air pulled down through the fans
      if (fr > EV.spin + 4) for (let i = 0; i < 90; i++) { const k = ((fr * (0.045 + 0.03 * rand(51, i)) + rand(52, i)) % 1), an = rand(53, i) * 6.28 + k * 2.2, r = (3.6 - 1.2 * k) * Math.sqrt(rand(54, i)), s = i % 2 ? 1 : -1, y0 = FIN_Y + 6.6 - 4.2 * k; a.set(Math.cos(an) * r, y0 + 0.55, s * 3.64 + Math.sin(an) * r); b.set(Math.cos(an + 0.10) * r, y0, s * 3.64 + Math.sin(an + 0.10) * r); st.add(a, b, 0.014, [0.35, 0.60, 0.80], 0.55 * Math.sin(k * 3.14) * win(fr, EV.spin + 4, 12)); }
      st.end(); haze.end();
      const fin = win(fr, EV.fins, 14), clos = win(fr, EV.dive, 12) * (1 - win(fr, EV.vapor, 10)); rig.fit(fr < EV.pack + 8 ? 14 : clos > 0.5 ? 4.5 : 11, fr < EV.pack + 8 ? V(0, 0, -5) : V(0, 1, 0)); rig.key.intensity = lerp(lerp(1.5, 2.3, win(fr, EV.pack, 14)), 1.15, Math.max(ht * (1 - fin), clos)) + 0.9 * fin; rig.rim.intensity = 2.4;
      face.position.copy(c.pos).add(a.set(3, 3, 0)); face.target.position.copy(c.look); face.target.updateMatrixWorld(); face.intensity = 0.35 + 1.9 * fin; void clamp01; void PLATE_H;
    },
    look: (fr): Look => { const c = pose(fr), d = c.pos.distanceTo(c.look), p = pose(fr - 1), z = p.pos.distanceTo(c.pos) / d, farShot = win(fr, EV.start + 9, 14) * (1 - win(fr, EV.pack, 12)); return {samples: z > 0.09 ? 4 : fr > EV.spin ? 4 : 2, shutter: 0.42, exposure: 1.05, bloom: 0.6, dof: {focus: lerp(d, 16, farShot), px: lerp(d < 8 ? 15 : 9, 6, farShot), range: d < 8 ? 1.4 : 1.0}, ao: {radius: 0.55, strength: 0.75}, vignette: 0.36}; },
  };
};
