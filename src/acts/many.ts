// Act 3: not one genius but 21,760 simple cores, and together they paint the picture. But nobody can write 21,760
// orders; so one boss shouts one order, and 32 cores do the same thing at the same moment.
import * as T from 'three';
import {ACTS, cue, f} from '../lib.ts';
import type {BuildAct, Look} from '../kit/film-renderer.ts';
import {C, darkFog, lightRig} from '../kit/studio.ts';
import {clamp01, easeInOut, easeOut, flash, lerp, rand, ramp, spring, win} from '../kit/motion/time.ts';
import {aim, orbit, rig as camRig, shake, type CamPose} from '../kit/motion/camera.ts';
import {ring} from '../kit/motion/fx.ts';
import {core, numberTex, panes, plaques, silicon} from '../models/core.ts';
import {type Cell, cellX, cellZ, field, FIELD_C, HX, HZ} from '../models/field.ts';
import {boss, orderTex} from '../models/boss.ts';
import {picture} from '../models/picture.ts';

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
export const EV = (() => {
  const start = f(ACTS.many[0]), end = f(ACTS.many[1]), at = f(cue('at once'));
  return {start, end, drop: start + 5, grow: f(cue('build 21,000')) - 1, full: f(cue('simple ones')) + 8, gpu: f(cue("that's a GPU")) + 2, orders: f(cue('but 21,000')) - 1, rain: f(cue('workers')), boss: f(cue('so one boss')) - 2, shout: f(cue('shouts')) + 2, sync: f(cue('and 32')), at, starve: f(cue('but now'))};
})();
export const BEATS = [EV.sync + 8, EV.sync + 22, EV.sync + 36, EV.at + 3]; // 32 presses, one sound
// the 32: four across, eight deep, the hero among them
export const in32 = (c: Cell) => c.i >= HX && c.i <= HX + 3 && c.j >= HZ - 4 && c.j <= HZ + 3;
export const G32 = V((cellX(HX) + cellX(HX + 3)) / 2, 0, (cellZ(HZ - 4) + cellZ(HZ + 3)) / 2), BOSS_Z = cellZ(HZ - 4) - 3.4;

export const many: BuildAct = ({gl, camera}) => {
  const scene = new T.Scene(); darkFog(scene, 60, 200, 0x05070d); const rig = lightRig(scene, {size: 14, key: 2.4, rim: 2.2});
  const pic = picture(gl), F = field(pic), H = core(), B = boss(), slips = plaques(420, orderTex(), 1.0), nums = plaques(80, numberTex()), res = panes(64, 0.62), floor = silicon(620, -0.01); scene.add(F.group, H.group, B.group, slips.mesh, nums.mesh, res.mesh, floor);
  B.group.position.set(G32.x, 0, BOSS_Z); const yl = new T.PointLight(C.order, 0, 26, 1.3); yl.position.set(G32.x, 5, BOSS_Z + 3); scene.add(yl);
  const waves = [0, 1, 2].map(() => { const r = ring({color: new T.Color(C.order), fill: 0.05}); r.face(V(0, 1, 0)); scene.add(r.mesh); return r; }); const a = V(0, 0, 0), L = Math.log;
  const nearR = camRig([
    {at: EV.start, pos: orbit(V(0, 0.8, 0), 6.2, 1.8, -28), look: V(0, 1.0, 0), mm: 50}, {at: EV.grow, pos: orbit(V(0, 0.8, 0), 6.6, 2.4, -18), look: V(0, 0.8, 0), mm: 50, ease: (t) => t},
  ]);
  const TOP = V(FIELD_C.x, 0, FIELD_C.z + 6), R1 = 780;
  const low = camRig([
    {at: EV.orders, pos: V(30, 96, 150), look: V(4, 0, 0), mm: 40}, {at: EV.rain + 10, pos: V(9, 9.5, 27), look: V(0, 2.0, -4), mm: 40, ease: ramp({peak: 0.5, inP: 2.2, outP: 2.6})}, {at: EV.boss, pos: V(6.5, 8.2, 22), look: V(-0.4, 2.0, -6), mm: 40, ease: (t) => t},
    {at: EV.shout, pos: V(G32.x + 3.0, 8.0, 13.5), look: V(G32.x, 1.5, BOSS_Z + 3.2), mm: 40, ease: ramp({peak: 0.45, inP: 2, outP: 2.4})}, {at: EV.sync + 6, pos: V(G32.x + 5.4, 12.5, 19), look: V(G32.x, 2.3, -2.6), mm: 40, ease: ramp({peak: 0.45, inP: 2, outP: 2.4})}, {at: EV.starve, pos: V(G32.x - 3.4, 13.2, 19.5), look: V(G32.x, 2.3, -2.6), mm: 40, ease: (t) => t}, {at: EV.starve + 16, pos: V(G32.x - 2.0, 4.2, 9.6), look: V(G32.x + 0.2, 0.9, 0.5), mm: 40, ease: ramp({peak: 0.45, inP: 2, outP: 2.4})}, {at: EV.end + 2, pos: V(G32.x - 1.4, 3.9, 9.2), look: V(G32.x + 0.2, 0.9, 0.5), mm: 40, ease: (t) => t},
  ]);
  const pose = (fr: number): CamPose => {
    if (fr >= EV.orders) { const k = easeInOut(win(fr, EV.orders, 8)), p = low(fr); if (k < 1) { const q = big(fr); p.pos.lerpVectors(q.pos, p.pos, k); p.look.lerpVectors(q.look, p.look, k); p.mm = lerp(q.mm, p.mm, k); } return p; }
    return fr < EV.grow ? nearR(fr) : big(fr);
  };
  const big = (fr: number): CamPose => {
    const b = nearR(EV.grow), k = ramp({peak: 0.5, inP: 2.2, outP: 2.6})(win(fr, EV.grow, EV.gpu - EV.grow + 4)), d0 = b.pos.distanceTo(b.look), d = Math.exp(lerp(L(d0), L(R1), k)), s = Math.pow(d / R1, 0.9), look = b.look.clone().lerp(TOP, s);
    const el = lerp(20, 66, easeInOut(k)) + 3 * win(fr, EV.gpu, 30), az = lerp(-18, 8, k) - 10 * win(fr, EV.gpu - 10, 60), e = (el * Math.PI) / 180, z = (az * Math.PI) / 180;
    return {look, pos: V(Math.sin(z) * Math.cos(e), Math.sin(e), Math.cos(z) * Math.cos(e)).multiplyScalar(d * (1 - 0.05 * win(fr, EV.gpu, 40))).add(look), mm: 50, roll: 0};
  };
  const hits = [{at: EV.drop + 4, amp: 0.9, len: 9}, ...BEATS.map((at) => ({at, amp: 0.7, len: 8}))];
  const beat = (fr: number) => { let k = 0; for (const s of BEATS) { const d = fr - s; if (d > -4 && d < 10) k = Math.max(k, d < 0 ? (1 + d / 4) ** 3 : Math.exp(-d / 2.4)); } return k; };
  return {
    scene,
    update: (fr) => {
      const c = pose(fr), d = c.pos.distanceTo(c.look), up = fr >= EV.grow; aim(camera, c, shake(fr, hits, {move: 1})); camera.near = Math.max(0.15, d * 0.03); camera.far = Math.max(240, d * 3); camera.updateProjectionMatrix();
      const fog = scene.fog as T.Fog; fog.near = Math.max(34, d * 1.3); fog.far = Math.max(130, d * 4);
      // a fresh, plain core drops where the burnt one stood
      const fall = ramp({peak: 0.999, inP: 2, outP: 1})(win(fr, EV.start - 1, EV.drop + 4 - EV.start)), sq = Math.exp(-Math.max(0, fr - EV.drop - 4) / 2.5) * (fr >= EV.drop + 4 ? 1 : 0); H.group.visible = !up || fr < EV.grow + 1; H.group.position.y = 5.5 * (1 - fall); H.group.scale.set(1 + 0.08 * sq, 1 - 0.16 * sq, 1 + 0.08 * sq);
      const idle = (t: number) => Math.max(0, Math.sin(t)) ** 12; H.set(fr > EV.drop + 12 ? idle(fr * 0.42) : 0, fr > EV.drop + 12 ? idle(fr * 0.42) : 0);
      const front = Math.pow(win(fr, EV.grow, EV.full - EV.grow), 2.1) * 290, sync = fr >= EV.boss, sb = beat(fr), dim = easeInOut(win(fr, EV.boss, 10)), lit = win(fr, EV.gpu - 6, 6), fade = 1 - win(fr, EV.orders, 12);
      const hungry = (q: Cell) => win(fr, EV.starve + 2 + 22 * F.wob(q), 4);
      const chaos = (q: Cell) => idle(fr * (0.35 + 0.3 * F.wob(q)) + F.wob(q) * 40), hush = 1 - win(fr, EV.shout - 6, 5);
      F.group.visible = fr > EV.start + 14 || up; F.set({
        flat: d > 170,
        up: (q) => (!up ? 0 : q.r === 0 ? 1 : clamp01((front - q.r) / 4) <= 0 ? 0 : front - q.r > 60 ? 1 : spring((front - q.r) * (0.9 - 0.75 * win(fr, EV.grow, EV.full - EV.grow)) , {freq: 2.6, damp: 0.5})),
        press: (q) => (fr >= EV.starve ? 0 : sync && in32(q) ? Math.max(chaos(q) * hush, sb) : chaos(q) * (1 - 0.85 * dim)),
        light: (q) => { const p = sync && in32(q) ? Math.max(chaos(q) * hush, sb) : chaos(q) * (1 - 0.85 * dim); const g32 = in32(q) ? win(fr, EV.shout, 4) : 0, k = (0.35 + 4 * p) * (in32(q) ? 1 : 1 - 0.8 * dim) * (1 - 0.97 * hungry(q)); return [lerp(0.06, 1.0, g32) * k, lerp(0.75, 0.62, g32) * k, lerp(1.0, 0.08, g32) * k]; },
        pane: (q) => { const w = clamp01((win(fr, EV.gpu - 7, 13) * 260 - q.r) / 30); return w > 0 && fade > 0 ? [1.55 + 1.3 * easeOut(w), 0.95 * w * fade * (0.9 + 0.2 * F.wob(q)), 0.6 + 0.4 * w] : null; },
      });
      // orders: a slip for every worker
      slips.begin(); if (fr >= EV.rain - 6 && fr < EV.sync + 6) for (let i = 0; i < 400; i++) { const t0 = EV.rain - 6 + 58 * rand(61, i), t = fr - t0; if (t < 0) continue; const cx = Math.round((rand(62, i) - 0.5) * 26), cz = Math.round((rand(63, i) - 0.62) * 34); a.set(cellX(HX + cx) + (rand(64, i) - 0.5) * 0.8, 0, cellZ(HZ + cz) + (rand(65, i) - 0.5) * 0.8); const land = 1.7 + 0.12 * rand(66, i), y = Math.max(land, 17 - 0.95 * t), air = y > land; a.y = y; const bl = win(fr, EV.shout, 16), k = easeOut(bl); if (bl > 0) { const an = Math.atan2(a.x - G32.x, a.z - BOSS_Z); a.x += Math.sin(an) * k * 26; a.z += Math.cos(an) * k * 26; a.y += Math.sin(bl * 3.14) * 6; } slips.add(a, i, 1.0 * (1 - bl), C.order, 1, air ? 0.5 * Math.sin(t * 0.4 + i) : bl * 5 * rand(67, i), (rand(68, i) - 0.5) * 1.2 + bl * 3); } slips.end();
      // the boss
      const rise = spring(fr - EV.boss, {freq: 2.4, damp: 0.55}), sh = Math.max(flash(fr, EV.shout, {attack: 2, decay: 7}), 0.75 * sb); B.group.visible = fr >= EV.boss; B.group.position.y = -6 * (1 - rise); B.set(sh); yl.intensity = (fr >= EV.boss ? 18 * rise + 90 * sh : 0) * (1 - win(fr, EV.starve, 18)); if (fr > EV.starve) B.lit.emissiveIntensity = 1 - 0.9 * win(fr, EV.starve, 18);
      waves.forEach((w, i) => { const at = [EV.shout, EV.shout + 5, EV.shout + 10][i], t = win(fr, at, 20), on = fr >= at && t < 1; w.mesh.visible = on; w.mesh.position.set(G32.x, 1.95, BOSS_Z); if (on) w.set(1.5 + 27 * easeOut(t), 0.7, 2.2 * (1 - t)); });
      // 32 pairs in, 32 colours out, in one beat
      nums.begin(); res.begin(); if (fr >= EV.shout) for (const q of F.cells) { if (q.near < 0 || !in32(q)) continue; BEATS.forEach((s, i) => { const t = 1 - (s - fr) / 9; if (t > 0 && t < 1) nums.add(a.set(q.x, 0.72 + 2.6 * (1 - t) ** 2, q.z - 0.22 - 1.0 * (1 - t)), q.i * 3 + q.j + i * 5, 1.2, C.data, 1.1); const e = fr - s; if (e >= 0) { const nx = BEATS[i + 1] ?? 1e9; if (fr < nx + 2) { const k = easeOut(win(e, 0, 8)), last = i === BEATS.length - 1; pic.at(0.40 + 0.20 * ((q.i - HX + 0.5) / 4), 0.92 - 0.60 * ((q.j - HZ + 4.5) / 8), shade); const m = Math.max(shade.r, shade.g, shade.b, 0.05); shade.multiplyScalar(lerp(1, 1 / m, 0.75)); shade.r **= 1.25; shade.g **= 1.25; shade.b **= 1.25; a.set(q.x, 0.3 + (last ? 2.0 : 1.7) * k, q.z + 0.45 * Math.min(1, e / 4) - 0.1); if (fr < EV.starve + 7) res.add(a, shade, (1 - win(fr, EV.starve - 2, 9)) * (last ? 1 : 1 - win(fr, nx - 4, 6)), (1 + 1.7 * k) * (1 - easeInOut(win(fr, EV.starve - 1, 8)))); } } }); } nums.end(); res.end();
      rig.fit(d > 120 ? 200 : d > 40 ? 60 : fr < EV.grow ? 5 : 17, d > 120 ? FIELD_C : fr < EV.grow ? V(0, 0.5, 0) : V(0, 0.5, -3)); const starv = win(fr, EV.starve, 26); rig.key.intensity = (1 - 0.45 * starv) * lerp(2.4, 0.9, Math.max(lit * fade * (d > 100 ? 1 : 0), 0.5 * dim)); rig.rim.intensity = 2.2 - 1.2 * dim; floor.visible = d < 500;
    },
    look: (fr): Look => { const c = pose(fr), d = c.pos.distanceTo(c.look), p = pose(fr - 1), z = p.pos.distanceTo(c.pos) / d; return {samples: z > 0.12 ? 4 : 2, shutter: 0.4, exposure: 1.05, bloom: 0.55, dof: {focus: d, px: d > 80 ? 4 : 13, range: d > 80 ? 0.6 : 1.1}, ao: d > 90 ? null : {radius: 0.6, strength: 0.7}, vignette: 0.36}; },
  };
};
const shade = new T.Color();
