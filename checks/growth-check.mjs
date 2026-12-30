import {strict as assert} from 'node:assert';
import vm from 'node:vm';

// Static adoption contract for the growth layer: ?scene= deep link, Share frame, Record clip, link-preview meta.
// The adoption code lives in its own <script type="module"> block: the mock harnesses that execute the last
// classic renderer block never run it, and deferred module execution guarantees setStyle exists before the
// deep link applies. shortcut: static source contract only; live share-sheet and MediaRecorder behavior stays
// a parent-side browser follow-up, not faked here.
const read = name => Bun.file(new URL('../' + name, import.meta.url)).text();
const [html, i18n, build, sw] = await Promise.all([read('index.html'), read('i18n.js'), read('build.mjs'), read('sw.js')]);

const classic = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
const renderer = classic.at(-1);
const growthMatch = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].find(match => match[1].includes('shareFrame'));
assert(growthMatch, 'the adoption code must live in its own module block');
const growth = growthMatch[1];
// Parse guard: no mock harness executes this block, so prove it at least compiles.
new vm.Script(growth);

// Isolation and ordering: the renderer stays the last classic block; the growth module follows it.
assert.ok(renderer.includes('window.SONORA.setStyle=(value)=>'), 'the renderer must remain the last classic script block for the mock harnesses');
assert.ok(growthMatch.index > html.indexOf('window.SONORA.setStyle=(value)=>'), 'the growth block must be placed after the main renderer block');

// (a) Deep link: parsed once, strictly allow-listed, applied through the existing scene switch.
assert.ok(growth.includes("new URLSearchParams(location.search).get('scene')"), 'the deep link must parse ?scene= once via URLSearchParams');
const tuple = /\[('bloom','orbit','tide','dub','datamosh','cymatic','dice','velvet','enso')\]/;
assert.equal(growth.match(tuple)?.[1], renderer.match(tuple)?.[1], 'the deep-link allowlist must exactly match the renderer scene list');
assert.ok(growth.includes('window.SONORA.setStyle(linked)'), 'a valid deep link must call the existing setStyle');
assert.ok(!growth.includes('history.') && !growth.includes('replaceState'), 'the deep link must not rewrite or clean the URL');

// (b) Share frame: PNG blob, native file share with the current scene URL, download fallback.
assert.match(html, /<button class="file-btn" id="shareFrame" type="button" data-i18n="share\.frame">Share frame<\/button>/);
assert.ok(growth.includes('art.toBlob('), 'share frame must export the canvas via toBlob');
assert.ok(growth.includes('navigator.canShare({files:[image]})'), 'share frame must gate on navigator.canShare({files})');
assert.ok(growth.includes("navigator.share({files:[image],title:'SONORA',text:t('brand.tagline'),url:location.origin+'/?scene='+"), 'the share payload must carry the file, title, tagline and a scene URL');
assert.ok(growth.includes("anchor.download='sonora-frame.png'") && growth.includes('URL.revokeObjectURL(anchor.href)'), 'without file sharing the PNG must fall back to a download');
const order = [html.indexOf('id="shareFrame"'), html.indexOf('id="recordClip"'), html.indexOf('class="hint"')];
assert.ok(order.every(index => index >= 0) && order[0] < order[1] && order[1] < order[2], 'Share frame then Record clip must sit in .tools before the hint div');

// (c) Record clip: 30 fps canvas capture plus an additive audio tap, MIME preference, 30 s cap, pressed toggle.
assert.match(html, /<button class="file-btn" id="recordClip" type="button" aria-pressed="false" data-i18n="record\.clip">Record clip<\/button>/);
assert.match(renderer, /analyser\.connect\(ac\.destination\);recordDest=ac\.createMediaStreamDestination\(\);source\.connect\(recordDest\);/, 'record audio must come from a MediaStreamAudioDestinationNode added after the audible path');
assert.ok(renderer.includes('let analyser,data,recordDest,'), 'recordDest must join the module analyser state');
assert.ok(renderer.includes('window.SONORA.recordTracks=()=>recordDest?recordDest.stream.getAudioTracks():[]'), 'record audio must be exposed only through the recordTracks accessor');
assert.match(growth, /'video\/mp4'[\s\S]{0,30}'video\/webm;codecs=vp9,opus'[\s\S]{0,30}'video\/webm'/, 'MIME choice must prefer mp4, then vp9/opus webm, then webm');
assert.ok(growth.includes('MediaRecorder.isTypeSupported(mime)') && growth.includes("download='sonora-clip.'+type[1]"), 'the recorded file name must follow the chosen MIME type');
assert.ok(growth.includes('CLIP_MAX_MS=30000') && growth.includes('timer=setTimeout(stop,CLIP_MAX_MS)'), 'recording must be capped by a single 30 s constant');
assert.ok(growth.includes("recordClip.setAttribute('aria-pressed','true')") && growth.includes("recordClip.setAttribute('aria-pressed','false')"), 'record clip must toggle aria-pressed');
assert.ok(growth.includes("t('record.stop')") && growth.includes("t('record.clip')"), 'the button label must swap to Stop while recording');
assert.ok(growth.includes('window.SONORA.recordTracks?.()??[]') && growth.includes('stream.addTrack(track)'), 'no audio tracks yet must record video-only');
assert.ok(growth.includes("typeof MediaRecorder==='function'") && growth.includes("typeof art.captureStream==='function'") && growth.includes('recordClip.hidden=true'), 'unsupported browsers must keep the button hidden');
assert.ok(growth.includes('art.captureStream(30)'), 'the canvas must be captured at 30 fps');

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
for (const block of html.matchAll(/<style>([\s\S]*?)<\/style>/g)) all.push(...rules(block[1].replace(/\/\*[\s\S]*?\*\//g, '')));
const critical = part => /(^|[^A-Za-z0-9_-])(canvas|#art|#audio|audio)([^A-Za-z0-9_-]|$)/.test(part);
for (const rule of all) {
  if (!rule.decls || (rule.sel ?? '').startsWith('@')) continue;
  if (!(rule.sel ?? '').split(',').some(critical)) continue;
  const decls = rule.decls.replace(/(transition|animation):none[^;]*;?/g, '');
  assert(!/(transition|animation)[^-a-z]/.test(decls), `no motion may be added to canvas or audio paths: ${rule.sel}`);
}
assert(!/transition|animation/.test(growth), 'the growth block must not introduce any transition or animation');

console.log('PASS: growth adoption — nine-scene deep link through setStyle, Share frame PNG with share/download fallback, Record clip 30 fps with a 30 s cap, aria toggle, additive MediaStreamAudioDestination tap and hidden fallbacks, absolute og.jpg preview card shipped but not precached, three catalog keys, canvas and audio paths motion-free');
