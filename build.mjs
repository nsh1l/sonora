// Publish only the browser application, never iOS source, checks or repository metadata.
import {mkdir, copyFile, rm} from 'node:fs/promises';
const root = new URL('./', import.meta.url);
const out = new URL('./dist/', root);
await rm(out, {recursive:true, force:true});
await mkdir(new URL('icons/', out), {recursive:true});
await mkdir(new URL('samples/', out), {recursive:true});
await mkdir(new URL('src/styles/', out), {recursive:true});
const srcFiles = ['src/app.css', 'src/fullscreen.js', 'src/ui.js', 'src/audio.js', 'src/main.js', 'src/link.js', 'src/adoption.js', ...['bloom','orbit','cymatic','tide','velvet','enso','dice','dub','datamosh'].map(name => `src/styles/${name}.js`)];
for (const name of ['samples/september-14.mp3', 'index.html', 'og.jpg', 'privacy.html', 'support.html', 'i18n.js', 'native-bridge.js', 'pwa.mjs', 'sw.js', 'hls.light.min.js', 'manifest.webmanifest', '_headers', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', ...srcFiles]) {
  await copyFile(new URL(name, root), new URL(name, out));
}
console.log('Built SONORA browser-only assets in dist/');
