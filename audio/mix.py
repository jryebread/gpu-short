"""Score, effects and voice -> public/mix.wav. Every time comes from src/words.json, so a new voice re-times the
sound too. All sounds are synthesised here (audio/designed.py), nothing is a recording. usage: python3 audio/mix.py

Levels to play with: VOICE, MUSIC, EFFECTS (dB, before the whole mix is set to LOUD).
"""
import json, os, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import designed as D
from dsp import SR, ROOT, hz, db, secs, stereo, lp, hp, bp, curve, fade, cue, cue_end, words

VOICE, MUSIC, EFFECTS, LOUD = -19, -33, -29, -14
FPS = 30
TOTAL = round((words()[-1]["e"] + 0.05) * FPS) / FPS; N = int(TOTAL * SR)
fx, music = np.zeros((N, 2)), np.zeros((N, 2))

def put(bus, x, t, gain=0.0):
    """Add x at t seconds. Tails past the end wrap to the start, so the loop is seamless."""
    x = np.asarray(x); x = stereo(x) if x.ndim == 1 else x
    np.add.at(bus, (int(t * SR) + np.arange(len(x))) % N, x * db(gain))
P = lambda *a, **k: put(fx, *a, **k)
rng = np.random.default_rng(11)
noise = lambda d: rng.standard_normal(len(secs(d)))
env = lambda n, a, r: np.minimum(1, np.arange(n) / (a * SR)) * np.exp(-np.arange(n) / (r * SR))
rev = lambda x: x[::-1]

# --- effects made for this film
def rumble(d, f=48):
    t = secs(d); return stereo(lp(noise(d), 130) * 1.6 + 0.4 * np.sin(2 * np.pi * f * t)) * np.sin(np.pi * np.clip(t / d, 0, 1))[:, None]
def hiss(d, lo=2500, hi=9000):
    return fade(stereo(bp(noise(d), lo, hi) * (0.7 + 6 * lp(noise(d), 12))), 0.02, 0.08) * 0.5
def clank(f=310, d=0.7):
    t = secs(d); y = sum(np.sin(2 * np.pi * f * r * t) * np.exp(-t / (0.16 / r ** 0.5)) / r for r in (1, 1.51, 2.27, 3.13, 4.4))
    return stereo((y + hp(noise(d), 2500) * np.exp(-t / 0.012)) * 0.45)
def slam():
    a, b, c = D.thud(48, 0.9), clank(148, 1.1), D.sub_drop(1.4); o = np.zeros((max(map(len, (a, b, c))), 2)); o[:len(a)] += a * 1.2; o[:len(b)] += b * 0.6; o[:len(c)] += c * 0.7; return o
def stamp(f=190):
    """The press of the core: a small, tight mechanical hit."""
    a, b = D.thud(92, 0.28), clank(f, 0.35); o = np.zeros((max(len(a), len(b)), 2)); o[:len(a)] += a; o[:len(b)] += b * 0.55; return o
def horn(d=0.75, f=174.6):
    """The boss: a brassy shout."""
    t = secs(d); g = f * (1 + 0.05 * np.exp(-t / 0.05)); ph = 2 * np.pi * np.cumsum(g) / SR
    y = sum(np.sin(k * ph) * np.exp(-k * 0.22) for k in range(1, 12)) + 0.6 * sum(np.sin(k * 1.498 * ph) * np.exp(-k * 0.3) for k in range(1, 8))
    return D.reverb(stereo(fade(bp(np.tanh(y * 0.9), 220, 3200) * np.minimum(1, t / 0.03) * np.exp(-t / 0.4), 0.004, 0.1)) * 0.8, decay=1.6, wet=0.3, bright=4000)
def sizzle(d):
    t = secs(d); crack = np.where(rng.random(len(t)) > 0.9991, rng.standard_normal(len(t)) * 6, 0)
    return fade(stereo((bp(noise(d), 3000, 11000) * 0.35 + bp(crack, 1200, 9000) * 3) * (0.4 + 0.6 * t / d)), 0.15, 0.12)
def fan(d):
    """A fan spinning up: blade beat rising into air."""
    t = secs(d); f = 6 + 26 * (1 - np.exp(-t / 0.7)); ph = 2 * np.pi * np.cumsum(f) / SR; k = np.minimum(1, t / 0.9)
    y = bp(noise(d), 240, 1700) * (0.55 + 0.45 * np.sin(ph)) * k + 0.25 * np.sin(9 * ph) * k ** 2; return fade(stereo(y), 0.08, 0.4)
def boil(d):
    a, b = D.bubbles(d, int(46 * d), 7), rumble(d, 62) * 0.5; n = min(len(a), len(b)); return a[:n] + b[:n]
def hum(d, f=58.3):
    t = secs(d); return fade(stereo(sum(np.sin(2 * np.pi * f * k * t + k) / k for k in (1, 2, 3, 4, 6)) * 0.3 + bp(noise(d), 300, 2400) * 0.12), 0.25, 0.4)

# --- cue sheet
# hook: the dive in, one pixel, the race
px = cue("one pixel"); P(D.dive(px + 0.25), 0.1, -9); P(D.whoosh(px + 0.1, 180, 5200, -0.3, 0.3, peak=0.8), 0.25, -9); P(D.thud(62), px + 0.28, -4); P(D.glass_ping("C7", 1.6), px + 0.3, -20)
tip = cue("and before"); P(D.whoosh(0.8, 160, 2600, 0.5, -0.4, seed=8), tip - 0.05, -8)
go, nx, hit, ask = cue("light even"), cue("colored"), cue_end("another one"), cue("but how")
P(D.convert(True), go - 0.1, -15); P(D.riser(hit - go, "F3", "F5"), go, -20); t = go
while t < hit: P(D.tick(1.0 + 0.5 * (t - go) / (hit - go)), t, -13); t += 0.21
P(D.pop(620), nx + 0.03, -3); P(D.blip("F6"), nx + 0.03, -9); P(D.glass_ping("F6", 1.4), hit, -17); P(D.thud(80), hit, -9)
P(D.slow_down(0.8), ask - 0.03, -17); P(D.whoosh(0.5, 250, 6000, 0.4, -0.4, seed=9), ask, -11); P(D.data_chatter(1.0, 55, shape="up"), ask + 0.12, -13)
# the core
s = cue("Start with"); P(D.whoosh(0.4, seed=12), s - 0.25, -10); P(D.thud(70), s, -5); P(clank(420, 0.6), s + 0.02, -17)
n, o = cue("numbers go"), cue("a color"); P(D.data_chatter(0.55, 40), n - 0.1, -11); P(clank(900, 0.3), n + 0.3, -18); P(stamp(), o, 0); P(D.chime("C5", 1.6), o + 0.05, -14); P(D.pop(380), o + 0.12, -8); P(stamp(), o + 0.7, -4)
P(D.thud(75), cue("that's a core"), -5)
w = cue("but a 4K"); P(D.whoosh(1.1, 120, 2800, -0.2, 0.2, seed=20, peak=0.7), w - 0.05, -4); P(rumble(1.8, 40), w, -8); P(D.sub_drop(1.6), cue("8 million") + 0.2, -7)
c0 = cue("120 times"); [P(D.laser_cut(0.12) * 0.6 + 0, c0 + 0.055 * i, -14 - 0.15 * i) for i in range(18)]; P(D.counter(1.2, 12, 48), c0, -17)
# cranked until it burns: the same slams as in src/acts/core.ts
cr, bm = cue("so you crank") + 1 / FPS, cue("itself") + 2 / FPS; t, d, i = cr, 11 / FPS, 0
while t < bm: P(stamp(180 + 9 * i), t, -5 - min(i, 24) * 0.33); t += d; d = max(1.6 / FPS, d * 0.83); i += 1
P(D.riser(bm - cr, "F2", "F5"), cr, -13); P(sizzle(bm - cue("much past") + 0.05), cue("much past"), -9); P(slam(), bm, 2); P(D.sub_drop(2.0), bm, -2); P(hiss(1.1, 1200, 9000), bm, -9); P(D.slow_down(1.0), bm + 0.05, -14)
# many
dr = cue("so don't") + 5 / FPS; P(D.whoosh(0.3, seed=24), dr - 0.22, -12); P(D.thud(66), dr + 0.12, -2); P(clank(360, 0.6), dr + 0.12, -14)
g0, g1 = cue("build 21,000"), cue_end("simple ones") + 0.2; m = 70
for i in range(m): t = g0 + (g1 - g0) * (i / m) ** 0.62; P(D.thud(80 + 1.2 * i, 0.16), t, -8 - i * 0.16); (i % 2 == 0) and P(clank(420 + 11 * i, 0.12), t, -23)
P(D.dive(g1 - g0), g0, -13); gp = cue("that's a GPU"); P(slam(), gp + 0.03, 0); P(D.swarm(0.9), gp - 0.1, -11); P(D.chime("F5", 2.2), gp + 0.05, -13); P(D.chime("Ab5", 2.2), gp + 0.12, -16)
od = cue("but 21,000"); P(D.whoosh(0.8, 200, 4200, 0.3, -0.3, seed=27), od, -8); P(D.swarm(cue("so one boss") - od - 0.2, seed=5), cue("workers"), -10); [P(D.tick(rng.uniform(0.6, 1.1)), cue("workers") + 0.1 + x, -17) for x in np.sort(rng.random(34)) * 2.0]
b = cue("so one boss"); P(D.thud(52, 0.8), b, -1); P(clank(120, 0.9), b + 0.03, -9); sh = cue("shouts"); P(horn(), sh + 0.05, -1); P(D.sub_drop(1.2), sh + 0.05, -8)
a0, a1 = cue("and 32"), cue("at once")
for i, t in enumerate([a0 + 8 / FPS, a0 + 22 / FPS, a0 + 36 / FPS, a1 + 3 / FPS]): P(slam(), t, -5 + (3 if i == 3 else 0)); P(stamp(150), t, 0); P(D.chime(["F4", "Ab4", "C5", "F5"][i], 1.2), t + 0.03, -12)
st = cue("but now"); P(D.slow_down(1.6), st, -8); P(D.alert_low(), cue("starving"), -9); P(D.wind(3.2), st + 0.2, 4)
# the card
fa = cue("their numbers"); P(D.whoosh(1.2, 120, 1600, 0, 0, seed=31), fa + 0.2, -9); [P(D.blip(q, 0.3, 0.6), fa + 0.5 + 0.42 * i, -16) for i, q in enumerate(["F5", "C5", "Ab4", "F4"])]
pk, pe = cue("so you pack") - 1 / FPS, cue("around the chip") + 8 / FPS
for i in range(16): t = pk + 7 / FPS + round((pe - pk) * FPS - 7) * i / 15 / FPS; P(D.whoosh(0.22, 600, 6000, 0, 0.5 - i % 2, seed=40 + i), t - 0.18, -18); P(D.thud(74 + 3 * i, 0.3), t, -5); P(clank(300 + 22 * i, 0.25), t, -16)
fl = cue("and move"); P(D.power_up(0.7), fl - 0.55, -9); P(D.data_chatter(cue("that's VRAM") - fl + 0.4, 95, lo="F4"), fl, -9); P(D.swarm(1.6, seed=9), fl, -13); P(D.sub_drop(1.4), fl + 0.1, -8)
v = cue("that's VRAM"); P(D.thud(64), v, -3); P(D.chime("C6", 1.8), v + 0.05, -15)
h = cue("but all that"); P(D.riser(cue("so you press") - h, "F2", "F4"), h, -15); P(sizzle(cue("so you press") - h + 0.3), h + 0.2, -11); sv = cue("more per inch"); P(D.whoosh(0.5, seed=52), sv - 0.2, -10); P(clank(210, 0.9), sv + 0.12, -10); P(hum(1.5, 110), sv, -16)
pr = cue("so you press"); ct = cue("hollow"); P(rev(D.whoosh(0.6, 200, 5000, 0, 0, seed=55, peak=0.7)), ct - 0.6, -9); P(slam(), ct, 1); P(hiss(1.3, 1800, 10000), ct + 0.05, -7)
wt = cue("with water"); P(D.dive(0.5), wt - 0.25, -14); P(boil(cue("that's the vapor") - wt + 0.3), wt, -4); P(hiss(1.0, 900, 5000), cue("inside"), -16); P(D.thud(64), cue("that's the vapor"), -4)
ad, fn = cue("add some"), cue("fans"); P(D.whoosh(0.3, seed=60), ad - 0.25, -12); P(clank(520, 0.7), ad + 0.1, -9); P(D.thud(70), ad + 0.1, -4); P(slam(), fn + 5 / FPS, -4); P(fan(cue("but here's") - fn), fn + 5 / FPS, -5)
cd = cue("your graphics"); P(D.sub_drop(1.6), cd, -5); [P(D.chime(q, 2.4), cd + 0.07 * i, -13) for i, q in enumerate(["F5", "Ab5", "C6"])]
# the twist
tw = cue("but here's"); P(D.slow_down(0.9), tw, -13); P(D.whoosh(0.7, 200, 5000, 0.5, -0.5, seed=63), tw - 0.05, -9); [P(D.blip(q, 0.2, 0.5), tw + 0.1 + 0.045 * i, -15) for i, q in enumerate(["F5", "Ab5", "Bb5", "C6", "Eb6", "F6"] * 2)]
ma = cue("the math"); [P(D.tick(0.9 + 0.06 * i), ma + 0.02 + 0.115 * i, -9) for i in range(9)]; P(D.chime("C5", 1.6), cue("colors a pixel") + 0.1, -11); P(D.pop(420), cue("colors a pixel") + 0.1, -6)
gr = cue("is the same"); P(D.data_chatter(cue("runs AI") - gr, 90, shape="up"), gr, -10); P(D.riser(cue("runs AI") - gr, "F3", "C5"), gr, -17)
ai = cue("runs AI") - 3 / FPS; [P(D.pop(480 + 60 * i), ai + 4 * i / FPS, -5) for i in range(6)]; [P(D.blip(q, 0.3), ai + 4 * i / FPS, -11) for i, q in enumerate(["C5", "F5", "Ab5", "C6", "Eb6", "F6"])]
so = cue("so now they"); P(D.whoosh(1.0, 140, 3000, -0.6, 0.6, seed=70), so - 0.1, -6); P(hum(cue("all that", 1) - so + 0.5), so - 0.05, -9); [P(D.light_zip(0.4, -0.8 + 1.6 * (i % 2), 0.8 - 1.6 * (i % 2)), so + 0.3 + 0.22 * i, -22) for i in range(5)]
hu = cue("100,000"); P(D.whoosh(1.1, 120, 2400, 0, 0, seed=71), hu - 0.2, -7); P(slam(), cue("in a single") + 0.13, -3); P(D.counter(0.9, 14, 50), hu, -18)
al = cue("all that", 1); P(rev(D.sub_drop(0.8)), al - 0.2, -8); P(D.swarm(0.9, seed=13), al, -14); P(D.dive(cue("built to color") + 0.45 - al), al + 0.1, -11)
bc = cue("built to color") + 14 / FPS; P(D.thud(64), bc, -4); P(D.glass_ping("C7", 1.4), bc + 0.05, -19); P(D.whoosh(TOTAL - bc - 0.1, 200, 5200, 0.3, -0.3, seed=75, peak=0.6), bc + 0.15, -6); P(rev(D.dive(TOTAL - bc - 0.25)), bc + 0.2, -10)

# the small sounds (ticks, pops) must still be heard next to the slams: lift what is quiet, hold what is loud
lev_ = np.sqrt(np.maximum(1e-12, lp((fx ** 2).mean(1), 3, 1))); ref = np.percentile(lev_, 90)
fx *= np.clip((np.maximum(lev_, ref * 0.02) / ref) ** -0.45, 0.6, 4.5)[:, None]

# --- score: F minor, 120 bpm. Every "so" adds a layer; every "but" takes the floor away
BEAT = 0.5; B8 = BEAT / 2; bars = ["F", "Db", "Eb", "C"]
chord = {"F": ["F3", "Ab3", "C4", "Eb4"], "Db": ["Db3", "F3", "Ab3", "C4"], "Eb": ["Eb3", "G3", "Bb3", "Db4"], "C": ["C3", "Eb3", "G3", "Bb3"]}
root = {"F": "F1", "Db": "Db2", "Eb": "Eb2", "C": "C2"}
def saw(f, d): t = secs(d); return sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 9))
def pluck(f): y = saw(f, 0.42); return lp(y, 1900) * env(len(y), 0.003, 0.10) * 0.2
def bass(f): y = saw(f, B8 * 1.05); return lp(y, 330) * env(len(y), 0.004, 0.16) * 0.55
def pad(fs, d): t = secs(d); return fade(stereo(lp(sum(np.sin(2 * np.pi * hz(q) * t) + 0.5 * np.sin(2 * np.pi * hz(q) * 1.004 * t) for q in fs), 900) * 0.055), 0.3, 0.4)
def kick(): t = secs(0.28); return np.sin(2 * np.pi * np.cumsum(48 + 130 * np.exp(-t / 0.025)) / SR) * np.exp(-t / 0.09)
def clap(): t = secs(0.16); return bp(noise(0.16), 900, 5200) * np.exp(-t / 0.035) * 0.5
def hat(): return hp(noise(0.05), 7000) * np.exp(-secs(0.05) / 0.013) * 0.16
thin = [(bm, cue("build 21,000")), (st, cue("so you pack")), (tw, so), (al, TOTAL)]  # only pad and a few plucks
for i in range(int(TOTAL / B8)):
    t = i * B8; c = bars[(i // 8) % 4]; q = any(a <= t < b for a, b in thin); full = t >= gp and not q; hook = t < ask
    if i % 8 == 0: put(music, pad(chord[c], 8 * B8 + 0.4), t, 1 if q or hook else -1)
    if not q and not hook: put(music, stereo(bass(hz(root[c]) * (2 if i % 8 in (3, 6) else 1))), t, 0 if full else -2)
    if not q or i % 4 == 0: put(music, stereo(pluck(hz(chord[c][[0, 2, 1, 3, 2, 1, 3, 2][i % 8]]) * (2 if i % 4 != 2 else 4)), 0.45 * np.sin(i * 1.7)), t, 0 if full else -4)
    if i % 2 == 0 and t >= o and not q: put(music, stereo(kick() * 0.62), t, 0 if full else -3)
    if i % 4 == 2 and full and t > pk: put(music, stereo(clap() * 0.4, -0.1), t)
    if i % 2 == 1 and full: put(music, stereo(hat(), 0.25), t)
tt = np.arange(N) / SR; music *= curve(tt, [(0, 1), (bm - 0.02, 1), (bm + 0.02, 0.05), (bm + 0.5, 0.7), (g0, 1), (TOTAL, 1)])[:, None]
music = hp(music, 32)

# --- voice on top, everything else steps back while it speaks
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{ROOT}/{json.load(open(f'{ROOT}/voice/timing.json'))['audio']}", "-ar", str(SR), "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
vo = np.frombuffer(raw, np.float32).astype(float); vo = hp(np.pad(vo, (0, max(0, N - len(vo))))[:N], 75)
act = np.sqrt(np.maximum(1e-9, lp(vo ** 2, 12, 1))); act = np.clip(act / np.percentile(act, 80), 0, 1)
rms = lambda x: np.sqrt((x ** 2).mean())
v_, m_, e_ = stereo(vo / rms(vo) * db(VOICE)) * np.sqrt(2), music / rms(music) * db(MUSIC) * (1 - 0.5 * act)[:, None], fx / rms(fx) * db(EFFECTS) * (1 - 0.4 * act)[:, None]
mix = v_ + m_ + e_
os.makedirs(f"{ROOT}/out", exist_ok=True); tmp = f"{ROOT}/out/mix.raw.wav"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_f32le", tmp], input=(mix * 0.6).astype(np.float32).tobytes(), check=True)
o_ = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "loudnorm=print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
I = float(json.loads(o_[o_.rindex("{"):])["input_i"])
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp, "-af", f"volume={LOUD - I}dB,aresample=192000,alimiter=limit=0.8:attack=2:release=60:level=false,aresample=48000", f"{ROOT}/public/mix.wav"], check=True)
sp = act > 0.5; lev = lambda x, k: round(20 * np.log10(rms(x[k]) + 1e-9), 1)
print(f"public/mix.wav  {TOTAL:.2f} s   while the voice speaks: voice {lev(v_, sp)} dB, music {lev(m_, sp)} dB, effects {lev(e_, sp)} dB")
if "--stems" in sys.argv: np.savez(f"{ROOT}/out/stems.npz", v=v_, m=m_, e=e_)
