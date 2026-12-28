// Act 5: the twist. The sum that colours one pixel is the sum that makes a machine talk, so 100,000 of these cards now
// stand in one building; from above, the building turns back into pixels, and the last pixel pulls out into the eye.
import * as T from 'three';
import {ACTS, cue, f, TOTAL} from '../lib.ts';
import type {BuildAct, Look} from '../kit/film-renderer.ts';
import {C, beam, darkFog, lightRig} from '../kit/studio.ts';
import {clamp01, easeInOut, easeOut, flash, lerp, rand, ramp, spring, win} from '../kit/motion/time.ts';
import {aim, rig as camRig, swing} from '../kit/motion/camera.ts';
import {puffs} from '../kit/motion/fx.ts';
import {numberTex, panes, plaques} from '../models/core.ts';
import {hall, HALL_X, HALL_Z, rackX, rackZ, RH, sign, wordPane} from '../models/hall.ts';
import {dive, eyeWorld, heroLevel, hookLook, place} from './hook.ts';

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
export const EV = (() => {
  const start = f(ACTS.world[0]);
  return {start, sum: f(cue('the math')) - 4, color: f(cue('colors a pixel')) + 6, grow: f(cue('is the same')) + 2, ai: f(cue('runs AI')) - 4, hall: f(cue('so now they')) - 3, whole: f(cue('in a single')) + 4, all: f(cue('all that', 1)) - 1, roofs: f(cue('all that', 1)) + 2, cut: f(cue('built to color')) + 14, pull: f(cue('one tiny')) + 5, end: TOTAL};
})();
export const WORDS_OUT = ['Hi!', 'How', 'can', 'I', 'help', '?'];
export const TALK = WORDS_OUT.map((_, i) => EV.ai + 1 + i * 4);

export const world: BuildAct = (ctx) => {
  const cam = ctx.camera, scene = new T.Scene(); darkFog(scene, 16, 60, 0x05070d); const rig = lightRig(scene, {size: 7, key: 2.2, rim: 2.6});
  // --- the sum. Plaques lie flat by default, so the wall of numbers is a group stood upright.
  const wallG = new T.Group(); wallG.rotation.x = Math.PI / 2; scene.add(wallG); const PL = plaques(2200, numberTex(), 1.0), PN = panes(4, 1.5); wallG.add(PL.mesh, PN.mesh);
  const X = sign('×'), E = sign('='), talk = WORDS_OUT.map((w) => wordPane(w, w.length > 2 ? 1.7 : 1.05)); scene.add(X, E, ...talk.map((t) => t.mesh)); const pl = new T.PointLight(0xffa040, 0, 9, 1.4), bl = new T.PointLight(C.data, 14, 14, 1.4); bl.position.set(-6, 9, 5); scene.add(pl, bl);
  const back = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshPhysicalMaterial({color: 0x10151f, roughness: 0.5, metalness: 0.4, envMapIntensity: 0.35})); back.position.z = -0.6; back.receiveShadow = true; scene.add(back); const sumSet = [wallG, X, E, back, ...talk.map((t) => t.mesh)];
  const G = 1.12, GY = 0.74, a = V(0, 0, 0), gold = new T.Color(1.2, 0.55, 0.15), white = new T.Color(1, 0.95, 0.88), col = new T.Color();
  // --- the hall
  const hs = new T.Scene(); darkFog(hs, 30, 150, 0x070a12); const hr = lightRig(hs, {size: 40, key: 1.5, rim: 1.6}), H = hall(), hz = puffs(40, {blend: 'add', soft: 1}); hs.add(H.group, hz.mesh); hs.environment = ctx.env; const strips = [-1, 0, 1].map((s) => { const l = new T.DirectionalLight(0x9fc4ff, 0.35); l.position.set(s, 1.5, 0.4); hs.add(l); return l; }); void strips; void beam;
  // --- the eye
  const W = eyeWorld(ctx); W.scene.environment = ctx.env;
  const soft = ramp({peak: 0.45, inP: 2, outP: 2.5}), lin = (t: number) => t;
  const sumCam = camRig([
    {at: EV.start - 1, pos: V(-3.2, 3.6, 5.2), look: V(-0.4, 1.7, 0), mm: 42}, {at: EV.sum + 6, pos: V(-1.6, 1.5, 13.6), look: V(0.25, -0.25, 0), mm: 42, ease: soft}, {at: EV.grow, pos: V(1.3, 0.9, 12.8), look: V(0.25, -0.3, 0), mm: 42, ease: lin},
    {at: EV.ai + 2, pos: V(2.4, 1.6, 17.0), look: V(0.2, 0.2, 0), mm: 42, ease: soft}, {at: EV.hall + 1, pos: V(1.3, 1.2, 15.6), look: V(0.2, 0.2, 0), mm: 42, ease: lin},
  ]);
  const ax = (rackX(13) + rackX(14)) / 2, TOP = V(rackX(13), 0, rackZ(28) );
  const hallCam = camRig([
    {at: EV.hall, pos: V(ax, 1.25, 6), look: V(ax, 1.35, -14), mm: 24}, {at: EV.hall + 30, pos: V(ax + 0.1, 1.5, 21), look: V(ax, 1.4, -10), mm: 24, ease: lin}, {at: EV.whole + 4, pos: V(16, 78, 84), look: V(0, 0, 4), mm: 34, ease: ramp({peak: 0.55, inP: 2.6, outP: 2.4})}, {at: EV.all, pos: V(9, 80, 76), look: V(0, 0, 3), mm: 34, ease: lin},
    {at: EV.all + 24, pos: V(TOP.x, 58, TOP.z + 9), look: TOP.clone(), mm: 34, ease: soft}, {at: EV.cut + 1, pos: V(TOP.x, 11.5, TOP.z + 2.0), look: TOP.clone().setY(RH), mm: 34, ease: ramp({peak: 0.8, inP: 2.2, outP: 1.3})},
  ]);
  const pull = (fr: number) => 1 - ramp({peak: 0.40, inP: 2.2, outP: 3.0})(win(fr, EV.pull, EV.end - EV.pull)); // 1 = one pixel, 0 = the first frame of the film
  const eyeCam = (fr: number) => { const c = dive(pull(fr)); c.pos.sub(c.look).multiplyScalar(1 + 0.45 * (1 - easeOut(win(fr, EV.cut, 14)))).add(c.look); c.dist = c.pos.distanceTo(c.look); return c; };
  let cur = scene;
  return {
    get scene() { return cur; },
    update: (fr) => {
      if (fr >= EV.cut - 0.5) { // one pixel, and out into the eye of frame 0
        cur = W.scene; const c = eyeCam(fr); place(cam, c); W.big(0, c.dist); const k = win(fr, EV.cut + 2, 9) * clamp01((pull(fr) - 0.80) / 0.2); W.S.u.dim.value = lerp(1, 0.12, k); W.S.u.power.value = 1; if (c.dist < 60) W.L.set((x, y) => heroLevel(k)(x, y) * (x === 0 && y === 0 ? 1.1 + 1.2 * flash(fr, EV.cut + 8, {decay: 6}) : 1)); return;
      }
      if (fr >= EV.hall - 0.5) {
        cur = hs; const c = hallCam(fr), d = c.pos.distanceTo(c.look); aim(cam, c); cam.near = d > 40 ? 2 : 0.15; cam.far = 260; cam.updateProjectionMatrix(); const fg = hs.fog as T.Fog; fg.near = d > 40 ? 90 : 14; fg.far = d > 40 ? 260 : 70; const rf = easeInOut(win(fr, EV.roofs, 26)); H.set(rf * 1.1, fr); H.led.emissiveIntensity = 3.6 * (1 - 0.7 * rf); hr.fit(d > 40 ? 52 : 14, d > 40 ? V(0, 0, 0) : V(ax, 0, c.pos.z - 8)); hr.key.intensity = 2.4 * (1 - 0.75 * rf); hr.rim.intensity = 1.6 * (1 - 0.7 * rf);
        hz.begin(); for (let i = 0; i < 34; i++) { a.set(ax + (rand(3, i) - 0.5) * 1.2, 0.4 + 2.2 * rand(4, i), -20 + 42 * rand(5, i)); hz.add(a, 0.5 + rand(6, i), [0.10, 0.22, 0.32], 0.10 * (d < 40 ? 1 : 0), i); } hz.end(); return;
      }
      cur = scene; const c = swing(sumCam(fr), 1.2 * Math.sin(fr * 0.06)); aim(cam, c); cam.near = 0.2; cam.far = 90; cam.updateProjectionMatrix(); for (const o of sumSet) o.visible = true;
      // [4 x 4 numbers] x [4 numbers] = one colour. In the upright group: x right, z = -up, y toward the camera.
      const gr = easeInOut(win(fr, EV.grow, EV.ai - EV.grow + 4)), reach = gr * 17; PL.begin(); PN.begin(); let n = 0; const sweep = (fr - EV.sum - 6) / 3.4;
      const put = (x: number, y: number, k: number, pw: number, pop: number, z = 0) => { if (pop <= 0.01) return; PL.add(a.set(x, z + 0.55 * (1 - Math.min(1, pop)), -y), k, pw, C.data, Math.max(0.01, pop)); };
      for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) { const pop = spring(fr - EV.start - 2 - (r + q) * 1.1, {freq: 3, damp: 0.6}), hot = Math.exp(-(((sweep - r * 1.0 - q * 0.25) / 0.55) ** 2)) * (fr > EV.sum ? 1 : 0), live = gr > 0 ? 0.5 + 0.9 * Math.max(0, Math.sin(fr * 0.5 - r - q)) : 0; put((q - 2.15) * G + 0.1, 3.0 - r * GY, n++, 0.75 + 2.2 * hot + live, pop, 0.16 * hot); }
      for (let r = 0; r < 4; r++) { const pop = spring(fr - EV.start - 8 - r * 1.2, {freq: 3, damp: 0.6}), hot = Math.exp(-(((sweep - r * 0.25) % 1.0) ** 2) * 3) * (fr > EV.sum && sweep < 4.5 ? 1 : 0); put(2.62, 3.0 - r * GY, 20 + r, 0.75 + 1.6 * hot, pop * (1 - 0.0 * gr)); }
      // the same sum, larger: the wall fills with numbers
      if (gr > 0) for (let i = -13; i <= 13; i++) for (let j = -18; j <= 18; j++) { const x = i * G + 0.1 - 0.15 * G, y = 3.0 - GY * (j + 8), inA = i >= -2 && i <= 3 && y < 3.3 && y > -2.9, dd = Math.hypot(i * 1.05, j * 0.62); if (inA || dd > reach || (y <= -2.6 && y > -5.6 && Math.abs(i) < 4)) continue; const w = clamp01((reach - dd) / 2), sh = 0.30 + 0.9 * Math.max(0, Math.sin(dd * 0.9 - fr * 0.42)) ** 4; put(x, y, (i + 40) * 7 + j + 90, sh * w, w, -0.25); }
      const born = win(fr, EV.color - 5, 7), big = easeOut(born), shift = easeInOut(win(fr, EV.ai - 3, 8)); if (born > 0) { col.copy(gold).lerp(white, shift); PN.add(a.set(0.1, 0.25 + 0.5 * flash(fr, EV.color, {decay: 5}), 1.35), col, 1.15 * big * (1 - shift), big * (1 - shift)); }
      X.position.set(2.0 - 0.02, 1.9, 0.1); X.scale.setScalar(0.72 * spring(fr - EV.start - 7, {freq: 3, damp: 0.6})); E.position.set(0.1, -0.12, 0.1); E.scale.setScalar(0.9 * spring(fr - EV.sum, {freq: 3, damp: 0.6})); PL.end(); PN.end();
      // and out comes a sentence
      const pos: [number, number][] = [[-1.55, -1.25], [0.35, -1.25], [2.15, -1.25], [-1.55, -2.3], [-0.0, -2.3], [1.55, -2.3]]; talk.forEach((t, i) => { const k = spring(fr - TALK[i], {freq: 3.2, damp: 0.55}); t.mesh.visible = fr >= TALK[i]; t.mesh.position.set(pos[i][0], pos[i][1], 0.55 + 1.2 * (1 - Math.min(1, k))); t.mesh.scale.setScalar(Math.max(0.01, k)); t.mesh.rotation.x = -0.5 * (1 - Math.min(1, k)); t.mat.emissiveIntensity = 0.85 + 2.2 * flash(fr, TALK[i], {decay: 4}); });
      pl.position.set(0.1, -4.6, 2.2); pl.color.setHex(shift > 0.5 ? 0xfff0dc : 0xffa040); pl.intensity = 22 * big; rig.fit(9, V(0, 0.5, 0)); rig.key.intensity = 1.6;
    },
    look: (fr): Look => {
      if (fr >= EV.cut - 0.5) { const c = eyeCam(fr); return hookLook(c, Math.abs(Math.log(eyeCam(Math.min(EV.end, fr + 0.5)).dist / eyeCam(Math.max(EV.cut, fr - 0.5)).dist))); }
      const r = fr >= EV.hall - 0.5 ? hallCam : sumCam, c = r(fr), d = c.pos.distanceTo(c.look), z = r(Math.max(fr - 1, fr >= EV.hall - 0.5 ? EV.hall : 0)).pos.distanceTo(c.pos) / d;
      return {samples: z > 0.08 ? 4 : 2, shutter: 0.42, exposure: 1.05, bloom: 0.6, dof: fr >= EV.hall - 0.5 ? {focus: d > 30 ? d : 9, px: d > 30 ? 3 : 7, range: 0.7} : {focus: d, px: 9, range: 1.0}, ao: {radius: d > 40 ? 1.2 : 0.4, strength: 0.7}, vignette: 0.36};
    },
  };
};
void HALL_X; void HALL_Z;
