import {strict as assert} from 'node:assert';
import vm from 'node:vm';

// Link source: URL validation, embed construction, deterministic playback-position art, source-switch
// clearing and catalog coverage, executed against the real inline renderer in a small DOM.
// No network: SC.Widget and Mixcloud postMessage traffic are stubs, and no script tag ever executes.
const html = await Bun.file(new URL('../index.html', import.meta.url)).text();
// The renderer moved out of index.html in the phase-1 split; load the classic script sources in page order.
const readSrc=name=>Bun.file(new URL('../'+name,import.meta.url)).text();
const flatten=ts=>new Bun.Transpiler({loader:'ts'}).transformSync(ts).replace(/^import[^\n]*\n/gm,'').replace(/^export(?=\s*(?:let|const|var|function|class))/gm,'').replace(/^export\s*\{[^}]*\};?\s*$/gm,'');
const readFlat=async name=>flatten(await readSrc(name));
const css=await Bun.file(new URL('../src/app.css',import.meta.url)).text();
const renderer=(await Promise.all(['src/ui.ts','src/audio.ts',...['bloom','orbit','cymatic','tide','velvet','enso','dice','dub','datamosh'].map(s=>`src/styles/${s}.ts`),'src/main.ts','src/link.ts'].map(readFlat))).join('\n')+'\n// Adoption runs separately in the browser; mock harnesses stub it out.\nfunction initAdoption(){}';

class Element {
  constructor(){this.listeners={};this.textContent='';this.disabled=false;this.hidden=false;this.value='';this.files=[];this.children=[];this.attributes={};}
  addEventListener(name,fn){(this.listeners[name]??=[]).push(fn);}
  fire(name,event={}){for(const fn of this.listeners[name]??[])fn(event);}
  append(...kids){this.children.push(...kids);}
  replaceChildren(...kids){this.children=kids;}
  setAttribute(name,value){this.attributes[name]=value;}
  removeAttribute(name){delete this.attributes[name];delete this[name];}
  matches(){return false;}
}
const ids = ['art','audio','audioFile','play','seek','state','welcome','trackName','trackSub','back','forward','duration','current','scene','sampleTrack','frameRate','performance','performanceToggle','performanceControls','performanceEdit','performanceHold','performanceDensity','performanceRelease','linkUrl','linkLoad','linkClear','linkWidget','recordClip'];
const elements = new Map(ids.map(id => [id, new Element()]));
const points = [], posts = [], timeouts = [], windowEvents = new Map(), bodyClasses = new Set();
const context = {save(){},restore(){},translate(){},rotate(){},scale(){},fillRect(){},clearRect(){},setTransform(){},beginPath(){},closePath(){},fill(){},stroke(){},quadraticCurveTo(){},arc(){},moveTo(x,y){points.push([x,y]);},lineTo(x,y){points.push([x,y]);}};
const canvas = elements.get('art');
Object.assign(canvas,{clientWidth:640,clientHeight:400,getContext:()=>context,getBoundingClientRect:()=>({width:640,height:400})});
const audio = elements.get('audio');
Object.assign(audio,{paused:true,currentTime:0,duration:180,load(){},pause(){audio.paused=true;audio.fire('pause');},play(){audio.paused=false;audio.fire('play');return Promise.resolve();}});
let clock = 0;
const document = {
  body:{classList:{contains:name=>bodyClasses.has(name),toggle:(name,on)=>on?bodyClasses.add(name):bodyClasses.delete(name)}},
  querySelector:selector=>elements.get(selector.slice(1))||null,
  createElement:name=>{const el=new Element();if(name==='iframe')el.contentWindow={postMessage:(data,origin)=>posts.push([data,origin])};return el;},
  createElementNS:()=>new Element()
};
const SandboxURL = class extends URL {};
SandboxURL.createObjectURL = () => 'blob:local';
SandboxURL.revokeObjectURL = () => {};
const sandbox = {
  document, matchMedia:()=>({matches:sandbox.__reduced===true}), ResizeObserver:class{observe(){}},
  requestAnimationFrame:()=>0, devicePixelRatio:1, performance:{now:()=>clock},
  URL:SandboxURL,
  AudioContext:class{constructor(){this.destination={};}createMediaElementSource(){return{connect(){}}}createMediaStreamDestination(){return{stream:{getAudioTracks:()=>[]}}}createAnalyser(){return{context:this,frequencyBinCount:512,connect(){},getByteFrequencyData(){}}}async resume(){}},
  Uint8Array,
  setTimeout:fn=>{timeouts.push(fn);return timeouts.length;},
  clearTimeout:()=>{}
};
sandbox.window = sandbox;
sandbox.addEventListener = (name,fn)=>{windowEvents.set(name,fn);};
sandbox.SONORA = {}; // normally created by native-bridge.js or the credits controller
// The relay: fetch fails by default so the widget fallback is exercised; section (8) switches it to a resolved stream.
let relayResponse = {ok: false, status: 502, json: async () => ({})};
sandbox.fetch = () => Promise.resolve(relayResponse);
const hlsInstances = [];
sandbox.Hls = class {
  static isSupported() { return true; }
  static Events = {ERROR: 'error'};
  constructor() { this.handlers = {}; hlsInstances.push(this); }
  on(name, fn) { this.handlers[name] = fn; }
  loadSource(url) { this.source = url; }
  attachMedia(el) { this.media = el; }
  destroy() { this.destroyed = true; }
};
const settle = () => new Promise(r => setTimeout(r, 0)); // let the async relay path run to completion
// Official SoundCloud widget API is pre-provided so the check never requests w.soundcloud.com/api.js.
const scHandlers = new Map();
let scSound = {title:'September',user:{username:'So1loh'},duration:180000};
sandbox.SC = {Widget:class{static Events={READY:'READY',PLAY:'PLAY',PAUSE:'PAUSE',FINISH:'FINISH',PLAY_PROGRESS:'PLAY_PROGRESS'};constructor(frame){this.frame=frame;}bind(name,fn){scHandlers.set(name,fn);}getCurrentSound(cb){cb(scSound);}}};
vm.createContext(sandbox);
vm.runInContext(await Bun.file(new URL('../i18n.js',import.meta.url)).text(),sandbox);
vm.runInContext(renderer+'\nthis.frame=draw;',sandbox);
const {t} = sandbox.SONORA_I18N;
const linkUrl = elements.get('linkUrl'), linkLoad = elements.get('linkLoad'), widget = elements.get('linkWidget');
// Mirror the static hidden attributes the mock did not parse from the HTML.
widget.hidden = true; elements.get('linkClear').hidden = true; elements.get('welcome').hidden = false;
elements.get('recordClip').disabled = false;
const drawArt = () => {points.length=0;sandbox.frame(clock+=16);return JSON.stringify(points);};

// (1) Catalog coverage: every new key resolves and the static fallbacks match exactly, text-only.
for (const key of ['link.input','link.placeholder','link.load','link.clear','link.unsupported','link.loadError','track.link','state.linkReady','state.linkError','state.linkResolving','state.linkReactive','track.reactive'])
  assert.notEqual(t(key),key,'missing catalog key: '+key);
assert.equal(t('link.input'),'SoundCloud or Mixcloud link');
assert.equal(t('link.load'),'Load link');
assert.equal(t('link.clear'),'Close link');
assert.match(html,/data-i18n="link\.load">Load link<\/button>/);
assert.match(html,/data-i18n="link\.clear" hidden>Close link<\/button>/);
assert.match(html,/aria-label="SoundCloud or Mixcloud link" data-i18n-aria-label="link\.input"/);
assert.match(css,/\.sonora-shell\.sonora-local \.tools #linkLoad/,'link UI must be hidden in the native shell');
assert(!renderer.includes('innerHTML'),'link glue must never touch innerHTML');
assert.equal(linkUrl.placeholder,t('link.placeholder'),'placeholder must resolve through the catalog');

// (2) Trust boundary: only https SoundCloud/Mixcloud track or playlist links pass.
for (const bad of ['','not a url','javascript:alert(1)','http://soundcloud.com/a/b','https://example.com/a/b','https://soundcloud.com.evil.com/a/b','https://soundcloud.com','https://soundcloud.com/artist','https://www.mixcloud.com/user/']) {
  linkUrl.value=bad;linkLoad.fire('click');
  assert.ok(!sandbox.__sonoraLink,'rejected link must not build a timeline: '+bad);
  assert.equal(elements.get('trackSub').textContent,t('link.unsupported'),'rejection guidance missing: '+bad);
  assert.equal(widget.hidden,true,'rejected link must not reveal the widget');
}
assert.equal(elements.get('state').textContent,t('state.linkError'),'rejection state missing');

// (3) SoundCloud: relay refused → official embed, widget ownership of playback, record disabled.
linkUrl.value='https://soundcloud.com/artist/track';linkLoad.fire('click');await settle();
const frame = widget.children[0];
assert(frame,'embed iframe missing');
assert.equal(frame.src,'https://w.soundcloud.com/player/?url='+encodeURIComponent('https://soundcloud.com/artist/track')+'&auto_play=false');
assert.equal(frame.title,'SoundCloud player');
assert.equal(sandbox.__sonoraLink.platform,'soundcloud');
assert.equal(widget.hidden,false);
assert.equal(elements.get('linkClear').hidden,false,'an active link needs a visible Close control');
assert.equal(elements.get('trackName').textContent,'SoundCloud');
assert.equal(elements.get('trackSub').textContent,t('track.link'));
assert.equal(elements.get('state').textContent,t('state.linkReady'));
assert.equal(elements.get('recordClip').disabled,true,'record clip must be disabled for link sources');
assert.equal(elements.get('play').disabled,true,'local transport must yield to the widget');
assert.equal(elements.get('seek').disabled,true,'local seek must yield to the widget');
assert.equal(audio.paused,true,'local audio must stop when a link loads');
assert.equal(audio.src,undefined,'local audio source must be cleared');
timeouts.at(-1)(); // watchdog before any handshake
assert.equal(elements.get('state').textContent,t('state.linkError'),'silent handshake must become a plain error state');
assert.equal(elements.get('trackSub').textContent,t('link.loadError'));
assert.equal(widget.children.length,1,'error state must keep the embed visible');

// (4) SC.Widget events drive the timeline; art is deterministic playback-position drawing.
scHandlers.get('READY')();
assert.equal(elements.get('trackName').textContent,'September');
assert.equal(elements.get('trackSub').textContent,'So1loh · '+t('track.link'));
assert.equal(sandbox.__sonoraLink.duration,180);
assert.notEqual(elements.get('state').textContent,t('state.linkError'),'late READY must clear the error state');
scHandlers.get('PLAY')();
assert.equal(sandbox.__sonoraLink.playing,true);
assert.equal(elements.get('state').textContent,t('state.playing'));
scHandlers.get('PLAY_PROGRESS')({relativePosition:.5});
assert.equal(sandbox.__sonoraLink.position,90);
const moving = drawArt();
assert.notEqual(drawArt(),moving,'playing link art must advance smoothly between widget progress events');
clock+=1000; // the widget reports no progress for a second: wall-clock interpolation keeps the art moving
assert.notEqual(drawArt(),moving,'art must keep advancing while the widget is silent');
scHandlers.get('PLAY_PROGRESS')({relativePosition:.5});
assert.equal(sandbox.__sonoraLink.position,90,'official progress must snap the timeline back');
scHandlers.get('PLAY_PROGRESS')({relativePosition:.6});
assert.equal(sandbox.__sonoraLink.position,108);
assert.notEqual(drawArt(),moving,'playback position must alter the drawing');
scHandlers.get('PAUSE')();
assert.equal(sandbox.__sonoraLink.playing,false);
assert.equal(elements.get('state').textContent,t('state.paused'));
const paused = drawArt();
assert.equal(drawArt(),paused,'paused link must hold its frame');
scHandlers.get('FINISH')();
assert.equal(sandbox.__sonoraLink.position,180);
assert.equal(sandbox.__sonoraLink.playing,false);
assert.equal(elements.get('state').textContent,t('state.ended'));

// (5) Link art equals the Apple playback-position art at the same position.
const activeLink = sandbox.__sonoraLink;
activeLink.playing=false;activeLink.position=90; // a paused link draws the pure position art
const linkArt=drawArt();
sandbox.__sonoraLink = null;
sandbox.__sonoraNative = {mode:'apple',generation:1,bands:[.2,.3,.4],rms:.2,timeline:{playing:true,position:90,duration:180,track:'parity'}};
assert.equal(drawArt(),linkArt,'link art must equal Apple playback-position art at the same position');
sandbox.__sonoraNative = null;
sandbox.__sonoraLink = activeLink;
sandbox.__reduced = true;
const frozen = drawArt();
sandbox.__sonoraLink.position = 42;
assert.equal(drawArt(),frozen,'reduced motion must freeze link art regardless of position');
sandbox.__reduced = false;

// (6) Mixcloud: embed URL, guarded postMessage handshake, progress and wall-clock fallback.
linkUrl.value='https://www.mixcloud.com/user/cloudcast/';linkLoad.fire('click');
assert.equal(widget.children[0].src,'https://www.mixcloud.com/widget/iframe/?feed='+encodeURIComponent('https://www.mixcloud.com/user/cloudcast/')+'&hide_cover=1');
assert.equal(widget.children[0].title,'Mixcloud player');
assert.equal(sandbox.__sonoraLink.platform,'mixcloud');
assert.equal(sandbox.__sonoraLink.generation,2,'replacing a link must bump the generation');
const message = windowEvents.get('message');
assert(message,'shared postMessage listener missing');
const post = data => message({origin:'https://www.mixcloud.com',data:JSON.stringify(data)});
message({origin:'https://evil.test',data:'{"event":"PLAYER_PLAY"}'});
message({origin:'https://www.mixcloud.com',data:'not-json'});
assert.equal(sandbox.__sonoraLink.playing,false,'foreign or malformed messages must be ignored');
post({event:'PLAYER_READY'});
assert(posts.some(([data])=>String(data).includes('getCloudcastDetails')),'details must be requested from the widget');
clock=5000;post({event:'PLAYER_PLAY'});
assert.equal(sandbox.__sonoraLink.playing,true);
assert.equal(elements.get('state').textContent,t('state.playing'));
clock=8000;post({event:'PLAYER_PAUSE'});
assert.ok(Math.abs(sandbox.__sonoraLink.position-3)<1e-9,'pause must accumulate wall-clock position');
post({event:'PLAYER_PROGRESS',position:42,duration:1200});
assert.equal(sandbox.__sonoraLink.position,42);
assert.equal(sandbox.__sonoraLink.duration,1200);
post({event:'PLAYER_DETAILS',details:{name:'Night Drive',owner:{username:'DJ'}}});
assert.equal(elements.get('trackName').textContent,'Night Drive');
assert.equal(elements.get('trackSub').textContent,'DJ · '+t('track.link'));
assert.notEqual(drawArt(),paused,'mixcloud position must drive the drawing');
clock=9000;post({event:'PLAYER_PLAY'});
assert.equal(sandbox.__sonoraLink.playing,true);
scHandlers.get('PAUSE')(); // stale SoundCloud binding must not touch the mixcloud timeline
assert.equal(sandbox.__sonoraLink.playing,true,'stale widget bindings must be generation-guarded');

// (7) Source switching: the sample clears widget and timeline; Close restores the idle UI.
elements.get('sampleTrack').fire('click');
assert.equal(sandbox.__sonoraLink,null,'sample click must clear the link timeline');
assert.equal(widget.children.length,0,'widget iframe must be removed');
assert.equal(widget.hidden,true);
assert.equal(elements.get('recordClip').disabled,false,'record clip must return for local sources');
assert.equal(elements.get('trackName').textContent,'So1loh — September 14');
assert.equal(elements.get('linkClear').hidden,true);
for (const [url,platform] of [['https://m.soundcloud.com/artist/track','soundcloud'],['https://go.mixcloud.com/user/cloudcast','mixcloud'],['https://www.soundcloud.com/artist/sets/playlist','soundcloud']]) {
  linkUrl.value=url;linkLoad.fire('click');await settle();
  assert.equal(sandbox.__sonoraLink.platform,platform,'accept failed: '+url);
}
elements.get('linkClear').fire('click');
assert.equal(sandbox.__sonoraLink,null,'Close must clear the timeline');
assert.equal(elements.get('state').textContent,t('state.awaiting'));
assert.equal(elements.get('trackName').textContent,t('track.empty'));
assert.equal(elements.get('trackSub').textContent,t('track.privacy'));
assert.equal(elements.get('welcome').hidden,false,'welcome copy must return after Close');
assert.equal(widget.hidden,true);
assert.equal(elements.get('recordClip').disabled,false);

// (8) Spectrum mode: the relay resolves the official stream and the shared local pipeline owns playback and analysis.
const PROXY = '/api/link/stream?u=' + encodeURIComponent('https://cf-media.sndcdn.com/x.m3u8');
relayResponse = {ok: true, status: 200, json: async () => ({platform: 'soundcloud', title: 'Flickermood', artist: 'Forss', duration: 213.886, hls: PROXY})};
linkUrl.value = 'https://soundcloud.com/forss/flickermood'; linkLoad.fire('click');
assert.equal(elements.get('state').textContent, t('state.linkResolving'), 'the resolving state must show while the relay runs');
await settle();
assert.equal(sandbox.__sonoraLink, null, 'spectrum mode must not install the playback-position timeline');
assert.equal(widget.hidden, true, 'spectrum mode hides the official widget');
assert.equal(widget.children.length, 0);
assert.equal(audio.src, PROXY, 'the proxied playlist must feed the shared audio element');
assert.equal(elements.get('play').disabled, false, 'the local transport owns playback in spectrum mode');
assert.equal(elements.get('seek').disabled, false, 'seeking is live in spectrum mode');
assert.equal(elements.get('state').textContent, t('state.linkReactive'));
assert.equal(elements.get('trackName').textContent, 'Flickermood');
assert.equal(elements.get('trackSub').textContent, 'Forss · ' + t('track.reactive'));
assert.equal(elements.get('recordClip').disabled, false, 'record clip works: the stream is tapped like a local file');
assert.equal(hlsInstances.length, 1, 'hls.js must be attached when native HLS is unavailable');
assert.equal(hlsInstances[0].source, PROXY, 'hls.js must load the proxied playlist');
assert.equal(hlsInstances[0].media, audio, 'hls.js must attach to the shared audio element');
// A fatal relay failure falls back to the official embed without losing the track.
hlsInstances[0].handlers.error({}, {fatal: true});
assert.equal(hlsInstances[0].destroyed, true, 'the HLS instance must be destroyed on fallback');
assert.equal(widget.children.length, 1, 'fallback must embed the official player');
assert.ok(sandbox.__sonoraLink && sandbox.__sonoraLink.platform === 'soundcloud', 'fallback installs the playback-position timeline');
assert.equal(elements.get('play').disabled, true, 'the widget owns playback again after fallback');
// A relay that never resolves keeps the widget path directly.
relayResponse = {ok: false, status: 502, json: async () => ({})};
linkUrl.value = 'https://soundcloud.com/forss/flickermood'; linkLoad.fire('click'); await settle();
assert.equal(widget.children.length, 1, 'an unresolved stream must fall back to the embed');
assert.ok(sandbox.__sonoraLink, 'the widget timeline must be active after an unresolved stream');
elements.get('linkClear').fire('click');
assert.equal(sandbox.__sonoraLink, null, 'Close must clear the fallback timeline');

// (9) A superseded relay resolve must not fall back to the embed on top of a newer link.
let releaseRelay;
sandbox.fetch = () => new Promise(resolve => { releaseRelay = resolve; });
linkUrl.value = 'https://soundcloud.com/forss/flickermood'; linkLoad.fire('click');
await settle();
assert.equal(elements.get('state').textContent, t('state.linkResolving'), 'the first load is still resolving');
linkUrl.value = 'https://www.mixcloud.com/user/cloudcast/'; linkLoad.fire('click'); // a newer load wins
await settle();
assert.equal(sandbox.__sonoraLink?.platform, 'mixcloud');
releaseRelay({ok: true, status: 200, json: async () => ({hls: PROXY, title: 'Stale'})});
await settle(); await settle();
assert.equal(sandbox.__sonoraLink?.platform, 'mixcloud', 'the stale resolve must not replace the newer link');
assert.match(widget.children[0]?.src || '', /mixcloud\.com\/widget/, 'the newer embed must survive the stale resolve');
assert.equal(audio.src, undefined, 'the stale resolve must not start relayed playback');
assert.equal(elements.get('state').textContent, t('state.linkReady'), 'the stale resolve must not touch the newer state');
elements.get('linkClear').fire('click');
sandbox.fetch = () => Promise.resolve(relayResponse);

console.log('PASS: link validation trust boundary, SoundCloud/Mixcloud embed construction, relay spectrum mode (proxied HLS through the shared pipeline, hls.js attach, record/seek live), fatal-error and unresolved fallbacks to the embed, generation guard, smooth wall-clock art with official-progress snapping, source-switch clearing, watchdog error state, catalog text-only coverage');
