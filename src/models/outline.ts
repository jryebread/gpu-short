// The promise: a dotted outline of the finished graphics card, standing on its long edge. Units: the card is 7 wide.
import * as T from 'three';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {LineSegments2} from 'three/examples/jsm/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import {C, hdr} from '../kit/studio.ts';

export const cardOutline = () => {
  const m = new LineMaterial({color: hdr(C.data, 1.6), linewidth: 5, dashed: true, dashSize: 0.16, gapSize: 0.11, transparent: true, toneMapped: false}); m.resolution.set(1080, 1920);
  const p: number[] = [], line = (pts: [number, number, number][], close = true) => { for (let i = 0; i < pts.length - (close ? 0 : 1); i++) p.push(...pts[i], ...pts[(i + 1) % pts.length]); };
  const W = 3.5, H = 5.2, Dp = 0.62; // half width, half height (portrait), half depth
  const rr = (z: number, w = W, h = H, r = 0.45): [number, number, number][] => { const o: [number, number, number][] = []; for (let q = 0; q < 4; q++) for (let i = 0; i <= 6; i++) { const a = (q + i / 6) * Math.PI / 2; o.push([(q === 0 || q === 3 ? w - r : -w + r) + Math.cos(a) * r, (q < 2 ? h - r : -h + r) + Math.sin(a) * r, z]); } return o; };
  line(rr(Dp)); line(rr(-Dp)); for (const x of [-W, W]) for (const y of [-H + 0.45, H - 0.45]) p.push(x, y, -Dp, x, y, Dp);
  const ring = (y: number, r: number, z: number, n = 56) => line(Array.from({length: n}, (_, i): [number, number, number] => [Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r, z]));
  for (const y of [-2.45, 2.45]) { ring(y, 2.1, Dp); ring(y, 0.62, Dp + 0.02, 28); for (let k = 0; k < 7; k++) { const pts: [number, number, number][] = []; for (let i = 0; i <= 6; i++) { const r = 0.62 + (1.4 * i) / 6, a = (k / 7) * 6.2832 + 0.55 * (i / 6); pts.push([Math.cos(a) * r, y + Math.sin(a) * r, Dp]); } line(pts, false); } }
  line([[-W, -3.4, -Dp], [-W - 0.42, -3.4, -Dp], [-W - 0.42, 0.6, -Dp], [-W, 0.6, -Dp]], false); // the gold edge that plugs in
  const g = new LineSegmentsGeometry(); g.setPositions(p); const l = new LineSegments2(g, m); l.computeLineDistances(); l.frustumCulled = false; const n = p.length / 6;
  return {group: l, set: (k: number, op: number) => { l.visible = k > 0.002 && op > 0.01; g.instanceCount = Math.max(1, Math.round(n * k)); m.opacity = op; }};
};
