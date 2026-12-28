# GPU Short

A 64 second vertical 3D video (1080 x 1920, 30 fps) about what a GPU is, built from nothing: from your eye, down to one pixel, then a tiny calculator, 21,000 of them, a boss, memory, cooling, a graphics card, a building full of them, and back to your eye. The last frame runs into the first one, so it loops.

Everything on screen is drawn in code with three.js inside Remotion, and every sound is made in code. It follows the style of [chip-short](https://github.com/jryebread/chip-short).

## Watch it and render it
You need [Node.js](https://nodejs.org) 20 or newer and a computer with a graphics card.
```
git clone -b claude/gpu-short-pzay29 https://github.com/jryebread/gpu-short
cd gpu-short
npm install
npm run studio     # opens the film in your browser so you can scrub through it
npm run quick      # fast half size version -> out/gpu-short-quick.mp4
npm run render     # the final video        -> out/gpu-short.mp4
```
The first render downloads its own copy of Chrome. If a render runs out of graphics memory, set `setConcurrency(1)` in `remotion.config.ts`. For a faster final render with less motion blur, lower `quality` in `settings/final.json`.

**Not tested yet:** a full render. On the machine that wrote this, Remotion Studio starts from a fresh copy of this repo, but there was no Chrome to watch or render the film with. Frames from every scene were drawn and looked at with a separate WebGL setup instead. Scrub through it once in `npm run studio` before you plan around it.

## Put in your own voice
The voice in here is a rough computer voice that only holds the timing. The text to read is in `docs/narration.txt`.

You need Python 3 with numpy, and ffmpeg (`brew install ffmpeg` and `pip3 install numpy` on a Mac).

1. Save your recording as `public/voice.wav`. For another name or an mp3, change `"audio"` in `voice/timing.json`.
2. In `voice/timing.json`, set `start` and `end` (in seconds) of every line to where you say it. There are 39 lines, already split.
3. Run `npm run retime`.

That one command moves every shot, caption, label, sound effect and the music to your voice. Nothing else needs editing.

If you, or an AI, have exact times for every word, add them to a line and they win over the estimate:
```
{"text": "that's a core,", "start": 11.68, "end": 12.37, "words": [[11.68, 11.98], [11.98, 12.04], [12.04, 12.37]]}
```
If you change the words, change them in `voice/script.json`, `voice/timing.json` and the caption list at the top of `src/overlay2d.ts`. Shots look for phrases such as `cue("that's a GPU")`, so a phrase that is gone stops the film with a message that names it.

## Where things are
| What | Where |
| --- | --- |
| Captions and part names: words, size, position | top of `src/overlay2d.ts` |
| One file per section of the film | `src/acts/` |
| Every 3D model | `src/models/` |
| Motion blur, depth of field, bloom, grade | `src/kit/film-renderer.ts` |
| Colors and lights | `src/kit/studio.ts` |
| Loudness of voice, music and effects | top of `audio/mix.py` |
| Script with the reason for each beat | `docs/script.md` |
| Research and sources | `docs/research.md` |

To render without captions, set `"captions": false` in `settings/final.json`.

## Credits
`src/kit/motion`, `src/kit/realism`, `audio/dsp.py` and `audio/designed.py` come from cstack (MIT, Copyright (c) 2026 Charles Zheng, see `LICENSE-cstack`). In `audio/dsp.py` the filters were rewritten so that numpy is all it needs. The font is Inter (SIL Open Font License). NVIDIA and the RTX 5090 are named as facts; NVIDIA has not endorsed this video.
