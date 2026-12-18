import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
const serveUrl = await bundle({entryPoint: 'src/index.ts'});
const comp = await selectComposition({serveUrl, id: 'Preview'});
const frames = [59, 182, 328, 458, 565, 682, 793, 905, 1026, 1144, 1251, 1379, 1517, 1605, 1702];
for (let i = 0; i < frames.length; i++) {
  await renderStill({composition: comp, serveUrl, output: `../still/t${String(i+1).padStart(2,'0')}.png`, frame: frames[i], chromiumOptions: {gl: 'swangle'}});
  console.log('still', i + 1);
}
