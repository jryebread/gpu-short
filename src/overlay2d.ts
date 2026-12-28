// Captions and part labels, drawn on a 1080 x 1920 canvas. Everything you may want to move or restyle is at the top.
import {chunk, cue, cueEnd, f, FPS, pop, prog, WORDS} from './lib';
import {EV as CORE, speed} from './acts/core.ts';

export const CAPTION_Y = 1345; // top of the first caption line, in pixels from the top (lower number = higher up)
export const CAPTION_SIZE = 66;
export const LABEL_Y = 250; // top of the part names
const FONT = '"Inter Variable", Inter, sans-serif', DATA = '#54dcff', HOT = '#ff8a4c', ORDER = '#ffcb45', GOLD = '#ffc070';

// Caption lines, broken by sense. They must match voice/script.json word for word; a mismatch stops the film with a message.
const LINES = chunk(WORDS, [
  'This is your eye,', 'this is one pixel,', 'and before its light', 'even reaches you,', 'a graphics card has', 'colored another one,', 'but how do you build one?',
  'Start with', 'a tiny calculator,', 'numbers go in,', 'a color comes out,', "that's a core,", 'but a 4K screen', 'has 8 million pixels,', 'and it wants new ones', '120 times a second,', 'so you crank up the speed,', 'but much past 6 gigahertz', 'it cooks itself,',
  "so don't build one genius,", 'build 21,000 simple ones,', "that's a GPU,", 'but 21,000 workers', 'need 21,000 orders,', 'so one boss shouts,', 'and 32 of them', 'do the same thing at once,', "but now they're starving,",
  'their numbers are stored', 'too far away,', 'so you pack memory', 'right around the chip,', 'and move almost', '2 trillion bytes a second,', "that's VRAM,", 'but all that math', 'makes heat,', 'more per inch', 'than a stove burner,', 'so you press on', 'a hollow copper plate,', 'with water boiling inside,', "that's the vapor chamber,", 'add some fans,', "and that's your graphics card,",
  "but here's the twist,", 'the math that colors a pixel', 'is the same kind of math', 'that runs AI,', 'so now they wire up', '100,000 of them', 'in a single building,', 'all that,', 'from a machine', 'built to color', 'one tiny pixel.',
]);

type Label = {text: string | ((fr: number) => string); sub?: string; at: number; end: number; color?: string | ((fr: number) => string)};
const LABELS: Label[] = [
  {text: 'One pixel', sub: '1 of 8,294,400 on a 4K screen', at: cue('one pixel') + 0.3, end: cue('and before') - 0.05},
  {text: '1 nanosecond', sub: 'light goes 1 foot, a GPU colors 1 pixel', at: cue('light even') + 0.1, end: cue('but how') - 0.02, color: GOLD},
  {text: 'Core', at: cue("that's a core") + 0.1, end: cue('but a 4K') - 0.03},
  {text: '8,294,400', sub: 'pixels in one picture', at: cue('8 million') + 0.1, end: cue('and it wants') + 0.35, color: DATA},
  {text: '× 120', sub: 'pictures every second', at: cue('120 times') - 0.02, end: cue('so you crank') - 0.1, color: DATA},
  {text: (fr) => `${speed(fr).toFixed(1)} GHz`, sub: 'steps per second, in billions', at: cue('crank') - 0.1, end: cue('itself') + 0.1, color: (fr) => (fr > CORE.six ? HOT : '#ffffff')},
  {text: 'GPU', sub: '21,760 cores in an RTX 5090', at: cue("that's a GPU") + 0.1, end: cue('but 21,000') - 0.03},
  {text: '32 at once', sub: 'engineers call them a warp', at: cue('and 32') + 0.2, end: cue('but now') - 0.05, color: ORDER},
  {text: 'VRAM', sub: '1.79 trillion bytes a second', at: cue("that's VRAM") + 0.02, end: cue('but all that') - 0.03, color: DATA},
  {text: 'Stove burner', sub: 'the chip packs more heat per inch', at: cue('than a stove') - 0.1, end: cue('so you press') - 0.03, color: HOT},
  {text: 'Vapor chamber', at: cue('the vapor chamber') - 0.05, end: cue('add some') - 0.03},
  {text: 'Graphics card', at: cue('your graphics card') - 0.02, end: cue("but here's") - 0.03},
  {text: '100,000', sub: 'GPUs in one building', at: cue('100,000') + 0.0, end: cue('all that', 1) + 0.1, color: DATA},
];

const spaced = (x: CanvasRenderingContext2D, em: number, size: number) => { (x as CanvasRenderingContext2D & {letterSpacing: string}).letterSpacing = `${(em * size).toFixed(2)}px`; };
export const drawOverlay = (x: CanvasRenderingContext2D, fr: number, captions = true) => {
  const t = fr / FPS; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  const halo = (draw: () => void, k = 1) => { x.save(); for (const [c, w] of [['rgba(0,0,0,.10)', 34], ['rgba(0,0,0,.16)', 20], ['rgba(0,0,0,.34)', 9]] as [string, number][]) { x.strokeStyle = c; x.lineWidth = w * k; x.lineJoin = 'round'; draw(); } x.restore(); };
  // part names: a short rule draws, then the name rises out of it
  for (const l of LABELS) {
    if (fr < f(l.at) || fr > f(l.end) + 5) continue; const a = prog(fr, f(l.at), 7), o = fr > f(l.end) ? 1 - prog(fr, f(l.end), 5) : 1, text = typeof l.text === 'string' ? l.text : l.text(fr), color = typeof l.color === 'function' ? l.color(fr) : l.color ?? '#ffffff', size = text.length > 11 ? 98 : 122;
    x.save(); x.globalAlpha = o; x.font = `800 ${size}px ${FONT}`; spaced(x, -0.045, size); const w = x.measureText(text).width, X = 540 - w / 2, Y = LABEL_Y + size * 0.86 + (1 - a) * size;
    x.save(); x.beginPath(); x.rect(0, LABEL_Y - 40, 1080, size * 1.12 + 40); x.clip(); x.beginPath(); halo(() => x.strokeText(text, X, Y)); x.fillStyle = color; x.fillText(text, X, Y); x.restore();
    const ry = LABEL_Y + size * 1.12 + 8; x.fillStyle = color; x.fillRect(540 - 75 * a, ry, 150 * a, 5);
    if (l.sub) { x.globalAlpha = o * prog(fr, f(l.at) + 4, 6); x.font = `600 46px ${FONT}`; spaced(x, -0.01, 46); const sw = x.measureText(l.sub).width; halo(() => x.strokeText(l.sub!, 540 - sw / 2, ry + 66), 0.6); x.fillStyle = 'rgba(255,255,255,.92)'; x.fillText(l.sub, 540 - sw / 2, ry + 66); }
    x.restore();
  }
  if (!captions) return;
  // captions: words light up as they are said; long lines wrap into two of about the same width
  const i = Math.max(0, LINES.findIndex((l, k) => t >= l.s - 0.04 && t < (LINES[k + 1]?.s ?? 1e9) - 0.04)), l = LINES[i], p = fr < 4 ? 1 : pop(fr, f(l.s) - 1, 16), S = CAPTION_SIZE;
  x.save(); x.font = `800 ${S}px ${FONT}`; spaced(x, -0.025, S); const words = l.words.map((w) => w.w.replace(/[,.]$/, '')), gap = x.measureText('a b').width - x.measureText('ab').width, ws = words.map((w) => x.measureText(w).width), width = (a: number, b: number) => ws.slice(a, b).reduce((s, v) => s + v, 0) + gap * (b - a - 1);
  let cut = words.length; if (width(0, words.length) > 900) { let best = 1e9; for (let c = 1; c < words.length; c++) { const m = Math.max(width(0, c), width(c, words.length)); if (m < best) { best = m; cut = c; } } }
  const s = 0.95 + 0.05 * p; x.translate(540, CAPTION_Y + S * 0.6 + (1 - p) * 14); x.scale(s, s); x.translate(-540, -(CAPTION_Y + S * 0.6));
  [[0, cut], [cut, words.length]].forEach(([a, b], row) => { if (a >= b) return; const Y = CAPTION_Y + S * 0.88 + row * S * 1.12; let X = 540 - width(a, b) / 2; const xs: number[] = []; for (let k = a; k < b; k++) { xs.push(X); X += ws[k] + gap; } halo(() => { for (let k = a; k < b; k++) x.strokeText(words[k], xs[k - a], Y); }, 0.8); for (let k = a; k < b; k++) { x.fillStyle = t >= l.words[k].s - 0.05 ? '#ffffff' : 'rgba(255,255,255,.45)'; x.fillText(words[k], xs[k - a], Y); } });
  x.restore(); void cueEnd;
};
