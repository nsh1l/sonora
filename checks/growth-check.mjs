import {strict as assert} from 'node:assert';
import vm from 'node:vm';

// Static adoption contract for the growth layer: ?scene= deep link, Share frame, Record clip, link-preview meta.
// The adoption code lives in its own ES module file src/adoption.js: the mock harnesses that execute the
// classic renderer sources never run it, and deferred module execution guarantees setStyle exists before the
// deep link applies. shortcut: static source contract only; live share-sheet and MediaRecorder behavior stays
// a parent-side browser follow-up, not faked here.
const read = name => Bun.file(new URL('../' + name, import.meta.url)).text();
const [html, i18n, build, sw, css, app] = await Promise.all([read('index.html'), read('i18n.js'), read('build.mjs'), read('sw.js'), read('src/app.css'), read('src/app.js')]);

const flatten=ts=>new Bun.Transpiler({loader:'ts'}).transformSync(ts).replace(/^import[^\n]*\n/gm,'').replace(/^export(?=\s*(?:let|const|var|function|class))/gm,'').replace(/^export\s*\{[^}]*\};?\s*$/gm,'');
const renderer = (await Promise.all(['src/ui.ts', 'src/audio.ts', ...['bloom', 'orbit', 'cymatic', 'tide', 'velvet', 'enso', 'dice', 'dub', 'datamosh'].map(s => `src/styles/${s}.ts`), 'src/main.ts', 'src/link.ts'].map(read))).map(flatten).join('\n');
const growth = flatten(await read('src/adoption.ts'));
// Parse guard: no mock harness executes this block, so prove it at least compiles.
new vm.Script(growth);

// Isolation and ordering: the renderer stays classic scripts; the growth module follows the renderer script tag.
assert.match(renderer, /window\.SONORA\.setStyle\s*=\s*\(value\)\s*=>/, 'the renderer must keep the scene switch for the mock harnesses');
assert.ok(html.indexOf('<script src="src/app.js">') > html.indexOf('<script src="native-bridge.js">'), 'the bundle must load after the bridge');
assert.ok(renderer.includes('initAdoption?.()'), 'the renderer must call the adoption init last');
assert.ok(app.includes('shareFrame'), 'the committed bundle must include the adoption layer');

// (a) Deep link: parsed once, strictly allow-listed, applied through the existing scene switch.
assert.match(growth, /new URLSearchParams\(location\.search\)\.get\(['\"]scene['\"]\)/, 'the deep link must parse ?scene= once via URLSearchParams');
const tuple = /\[\s*(['\"])bloom\1,\s*(['\"])orbit\2,\s*(['\"])tide\3,\s*(['\"])dub\4,\s*(['\"])datamosh\5,\s*(['\"])cymatic\6,\s*(['\"])dice\7,\s*(['\"])velvet\8,\s*(['\"])enso\9\s*\]/;
assert.equal(growth.match(tuple)?.[1], renderer.match(tuple)?.[1], 'the deep-link allowlist must exactly match the renderer scene list');
assert.ok(growth.includes('window.SONORA.setStyle(linked)'), 'a valid deep link must call the existing setStyle');
assert.ok(!growth.includes('history.') && !growth.includes('replaceState'), 'the deep link must not rewrite or clean the URL');

// (b) Share frame: PNG blob, native file share with the current scene URL, download fallback.
assert.match(html, /<button class="file-btn" id="shareFrame" type="button" data-i18n="share\.frame">Share frame<\/button>/);
assert.ok(growth.includes('artCanvas.toBlob('), 'share frame must export the canvas via toBlob');
assert.match(growth, /navigator\.canShare\(\{\s*files:\s*\[image\]\s*\}\)/, 'share frame must gate on navigator.canShare({files})');
assert.match(growth, /navigator\.share\(\{\s*files:\s*\[image\],\s*title:\s*(['\"])SONORA\1,\s*text:\s*t\(['\"]brand\.tagline['\"]\),\s*url:\s*location\.origin\s*\+\s*['\"]\/\?scene=['\"]\s*\+/, 'the share payload must carry the file, title, tagline and a scene URL');
assert.ok(/anchor\.download\s*=\s*['"]sonora-frame\.png['"]/.test(growth) && growth.includes('URL.revokeObjectURL(anchor.href)'), 'without file sharing the PNG must fall back to a download');
const order = [html.indexOf('id="shareFrame"'), html.indexOf('id="recordClip"'), html.indexOf('class="hint"')];
assert.ok(order.every(index => index >= 0) && order[0] < order[1] && order[1] < order[2], 'Share frame then Record clip must sit in .tools before the hint div');

// (c) Record clip: 30 fps canvas capture plus an additive audio tap, MIME preference, 30 s cap, pressed toggle.
assert.match(html, /<button class="file-btn" id="recordClip" type="button" aria-pressed="false" data-i18n="record\.clip">Record clip<\/button>/);
assert.match(renderer, /analyser\.connect\(ac\.destination\);\s*recordDest\s*=\s*ac\.createMediaStreamDestination\(\);\s*source\.connect\(recordDest\);/, 'record audio must come from a MediaStreamAudioDestinationNode added after the audible path');
assert.match(renderer, /let\s+analyser,\s*data,\s*recordDest/, 'recordDest must join the module analyser state');
assert.match(renderer, /SONORA\.recordTracks\s*=\s*\(\)\s*=>\s*recordDest\s*\?\s*recordDest\.stream\.getAudioTracks\(\)\s*:\s*\[\]/, 'record audio must be exposed only through the recordTracks accessor');
assert.match(growth, /(['\"])video\/mp4\1[\s\S]{0,40}\1video\/webm;codecs=vp9,opus\1[\s\S]{0,40}\1video\/webm\1/, 'MIME choice must prefer mp4, then vp9/opus webm, then webm');
assert.ok(growth.includes('MediaRecorder.isTypeSupported(mime)') && /download\s*=\s*['\"]sonora-clip\.['\"]\s*\+\s*type\[1\]/.test(growth), 'the recorded file name must follow the chosen MIME type');
assert.ok(/CLIP_MAX_MS\s*=\s*30000/.test(growth) && /setTimeout\(stop,\s*CLIP_MAX_MS\)/.test(growth), 'recording must be capped by a single 30 s constant');
assert.ok(/recordClip\.setAttribute\(\s*['\"]aria-pressed['\"],\s*['\"]true['\"]\)/.test(growth) && /recordClip\.setAttribute\(\s*['\"]aria-pressed['\"],\s*['\"]false['\"]\)/.test(growth), 'record clip must toggle aria-pressed');
assert.ok(/t\(\s*['\"]record\.stop['\"]\)/.test(growth) && /t\(\s*['\"]record\.clip['\"]\)/.test(growth), 'the button label must swap to Stop while recording');
assert.ok(/recordTracks\?\.\(\)\s*\?\?\s*\[\]/.test(growth) && growth.includes('stream.addTrack(track)'), 'no audio tracks yet must record video-only');
assert.ok(/typeof\s+MediaRecorder\s*===\s*['\"]function['\"]/.test(growth) && /typeof\s+artCanvas\.captureStream\s*===\s*['\"]function['\"]/.test(growth) && /recordClip\.hidden\s*=\s*true/.test(growth), 'unsupported browsers must keep the button hidden');
assert.ok(growth.includes('artCanvas.captureStream(30)'), 'the canvas must be captured at 30 fps');

// (d) Link preview: absolute og:image, large summary card, og.jpg shipped but never precached.
assert.match(html, /<meta property="og:title" content="SONORA">/);
assert.match(html, /<meta property="og:type" content="website">/);
assert.match(html, /<meta property="og:image" content="https:\/\/sonora\.alwaysyesterday\.party\/og\.jpg">/);
assert.match(html, /<meta property="og:image:width" content="1200">/);
assert.match(html, /<meta property="og:image:height" content="630">/);
assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
assert.equal(html.match(/<meta property="og:description" content="([^"]+)">/)?.[1], i18n.match(/"welcome\.description":\s*"([^"]+)"/)?.[1], 'og:description must reuse the welcome.description copy');
assert(build.includes("'og.jpg'"), 'og.jpg must ship in the build copy list');
assert(!sw.includes('og.jpg'), 'og.jpg must not enter the offline shell precache');
assert(await Bun.file(new URL('../og.jpg', import.meta.url)).exists(), 'og.jpg must exist at the repository root');

// (e) Catalog keys for the new controls.
for (const [key, text] of [['share.frame', 'Share frame'], ['record.clip', 'Record clip'], ['record.stop', 'Stop']])
  assert.equal(i18n.match(new RegExp(`"${key.replace('.', '\\.')}"\\s*:\\s*"([^"]+)"`))?.[1], text, `catalog key ${key}`);

// (f) No motion is added to canvas or audio paths, and the growth block adds no motion tokens at all.
function rules(css) {
  let i = 0;
  const walk = media => {
    const items = [];
    let buf = '';
    while (i < css.length) {
      const c = css[i++];
      if (c === '{') {
        const sel = buf.trim();
        buf = '';
        if (sel.startsWith('@media')) items.push(...walk(sel));
        else if (sel.startsWith('@keyframes')) items.push({sel, frames: walk(media), media});
        else {
          let decls = '', depth = 1;
          while (i < css.length && depth > 0) {
            const d = css[i++];
            if (d === '{') { depth++; decls += d; }
            else if (d === '}') { if (--depth === 0) break; decls += d; }
            else decls += d;
          }
          items.push({sel, decls: decls.trim(), media});
        }
      } else if (c === '}') break;
      else buf += c;
    }
    return items;
  };
  return walk(null);
}
const all = [];
all.push(...rules(css.replace(/\/\*[\s\S]*?\*\//g, '')));
const critical = part => /(^|[^A-Za-z0-9_-])(canvas|#art|#audio|audio)([^A-Za-z0-9_-]|$)/.test(part);
for (const rule of all) {
  if (!rule.decls || (rule.sel ?? '').startsWith('@')) continue;
  if (!(rule.sel ?? '').split(',').some(critical)) continue;
  const decls = rule.decls.replace(/(transition|animation):none[^;]*;?/g, '');
  assert(!/(transition|animation)[^-a-z]/.test(decls), `no motion may be added to canvas or audio paths: ${rule.sel}`);
}
assert(!/transition|animation/.test(growth), 'the growth block must not introduce any transition or animation');

console.log('PASS: growth adoption — nine-scene deep link through setStyle, Share frame PNG with share/download fallback, Record clip 30 fps with a 30 s cap, aria toggle, additive MediaStreamAudioDestination tap and hidden fallbacks, absolute og.jpg preview card shipped but not precached, three catalog keys, canvas and audio paths motion-free');
