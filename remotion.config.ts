// Settings for `npm run studio` and `npm run render` on a normal computer with a graphics card.
import {Config} from '@remotion/cli/config';
Config.setChromiumOpenGlRenderer('angle');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(96);
Config.setCrf(16);
Config.setConcurrency(2);
Config.setDelayRenderTimeoutInMilliseconds(240000);
Config.setOverwriteOutput(true);
