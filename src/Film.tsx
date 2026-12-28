import '@fontsource-variable/inter';
import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import * as T from 'three';
import {ACTS, type ActName, FPS} from './lib';
import {Act, BuildAct, FilmRenderer} from './kit/film-renderer.ts';
import {studioEnv} from './kit/studio.ts';
import {drawOverlay} from './overlay2d.ts';
import {hook} from './acts/hook.ts';
import {coreAct} from './acts/core.ts';
import {many} from './acts/many.ts';
import {card} from './acts/card.ts';
import {world} from './acts/world.ts';

const BUILD: Record<ActName, BuildAct> = {hook, core: coreAct, many, card, world};
const actAt = (fr: number) => (Object.keys(ACTS) as ActName[]).filter((k) => Math.round(ACTS[k][0] * FPS) <= fr).pop()!;

// One canvas for the whole film. Acts are built when first needed and kept until another act starts.
const Stage: React.FC<{fr: number; draft: boolean; quality: number}> = ({fr, draft, quality}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const st = useRef<{gl: T.WebGLRenderer; r: FilmRenderer; camera: T.PerspectiveCamera; env: T.Texture; name?: ActName; act?: Act} | null>(null);
  useLayoutEffect(() => {
    if (!st.current) {
      const gl = new T.WebGLRenderer({canvas: ref.current!, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
      const k = draft ? 0.5 : 1;
      gl.setPixelRatio(1); gl.setSize(1080 * k, 1920 * k, false); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
      st.current = {gl, r: new FilmRenderer(gl, 1080 * k, 1920 * k), camera: new T.PerspectiveCamera(35, 9 / 16, 0.05, 200), env: studioEnv(gl)};
    }
    const s = st.current, name = actAt(fr);
    if (s.name !== name) {
      s.act?.dispose?.(); s.act?.scene.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); for (const x of [m.material].flat()) x?.dispose(); });
      s.camera = new T.PerspectiveCamera(35, 9 / 16, 0.05, 200);
      s.act = BUILD[name]({gl: s.gl, camera: s.camera, env: s.env}); s.act.scene.environment ??= s.env; s.name = name;
    }
    s.r.render(fr, s.act!, s.camera, quality);
  }, [fr, draft, quality]);
  return <canvas ref={ref} style={{position: 'absolute', width: 1080, height: 1920, display: 'block'}} />;
};

const Overlay: React.FC<{fr: number; captions: boolean}> = ({fr, captions}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const x = ref.current!.getContext('2d')!; x.clearRect(0, 0, 1080, 1920); drawOverlay(x, fr, captions); }, [fr, captions]);
  return <canvas ref={ref} width={1080} height={1920} style={{position: 'absolute', width: 1080, height: 1920}} />;
};

export const Film: React.FC<{captions: boolean; draft: boolean; mix: boolean; quality: number}> = ({captions, draft, mix, quality}) => {
  const fr = useCurrentFrame();
  const [h] = useState(() => delayRender('fonts'));
  const [ready, setReady] = useState(false); // numbers and words are drawn into textures, so the canvas waits for the font
  useEffect(() => { Promise.all([500, 600, 700, 800].map((w) => document.fonts.load(`${w} 60px "Inter Variable"`))).then(() => setReady(true)); }, []);
  useEffect(() => { if (ready) continueRender(h); }, [ready, h]);
  return (
    <AbsoluteFill style={{background: '#05070b'}}>
      {ready && <Stage fr={fr} draft={draft} quality={quality} />}
      {ready && <Overlay fr={fr} captions={captions} />}
      <Audio src={staticFile(mix ? 'mix.wav' : 'voice.wav')} />
    </AbsoluteFill>
  );
};
