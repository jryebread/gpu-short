"""The one place timing comes from: voice/timing.json (start and end second of every line in the audio file).
Reads it, spreads each line's words by length, and writes src/words.json and src/vo_env.json, which time every
shot, caption and sound. A line may carry its own exact word times: "words": [[start, end], ...], one pair per word.
usage: python3 tools/retime.py            then: python3 audio/mix.py"""
import json, os, subprocess, sys
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = json.load(open(f"{ROOT}/voice/timing.json")); SCRIPT = [l["text"] for l in json.load(open(f"{ROOT}/voice/script.json"))["lines"]]
if [l["text"] for l in T["lines"]] != SCRIPT: sys.exit("voice/timing.json and voice/script.json must have the same lines, in the same order")
SPOKEN = {"4K": 6, "8": 3, "120": 17, "6": 3, "21,000": 17, "GPU": 8, "32": 9, "2": 3, "VRAM": 6, "AI": 5, "100,000": 15}  # letters as spoken
words, last = [], 0
for l in T["lines"]:
    ws, s, e = l["text"].split(), l["start"], l["end"]
    if s < last - 0.005 or e <= s: sys.exit(f'times out of order at "{l["text"]}"')
    last = e
    if l.get("words"):
        if len(l["words"]) != len(ws): sys.exit(f'{len(ws)} words but {len(l["words"])} times in "{l["text"]}"')
        words += [{"w": w, "s": round(a, 3), "e": round(b, 3)} for w, (a, b) in zip(ws, l["words"])]; continue
    size = [SPOKEN.get(w.strip(",.?"), len(w.strip(",.?'"))) + 1.6 for w in ws]; p = s
    for w, n in zip(ws, size): d = (e - s) * n / sum(size); words.append({"w": w, "s": round(p, 3), "e": round(p + d, 3)}); p += d
json.dump(words, open(f"{ROOT}/src/words.json", "w"), indent=0)
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"{ROOT}/{T['audio']}", "-ar", "48000", "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
env = [float(np.sqrt((x[i:i + 1600] ** 2).mean())) for i in range(0, len(x), 1600)]; m = max(env)
json.dump([round(v / m, 3) for v in env], open(f"{ROOT}/src/vo_env.json", "w"))
print(len(words), "words, film length", round(words[-1]["e"] + 0.05, 2), "s")
