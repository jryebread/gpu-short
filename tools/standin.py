"""Stand-in voice for previewing, from voice/script.json, made with SVOX Pico (Ubuntu: apt install libttspico-utils).
Writes public/voice.wav and voice/timing.json. You do not need this once you have your own recording: see README.
usage: python3 tools/standin.py"""
import json, os, subprocess, tempfile, wave
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SR = 48000; SPEED = 113
SAY = {"4K": "four K", "GPU": "G P U", "VRAM": "V ram", "AI": "A I", "21,000": "twenty one thousand", "100,000": "a hundred thousand", "120": "a hundred and twenty"}
out, lines, t = [np.zeros(int(0.03 * SR), np.float32)], [], 0.03
for l in json.load(open(f"{ROOT}/voice/script.json"))["lines"]:
    said = " ".join(SAY.get(w.strip(",.?"), w.strip(",.?")) + w[len(w.rstrip(",.?")):] for w in l["text"].split())
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(["pico2wave", "-l", "en-US", "-w", f"{d}/a.wav", f"<speed level='{SPEED}'>{said}</speed>"], check=True)
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{d}/a.wav", "-af", "highpass=f=70,treble=g=3:f=5000", "-ar", str(SR), "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).copy(); on = np.where(np.abs(x) > 0.012)[0]; x = x[max(0, on[0] - 480): on[-1] + 1400]
    n = 300; x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    d = len(x) / SR; lines.append({"text": l["text"], "start": round(t + 0.01, 3), "end": round(t + d - 0.03, 3)})
    out += [x, np.zeros(int(l["gap"] * SR), np.float32)]; t = sum(map(len, out)) / SR
x = np.concatenate(out); x *= 0.8 / np.abs(x).max()
with wave.open(f"{ROOT}/public/voice.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
body = ",\n".join("    " + json.dumps(l) for l in lines)
open(f"{ROOT}/voice/timing.json", "w").write('{\n  "audio": "public/voice.wav",\n  "lines": [\n' + body + "\n  ]\n}\n")
print(f"{len(lines)} lines, {t:.2f} s. Now run: python3 tools/retime.py")
