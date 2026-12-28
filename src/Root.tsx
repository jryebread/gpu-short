import React from 'react';
import {Composition} from 'remotion';
import {Film} from './Film';
import {FPS, TOTAL} from './lib';
export const Root: React.FC = () => (
  <Composition id="Film" component={Film} width={1080} height={1920} fps={FPS} durationInFrames={TOTAL} defaultProps={{captions: true, draft: false, mix: true, quality: 1}} />
);
