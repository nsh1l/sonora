// Publish only the browser application, never iOS source, checks or repository metadata.
// The browser bundle is committed at src/app.js (WKWebView loads it straight from the app bundle);
// rebuilding here keeps dist/ and the committed bundle identical.
import {mkdir, copyFile, rm, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root = new URL('./', import.meta.url);
const out = new URL('./dist/', root);
await rm(out, {recursive:true, force:true});
// Bun 1.4 keeps Bun.build in-memory; write the single IIFE bundle where index.html and the iOS app expect it.
// checks/bundle-check.mjs rebuilds with the same entrypoint path and compares bytes, so keep this form stable.
const bundle = await Bun.build({entrypoints:[fileURLToPath(new URL('src/main.ts', root))], target:'browser', format:'iife'});
if (!bundle.success || bundle.logs.length) throw Error('bundle failed: ' + bundle.logs.join('\n'));
await writeFile(new URL('src/app.js', root), await bundle.outputs[0].text());
await mkdir(new URL('icons/', out), {recursive:true});
await mkdir(new URL('samples/', out), {recursive:true});
await mkdir(new URL('src/', out), {recursive:true});
for (const name of ['samples/september-14.mp3', 'index.html', 'og.jpg', 'privacy.html', 'support.html', 'i18n.js', 'native-bridge.js', 'pwa.mjs', 'sw.js', 'hls.light.min.js', 'manifest.webmanifest', '_headers', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'src/app.js', 'src/app.css']) {
  await copyFile(new URL(name, root), new URL(name, out));
}
console.log('Built SONORA browser-only assets in dist/');
