import {strict as assert} from 'node:assert';

// The committed browser bundle must be exactly what the sources build to, and the page must load it.
// iOS bundles src/app.js directly (WKWebView), so a stale committed bundle would ship old renderer code.
const read = name => Bun.file(new URL('../' + name, import.meta.url)).text();
import {fileURLToPath} from 'node:url';
const built = await Bun.build({entrypoints:[fileURLToPath(new URL('../src/main.ts', import.meta.url))], target:'browser', format:'iife'});
const fresh = await built.outputs[0].text();
const committed = await read('src/app.js');
assert.equal(fresh, committed, 'src/app.js is stale: run bun build.mjs and commit the regenerated bundle');
const html = await read('index.html');
assert(html.includes('<script src="src/app.js"></script>'), 'index.html must load the committed bundle');
assert(html.includes('<link rel="stylesheet" href="src/app.css">'), 'index.html must load the stylesheet');
for (const name of ['build.mjs','server.mjs']) {
  const manifest = await read(name);
  assert(manifest.includes("'src/app.js'") && manifest.includes("'src/app.css'"), `${name} must ship the bundle and stylesheet`);
}
console.log('PASS: committed src/app.js matches a fresh build; index.html, build.mjs and server.mjs ship the bundle');
