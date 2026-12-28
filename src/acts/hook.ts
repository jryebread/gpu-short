// Act 1, the hook. One unbroken dive: an eye, the game reflected in it, one pixel of that game. Then the screen tips
// over into a floor, a flash of light leaves the pixel for the eye, and the next pixel is coloured before it lands.
// Units: 1 = one pixel. eyeWorld() and hookCam() are shared with the film's last second, which runs back to frame 0.
import * as T from 'three';
import {cue, cueEnd, f} from '../lib.ts';
import type {BuildAct, Ctx, Look} from '../kit/film-renderer.ts';
import {C, glow, hdr, lightRig} from '../kit/studio.ts';
import {clamp01, easeInOut, easeOut, flash, lerp, rand, ramp, win} from '../kit/motion/time.ts';
import {puffs, streaks} from '../kit/motion/fx.ts';
import {APEX, eye} from '../models/eye.ts';
import {picture} from '../models/picture.ts';
import {lamps, screen, SCREEN_AT} from '../models/pixels.ts';
import {cardOutline} from '../models/outline.ts';

const K = 3840 / 0.60; // one eyeball radius in pixels: the reflected screen spans 0.60 of it
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const PIX = f(cue('one pixel')), LAND = PIX + 9, TIP = f(cue('and before')) - 1, FLASH = f(cue('light even')) - 1, NEXT = f(cue('colored')), HIT = f(cueEnd('another one')) + 1, ASK = f(cue('but how')), END = f(cue('Start with') - 0.05);
export const EVENTS = {LAND, TIP, FLASH, NEXT, HIT, ASK};
const FAR = 4.05 * K, NEAR = 6.4, UP = 7.4; // camera distances; height of the small eye above the floor of pixels

export type Cam = {pos: T.Vector3; look: T.Vector3; up: T.Vector3; mm: number; dist: number};
// dive(k): 0 = the eye fills the frame, 1 = one pixel does. Even in log distance.
export const dive = (k: number, sway = 0): Cam => {
  const dist = Math.exp(lerp(Math.log(FAR), Math.log(NEAR), k)), s = dist / FAR, look = SCREEN_AT.clone().multiplyScalar(Math.pow(s, 0.75)).add(V(0, 0.035 * K * s, 0));
  const az = (lerp(-9, 20, easeInOut(k)) * Math.PI) / 180 + sway, el = (lerp(3, 24, easeInOut(k)) * Math.PI) / 180;
  const up = V(0.10 * Math.sin(Math.PI * k), 1, 0).normalize();
  return {dist, look, up, mm: 62, pos: V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist).add(look)};
};
export const DIVE = ramp({peak: 0.62, inP: 2.3, outP: 2.7});
export const hookCam = (fr: number): Cam => {
  const push = 0.006 * Math.min(fr, 12); // already moving on the first frame
  const k = push + (1 - push) * DIVE(win(fr, 9, LAND - 9)), c = dive(k), drift = win(fr, LAND, TIP - LAND); c.pos.sub(c.look).multiplyScalar(1 - 0.10 * drift).applyAxisAngle(V(0, 1, 0), 0.16 * drift).add(c.look);
  const t = ramp({peak: 0.45, inP: 2, outP: 2.6})(win(fr, TIP, 24)); // tip: +z becomes up, the screen becomes the floor
  if (t > 0) {
    const g = win(fr, TIP, HIT - TIP), a = lerp(-0.62, -0.30, g), side = V(Math.sin(a) * 30, -Math.cos(a) * 30, 9.4 - 1.4 * g), look = V(0.3, 0.0, 6.7);
    const k2 = easeInOut(win(fr, ASK - 2, 14)); side.lerp(V(-8, -25, 10.5), k2); look.lerp(V(0, 0, 5.4), k2);
    c.pos.lerp(side, t); c.look.lerp(look, t); c.up.lerp(V(0, 0.0, 1), t).normalize(); c.mm = lerp(62, 40, t); c.dist = c.pos.distanceTo(c.look);
  }
  return c;
};
export const place = (cam: T.PerspectiveCamera, c: Cam) => {
  cam.filmGauge = 36; cam.setFocalLength(c.mm); cam.position.copy(c.pos); cam.up.copy(c.up); cam.lookAt(c.look); cam.near = Math.max(0.05, c.dist * 0.04); cam.far = c.dist > 200 ? c.dist * 6 : 500; cam.updateMatrixWorld(); cam.updateProjectionMatrix();
};

export const eyeWorld = (ctx: Ctx) => {
  const scene = new T.Scene(); scene.background = new T.Color(0x05060a);
  const pic = picture(ctx.gl), E = eye(), S = screen(pic), L = lamps(pic); E.group.scale.setScalar(K); scene.add(E.group, S.mesh, L.group);
  S.u.R.value = 0.65 * K;
  const rig = lightRig(scene, {size: 1.4 * K, key: 2.6, rim: 1.2}), front = new T.DirectionalLight(0xffb27a, 0.75); front.position.set(0.25, -0.1, 1); scene.add(front);
  const eyeAt = V(SCREEN_AT.x, SCREEN_AT.y, -APEX * K - 0.004 * K);
  // big: the eye of frame 0, with the panel as its reflection. inside 0..1: how far the camera is into that reflection.
  const big = (fr: number, dist: number) => {
    const s = Math.log(dist / NEAR) / Math.log(FAR / NEAR), into = clamp01((0.93 - s) / 0.25);
    E.group.visible = dist > 260; E.group.position.copy(eyeAt); E.group.rotation.set(0, 0, 0); E.group.scale.setScalar(K);
    E.set({pupil: 0.205 - 0.022 * easeOut(win(fr, 0, 16)) + 0.004 * Math.sin(fr * 0.5), glow: 1 - into * 0.97}); E.cornea.uniforms.k.value = 1 - into;
    S.u.bend.value = 1 - easeInOut(clamp01(into * 1.3)); S.u.mixIn.value = lerp(0.42, 1, into); S.u.hole.value = dist < 60 ? 21 : 0; S.mesh.visible = true; S.mesh.position.z = 0;
    L.group.visible = dist < 60; rig.key.intensity = dist > 260 ? 2.6 * (1 - into) : 1.3; front.intensity = 0.75 * (dist > 260 ? 1 - into : 0.3); rig.rim.intensity = dist > 260 ? 1.2 * (1 - into) : 0.8;
    rig.fit(dist > 260 ? 1.4 * K : 12, dist > 260 ? V(0, 0, 0) : V(0, 0, 0)); if (dist > 260) { rig.key.position.set(-0.5, 0.9, 0.75).multiplyScalar(5 * K); rig.rim.position.set(1, 0.4, 0.2); }
  };
  return {scene, pic, E, S, L, rig, front, big};
};
// brightness of the pixels just after the landing: the hero lit, its neighbours a step back
export const heroLevel = (k: number) => (x: number, y: number) => (x === 0 && y === 0 ? 1 + 0.25 * k : lerp(1, 0.10, k));

export const hookLook = (c: Cam, speed: number): Look => ({samples: Math.round(clamp01(speed * 5) * 4) + 2, shutter: 0.38, exposure: 1.0, bloom: 0.5, dof: {focus: c.dist * (c.dist > 9000 ? 1.0 : 1), px: c.dist > 3000 ? 20 : 15, range: c.dist > 9000 ? 3.2 : 1.3}, ao: null, vignette: 0.36});

export const hook: BuildAct = (ctx) => {
  const w = eyeWorld(ctx), {scene, E, S, L, rig} = w, cam = ctx.camera;
  const spot = [glow(0xffc890, 1), glow(0x5aa8ff, 1)]; scene.add(...spot);
  const pulse = glow(0xffffff, 1), halo = glow(0xffc27a, 1), st = streaks(400), dust = puffs(80, {blend: 'add', soft: 0.2}); scene.add(pulse, halo, st.mesh, dust.mesh);
  const pl = new T.PointLight(0xffc890, 0, 14, 1.4); scene.add(pl); const out = cardOutline(); out.group.rotation.x = Math.PI / 2; out.group.position.z = 7.6; out.group.scale.setScalar(0.98); scene.add(out.group);
  const a = V(0, 0, 0), b = V(0, 0, 0), warm: [number, number, number] = [1.35, 0.95, 0.62];
  return {
    scene,
    update: (fr) => {
      const c = hookCam(fr); place(cam, c); w.big(fr, fr > TIP ? 6 : c.dist); const floor = win(fr, TIP, 18), ask = win(fr, ASK, 7), focus = easeOut(win(fr, LAND - 7, 12));
      S.u.power.value = 1; S.u.dim.value = lerp(1, 0.10, focus) * (1 - floor); S.u.dots.value = 1;
      const pop = flash(fr, NEXT, {attack: 1, decay: 5}), on2 = fr >= NEXT ? 1 : 0;
      L.set((x, y) => { const l = heroLevel(focus)(x, y); const r = Math.hypot(x, y); if (x === 0 && y === 0) return (1.15 + 2.0 * flash(fr, FLASH, {decay: 6})) * (1 - ask); if (x === 1 && y === 0 && on2) return (1.3 + 2.2 * pop) * (1 - ask); return l * (1 - 0.35 * floor) * (1 - clamp01(ask * 1.6 - r * 0.02)); },
        (x, y) => (x === 0 && y === 0 && floor > 0 ? warm : x === 1 && y === 0 && on2 ? [0.35, 0.75, 1.6] : null));
      // the same eye, small, looking down at the floor of pixels
      for (const m of E.lids) m.visible = fr <= TIP;
      if (fr > TIP) { E.group.visible = ask < 1; const s = 2.9; E.group.scale.setScalar(s); E.group.rotation.set(Math.PI - 0.62, 0, Math.PI - 0.12); E.group.position.set(0, 0.52 * s, UP + APEX * s * 0.86 + 26 * easeInOut(win(fr, ASK, 9)) + 12 * (1 - easeOut(win(fr, TIP + 3, 15)))); E.set({pupil: 0.19 - 0.05 * easeOut(win(fr, HIT, 5)), glow: 1.5}); E.cornea.uniforms.k.value = 1;
        rig.key.intensity = 2.2; rig.rim.intensity = 2.4; w.front.intensity = 0.0; rig.key.position.set(-14, -26, 16); rig.key.target.position.set(0, 0, 8); rig.key.target.updateMatrixWorld(); rig.rim.position.set(12, 8, 10); }
      // light on its way: covers the distance in the time the sentence takes; the second pixel is lit before it arrives
      const p = lerp(0, 1, win(fr, FLASH, HIT - FLASH)), z = lerp(0.2, UP, p), on = fr >= FLASH && fr < HIT + 1; pulse.visible = halo.visible = on; st.begin(); dust.begin();
      if (on) { pulse.position.set(0, 0, z); pulse.scale.setScalar(1.5); pulse.material.color.setRGB(6, 4.6, 3.2); halo.position.copy(pulse.position); halo.scale.setScalar(5.2); halo.material.color.setRGB(0.9, 0.5, 0.25);
        for (let i = 0; i < 26; i++) { const q = rand(3, i), r0 = 0.10 + 0.24 * rand(5, i), an = rand(4, i) * 6.28; const z1 = z - q * 1.3; if (z1 < 0.1) continue; a.set(Math.cos(an) * r0, Math.sin(an) * r0, Math.max(0.1, z1 - 0.7 - rand(6, i) * 1.8)); b.set(Math.cos(an) * r0 * 0.6, Math.sin(an) * r0 * 0.6, z1); st.add(a, b, 0.03, [2.2, 1.3, 0.7], 0.7); }
        a.set(0, 0, 0.15); b.set(0, 0, z); st.add(a, b, 0.05, [0.9, 0.5, 0.26], 0.55, 0.05); }
      spot.forEach((g, i) => { const lit = i ? on2 * (0.55 + 1.6 * pop) : 0.55 + 1.2 * flash(fr, FLASH, {decay: 6}); g.position.set(i, -0.1, 0.35); g.scale.setScalar(3.4 + (i ? 3 * pop : 0)); g.material.color.copy(hdr(i ? 0x5aa8ff : 0xffb870, lit * floor * (1 - ask))); g.visible = floor > 0; });
      // the road it still has to go: ticks beside the ray
      if (floor > 0.3 && ask < 1) for (let i = 0; i <= 30; i++) { const zt = 0.25 + (i / 30) * (UP - 0.4), done = z > zt && on, len = i % 10 === 0 ? 0.75 : i % 5 === 0 ? 0.5 : 0.28; a.set(-1.5 - len, 0, zt); b.set(-1.5, 0, zt); st.add(a, b, 0.028, done ? [1.7, 1.0, 0.5] : [0.30, 0.36, 0.46], (floor - 0.3) * 1.4 * (1 - ask), 0.028); }
      if (fr >= HIT - 1 && fr < HIT + 14) for (let i = 0; i < 40; i++) { const an = rand(7, i) * 6.28, r = (0.4 + 2.6 * rand(8, i)) * easeOut(win(fr, HIT - 1, 11)); a.set(Math.cos(an) * r, Math.sin(an) * r, UP + 0.1); b.set(Math.cos(an) * (r + 0.4), Math.sin(an) * (r + 0.4), UP + 0.25); st.add(a, b, 0.03, [2, 1.2, 0.6], 1 - win(fr, HIT, 12)); }
      for (let i = 0; i < 60; i++) { if (floor < 0.2) break; const t = fr * 0.004 + rand(9, i); a.set((rand(10, i) - 0.5) * 24, (rand(11, i) - 0.3) * 30, 1 + ((t % 1) * 16)); dust.add(a, 0.06 + 0.12 * rand(12, i), [0.35, 0.42, 0.6], 0.25 * floor * (1 - ask), i); }
      st.end(); dust.end(); pl.position.set(0, 0, Math.max(0.8, z)); pl.intensity = (on ? 26 : 10) * floor * (1 - ask);
      out.set(easeInOut(win(fr, ASK + 3, 17)), win(fr, ASK + 1, 5)); out.group.rotation.z = 0.35 - 0.6 * win(fr, ASK, END - ASK);
    },
    look: (fr) => { const c = hookCam(fr), sp = Math.abs(Math.log(hookCam(fr + 0.5).dist / hookCam(fr - 0.5).dist)), l = hookLook(c, sp); if (fr > TIP) { l.dof = {focus: c.dist, px: 13, range: 1.2}; l.samples = fr < TIP + 24 ? 5 : 2; l.bloom = 0.7; } if (c.dist > 9000) l.dof!.focus = c.dist - 0.0 * K; return l; },
  };
};
