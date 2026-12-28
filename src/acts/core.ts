// Act 2: one tiny calculator. Two numbers in, one colour out. But the screen is enormous and wants redrawing 120
// times a second; so it runs faster; but past about 6 GHz it cooks itself.
import * as T from 'three';
import {ACTS, cue, cueEnd, f} from '../lib.ts';
import type {BuildAct, Look} from '../kit/film-renderer.ts';
import {C, darkFog, glow, hdr, lightRig} from '../kit/studio.ts';
import {clamp01, easeInOut, easeOut, flash, kick, lerp, rand, ramp, win} from '../kit/motion/time.ts';
import {aim, orbit, rig as camRig, shake, type CamPose} from '../kit/motion/camera.ts';
import {burst, heat as heatRgb} from '../kit/motion/physics.ts';
import {puffs, streaks} from '../kit/motion/fx.ts';
import {core, numberTex, panes, plaques, silicon} from '../models/core.ts';
import {picture} from '../models/picture.ts';
import {wall, WALL_W, WP} from '../models/wall.ts';

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
export const EV = (() => {
  const start = f(ACTS.core[0]), end = f(ACTS.core[1]), out = f(cue('a color')) + 1;
  return {start, end, in: f(cue('numbers go')) - 9, press: out - 1, out, name: f(cue("that's a core")), wall: f(cue('but a 4K')) - 1, whole: f(cue('8 million')) + 6, many: f(cue('120 times')) - 2, crank: f(cue('so you crank')) - 1, six: f(cue('much past')), cook: f(cue('it cooks')), boom: f(cue('itself')) + 2};
})();
// every time the press comes down: slow at first, then faster and faster until it burns
export const SLAMS: number[] = []; { SLAMS.push(EV.press, EV.press + 21, EV.wall - 6); let t = EV.crank + 2, d = 11; while (t < EV.boom) { SLAMS.push(t); t += d; d = Math.max(1.6, d * 0.83); } }
const pressAt = (fr: number) => { let k = 0; for (const s of SLAMS) { const d = fr - s; if (d > -4 && d < 9) k = Math.max(k, d < 0 ? (1 + d / 4) ** 3 : Math.exp(-d / 2.2)); } return k; };
export const speed = (fr: number) => (fr < EV.crank ? 1 : lerp(1, 6.4, win(fr, EV.crank + 2, EV.cook - EV.crank))); // GHz, for the label

export const coreAct: BuildAct = ({gl, camera}) => {
  const scene = new T.Scene(); darkFog(scene, 14, 60, 0x05070d); const rig = lightRig(scene, {size: 3.4, key: 2.6, rim: 3});
  const pic = picture(gl), num = numberTex(), K = core(), PL = plaques(60, num), PN = panes(140), floor = silicon(70); scene.add(K.group, PL.mesh, PN.mesh, floor);
  const W = wall(pic); scene.add(W.group); const st = streaks(900), smoke = puffs(90, {blend: 'normal', soft: 1, smoke: 0.75}); scene.add(st.mesh, smoke.mesh);
  const lamp = new T.PointLight(0xffb870, 0, 7, 1.5), blue = new T.PointLight(C.data, 0, 5, 1.6), here = glow(0xffb870, 1); blue.position.set(0, 1.0, -1.6); scene.add(lamp, blue, here);
  const spark = burst({n: 170, seed: 5, at: EV.boom, spread: 7, origin: V(0, 0.9, 0), dir: V(0, 1, 0.4), cone: 1.35, speed: [3, 13], gravity: 15, drag: 1.0, floor: 0.02, bounce: 0.45, life: [0.3, 0.9], sizes: [0.4, 1]});
  const gold = new T.Color(1.15, 0.50, 0.13), col = new T.Color(), a = V(0, 0, 0), b = V(0, 0, 0), L = Math.log;
  const near = camRig([
    {at: EV.start, pos: orbit(V(0, 0.8, 0), 4.6, 1.3, -20), look: V(0, 0.85, 0), mm: 50}, {at: EV.start + 26, pos: orbit(V(0, 0.8, 0), 4.7, 2.0, -62), look: V(0, 0.8, -0.1), mm: 50, ease: (t) => t}, {at: EV.in + 1, pos: orbit(V(0, 0.8, 0), 4.8, 2.9, -146), look: V(0, 0.75, -0.9), mm: 50, ease: ramp({peak: 0.5, inP: 2, outP: 2.2})},
    {at: EV.press - 5, pos: orbit(V(0, 0.8, 0), 4.3, 2.5, -128), look: V(0, 0.75, -0.5), mm: 50, ease: (t) => t}, {at: EV.press + 5, pos: orbit(V(0, 0.8, 0), 4.6, 1.7, -40), look: V(0, 0.72, 0.1), mm: 50, ease: ramp({peak: 0.5, inP: 2, outP: 2})}, {at: EV.out + 16, pos: orbit(V(0, 0.8, 0), 4.5, 1.0, 12), look: V(0, 0.8, 0.5), mm: 50}, {at: EV.wall, pos: orbit(V(0, 0.8, 0), 4.9, 0.8, 24), look: V(0, 0.9, 0.3), mm: 50, ease: (t) => t},
  ]);
  const hot = camRig([
    {at: EV.crank - 2, pos: orbit(V(0, 0.8, 0), 6.4, 1.6, 30), look: V(0, 0.8, 0.2), mm: 50}, {at: EV.six, pos: orbit(V(0, 0.8, 0), 4.6, 1.1, 8), look: V(0, 0.8, 0.2), mm: 50}, {at: EV.boom - 1, pos: orbit(V(0, 0.8, 0), 4.0, 0.9, -12), look: V(0, 0.85, 0.05), mm: 50, ease: (t) => t}, {at: EV.boom + 9, pos: orbit(V(0, 0.8, 0), 5.6, 1.5, -22), look: V(0, 0.9, 0), mm: 50, ease: easeOut}, {at: EV.end + 2, pos: orbit(V(0, 0.8, 0), 5.8, 1.5, -28), look: V(0, 0.9, 0), mm: 50, ease: (t) => t},
  ]);
  // from the core to the whole screen: one pull back over three powers of ten, and in again
  const D0 = 5.0, D1 = 6300, WC = V(0, W.height * 0.5, W.z);
  const pull = (fr: number) => ramp({peak: 0.42, inP: 2.2, outP: 2.8})(win(fr, EV.wall, EV.whole - EV.wall + 14)) * (1 - ramp({peak: 0.6, inP: 2.4, outP: 2.6})(win(fr, EV.crank - 13, 14)));
  const pose = (fr: number): CamPose => {
    const p = pull(fr); if (p <= 0.0001) return fr < EV.crank - 2 ? near(fr) : hot(fr);
    const base = fr < EV.whole + 20 ? near(EV.wall) : hot(EV.crank - 2), d = Math.exp(lerp(L(D0), L(D1), p)), s = Math.pow(d / D1, 0.86), look = base.look.clone().lerp(WC.clone().add(V(lerp(0, 330, win(fr, EV.many, 20)), -160, 0)), s);
    const dir0 = base.pos.clone().sub(base.look).normalize(), dir1 = orbit(V(0, 0, 0), 1, 0.20, lerp(24, 47, easeInOut(win(fr, EV.many - 4, 30)))).normalize(); return {look, pos: look.clone().add(dir0.lerp(dir1, easeInOut(p)).normalize().multiplyScalar(d)), mm: 50, roll: 0};
  };
  const hits = [...SLAMS.map((at, i) => ({at, amp: i < 3 ? 0.35 : 0.3, len: 5})), {at: EV.boom, amp: 1.3, len: 14}];
  return {
    scene,
    update: (fr) => {
      const c = pose(fr), far = pull(fr) > 0.02, d = c.pos.distanceTo(c.look); aim(camera, c, far ? undefined : shake(fr, hits, {move: 0.8})); camera.near = Math.max(0.1, d * 0.02); camera.far = far ? d * 6 + 200 : 160; camera.updateProjectionMatrix();
      const fog = scene.fog as T.Fog; fog.near = far ? Math.max(14, d * 1.0) : 14; fog.far = far ? Math.max(60, d * 4) : 60; floor.visible = K.group.visible = d < 260;
      st.begin(); smoke.begin(); PL.begin(); PN.begin();
      const pr = pressAt(fr), dead = win(fr, EV.boom, 6), ht = fr < EV.crank ? 0 : Math.pow(win(fr, EV.crank + 8, EV.boom - EV.crank - 8), 2.0) * (1 - 0.93 * win(fr, EV.boom + 3, 18)) + 0.6 * flash(fr, EV.boom, {decay: 4});
      K.set(dead > 0 ? 0.75 : pr, pr, ht); K.group.position.set(ht * 0.03 * Math.sin(fr * 5.1), 0, ht * 0.03 * Math.sin(fr * 4.3)); K.head.rotation.z = -0.20 * easeOut(dead); K.head.position.x = 0.10 * easeOut(dead);
      for (const m of [K.mats.body, K.mats.steel, K.mats.copper, K.mats.head]) { m.userData.c ??= m.color.clone(); m.color.copy(m.userData.c).multiplyScalar(1 - 0.82 * dead); m.userData.r ??= m.roughness; m.roughness = lerp(m.userData.r, 0.85, dead); }
      if (dead > 0.5) K.mats.lens.emissiveIntensity = 0;
      // numbers in, colours out: every slam eats the pair before it and throws one pane out of the front
      const reveal = fr >= EV.in;
      SLAMS.forEach((s, i) => {
        const lead = i === 0 ? EV.press - EV.in : Math.min(16, i < SLAMS.length - 1 ? 16 : 16), t = 1 - (s - fr) / lead;
        if (reveal && t > -0.6 && t < 1 && dead === 0) for (const sd of [-1, 1]) { const q = t < 0 ? 0 : i === 0 ? easeInOut(t) : t; a.set(sd * 0.35, 0.655, lerp(-3.4, -0.42, q)); if (a.z < -1.1) a.y += 0; PL.add(a, i * 2 + (sd > 0 ? 1 : 0) + 3, 1.15 * clamp01((t + 0.6) * 3), C.data, 1.12, 0, i === 0 ? Math.PI : 0); }
        const e = fr - s; if (e < 0) return; const big = i === 0;
        if (big && fr < EV.wall + 12) { // the first one is held up to the camera
          const o = easeOut(win(e, 0, 9)), u = easeInOut(win(e, 7, 12)); a.set(0, lerp(0.30, 1.02, u), lerp(0.1, 1.05, o) + 0.25 * u); PN.add(a, gold, 1.0, 1 + 0.25 * u, new T.Euler(1.25 * u, 0.3 * u, 0)); lamp.position.copy(a).add(b.set(0, 0.35, 0.3)); }
        else { const life = i < 3 ? 26 : 20; if (e < life && fr < EV.boom + 14) { const v = i < 3 ? 0.16 : 0.24; pic.at(0.30 + 0.4 * rand(31, i), 0.35 + 0.5 * rand(32, i), col); const m = Math.max(col.r, col.g, col.b); col.multiplyScalar(1 / Math.max(0.12, m)); col.r **= 1.7; col.g **= 1.7; col.b **= 1.7; a.set((rand(33, i) > 0.5 ? 1 : -1) * (0.05 + 0.10 * rand(35, i)) * e, 0.30 + 0.02 * e + 0.009 * e * e, 0.2 + v * 0.62 * e); PN.add(a, col, 0.8, 0.72 - 0.4 * win(e, life - 6, 6), new T.Euler(e * 0.22, e * 0.1 * (rand(34, i) - 0.5), 0)); } }
      });
      if (fr < EV.in + 30 && !reveal) { /* the chutes wait, empty */ }
      lamp.intensity = (fr >= EV.out ? 5 * win(fr, EV.out, 5) : 0) * (fr < EV.wall + 10 ? 1 : 0) + (ht > 0.05 ? 16 * ht : 0); if (ht > 0.05) { lamp.position.set(0, 1.2, 0.9); lamp.color.setHex(0xff6a24); } else lamp.color.setHex(0xffb870);
      blue.intensity = reveal ? 2.2 * (1 - dead) : 0.6;
      // the screen it has to fill
      W.group.visible = pull(fr) > 0.004; if (W.group.visible) { const n = Math.floor(win(fr, EV.many, EV.crank - EV.many - 12) * 120); W.set({count: Math.max(1, n), lit: 3, time: fr, power: clamp01(pull(fr) * 6), px: d}); here.visible = d > 30; here.position.set(0, WP * 0.5, W.z + 1); here.scale.setScalar(d * 0.05 * (1 + 0.25 * Math.sin(fr * 0.7))); here.material.color.copy(hdr(0xffb870, 1.6)); } else here.visible = false;
      // burning up
      if (fr >= EV.six - 6) for (let i = 0; i < 46; i++) { const t0 = EV.six + i * 1.1, k = (fr - t0) / 22; if (k <= 0 || k >= 1) continue; const q = fr > EV.boom ? 1.5 : 0.7; a.set((rand(41, i) - 0.5) * 1.3, 1.0 + k * 2.6 * q, (rand(42, i) - 0.5) * 0.8); smoke.add(a, (0.5 + 1.5 * k) * q, ht > 0.3 ? [0.32, 0.17, 0.10] : [0.13, 0.13, 0.15], 0.30 * Math.sin(k * 3.14), i); }
      if (fr >= EV.boom) for (let i = 0; i < spark.n; i++) { const q = spark.at(fr, i, a); if (q < 0) continue; spark.tail(fr, i, 0.9, b); const h = heatRgb(q * 0.8); st.add(a, b, 0.012 + 0.014 * spark.size[i], [h[0] * 1.6, h[1] * 1.6, h[2] * 1.6], 1 - q * 0.7); }
      SLAMS.forEach((s, i) => { const e = fr - s; if (e < 0 || e > 6 || far) return; for (let k = 0; k < 10; k++) { const an = rand(51 + i, k) * 6.28, r0 = 0.5 + 0.10 * e, r1 = r0 + 0.16; a.set(Math.cos(an) * r0, 0.70, -0.22 + Math.sin(an) * r0 * 0.5); b.set(Math.cos(an) * r1, 0.72, -0.22 + Math.sin(an) * r1 * 0.5); st.add(a, b, 0.012, [0.5, 1.6, 2.0], 0.8 * (1 - e / 6)); } });
      st.end(); smoke.end(); PL.end(); PN.end();
      rig.key.intensity = 2.6 * (1 - 0.35 * ht); rig.fit(3.4, V(0, 0.5, 0));
    },
    look: (fr): Look => { const c = pose(fr), d = c.pos.distanceTo(c.look), p = pose(fr - 1), z = Math.abs(L(p.pos.distanceTo(p.look) / d)), far = d > 30; return {samples: z > 0.12 ? 5 : fr > EV.crank ? 3 : 2, shutter: 0.4, exposure: 1.05, bloom: 0.6, dof: {focus: d, px: far ? 5 : 15, range: far ? 0.7 : 1.5}, ao: far ? null : {radius: 0.35, strength: 0.75}, vignette: 0.38}; },
  };
};
export const coreEnd = cueEnd;
