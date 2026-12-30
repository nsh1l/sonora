import assert from 'node:assert/strict';
import vm from 'node:vm';
const html=await Bun.file(new URL('../index.html',import.meta.url)).text();
let clears=0,images=0,strokes=0,reduced=false,resize,fullscreen=false,clock=0;const copies=[];let grains=null,dicePaint=null,diceLines=[],path=[],mesh=[],material=null;
const gradient=(kind,args)=>{const stops=[];return {kind,args,stops,addColorStop(offset,color){stops.push([offset,color]);}};};
const ctx=new Proxy({beginPath(){path=[];},moveTo(...xy){path.push(xy);},lineTo(...xy){path.push(xy);},createRadialGradient(...args){return gradient('radial',args);},createLinearGradient(...args){return gradient('linear',args);},fill(){if(material)material.push({op:'fill',path:path.slice(),ink:this.fillStyle,alpha:this.globalAlpha});if(dicePaint)dicePaint.push({path:path.slice(),ink:this.fillStyle});},fillRect(...args){if(grains)grains.push(args);},clearRect(){clears++;},drawImage(...args){images++;copies.push(args);},stroke(){if(material)material.push({op:'stroke',path:path.slice(),ink:this.strokeStyle,width:this.lineWidth,alpha:this.globalAlpha});strokes++;if(dicePaint)diceLines.push({path:path.slice(),ink:this.strokeStyle,width:this.lineWidth});}}, {get:(o,k)=>k in o?o[k]:()=>{}});
const nodes=new Map();
function node(){return {listeners:{},addEventListener(n,f){this.listeners[n]=f},getContext:()=>ctx,getBoundingClientRect:()=>({width:640,height:400}),clientWidth:640,clientHeight:400,width:640,height:400,paused:false,currentTime:0,files:[],classList:{contains:()=>false},setAttribute(){},matches:()=>false,load(){}};}
const document={querySelector(s){if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)},createElement:node,body:{classList:{contains:name=>name==='visualizer-fullscreen'?fullscreen:false}}};
const sandbox={document,SONORA:{},requestAnimationFrame:()=>{},ResizeObserver:class{constructor(f){resize=f}observe(){}},matchMedia:()=>({matches:reduced}),devicePixelRatio:1,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},Uint8Array,Math,performance:{now:()=>clock}};sandbox.window=sandbox;
vm.createContext(sandbox);
vm.runInContext(await Bun.file(new URL('../i18n.js',import.meta.url)).text(),sandbox);
// The renderer moved out of index.html in the phase-1 split; load the classic script sources in page order.
const readSrc=name=>Bun.file(new URL('../'+name,import.meta.url)).text();
const flatten=ts=>new Bun.Transpiler({loader:'ts'}).transformSync(ts).replace(/^import[^\n]*\n/gm,'').replace(/^export(?=\s*(?:let|const|var|function|class))/gm,'').replace(/^export\s*\{[^}]*\};?\s*$/gm,'');
const readFlat=async name=>flatten(await readSrc(name));
const code=(await Promise.all(['src/ui.ts','src/audio.ts',...['bloom','orbit','cymatic','tide','velvet','enso','dice','dub','datamosh'].map(s=>`src/styles/${s}.ts`),'src/main.ts','src/link.ts'].map(readFlat))).join('\n')+'\n// Adoption runs separately in the browser; mock harnesses stub it out.\nfunction initAdoption(){}';
// Observe the real transient mesh without adding production debug state.
const instrumented=code.replace(/faces\.sort\(\(a,\s*b\)\s*=>\s*a\.depth\s*-\s*b\.depth\);/,m=>m+'globalThis.inspectDice(faces);');
sandbox.inspectDice=faces=>{mesh=faces};
vm.runInContext(instrumented+`\nthis.probe=()=>({scene,length:dubHistory.length,transient:dubTransient,taps:dubHistory.map(x=>x.now),mosh:moshLast,burst:moshBurst,key:moshKey,triggerTime:moshTriggerTime,transition:sceneTransition});this.frame=draw;this.diceDefinitions={faces:diceFaces,pips:dicePips};this.diceFrame=drawDice;this.diceProbe=()=>diceState;this.stepDice=stepDice;this.diceBodies=diceBodies;this.materialFrames={velvet:drawVelvet,enso:drawEnso};`,sandbox);
const set=sandbox.SONORA.setStyle;
set('dub');assert.equal(sandbox.probe().scene,'dub');
sandbox.__sonoraNative={mode:'microphone',generation:1,bands:[.8,.5,.7],rms:.6,timeline:{position:0,track:''}};
for(let t=16;t<1800;t+=8)sandbox.frame(t);
assert(sandbox.probe().length<=96);assert(images>100&&strokes>100,'feedback and delayed ribbons must draw');
assert(sandbox.probe().taps[0]>=1800-908);
set('bad');assert.equal(sandbox.probe().scene,'dub');
set('orbit');assert.equal(sandbox.probe().length,0);sandbox.frame(1800);set('dub');
sandbox.frame(1820);assert.equal(sandbox.probe().length,1);
sandbox.__sonoraNative.generation=2;sandbox.frame(1840);assert.equal(sandbox.probe().length,1);
const retainedDub=sandbox.probe().length;resize();assert.equal(sandbox.probe().length,retainedDub,'resize retains delayed geometry');
sandbox.frame(1860);reduced=true;const before=images;sandbox.frame(1880);assert.equal(sandbox.probe().length,0);assert.equal(sandbox.probe().transient,0);assert.equal(images-before,1,'reduced mode copies output but must not draw feedback');
reduced=false;sandbox.__sonoraNative={mode:'apple',generation:3,bands:[0,0,0],rms:0,timeline:{playing:false,position:5,track:'a'}};sandbox.frame(1900);const paused=strokes;sandbox.frame(1920);assert.equal(strokes,paused);
sandbox.__sonoraNative.timeline.track='b';sandbox.frame(1940);assert.equal(sandbox.probe().length,1);
nodes.get('#audio').listeners.seeking();assert.equal(sandbox.probe().length,0);
for(const style of ['bloom','orbit','tide']){set(style);sandbox.frame(2000);assert.equal(sandbox.probe().scene,style)}
assert(html.includes('<option value="dub">Dub</option>'));
for(const path of ['ios/SONORA/SONORAApp.swift','ios/SONORA/RendererHost.swift'])assert((await Bun.file(new URL('../'+path,import.meta.url)).text()).includes('"dub"'));
assert(clears>0);
set('datamosh');sandbox.__sonoraNative={mode:'microphone',generation:5,bands:[.8,.5,.7],rms:.6,timeline:{position:0,track:''}};
sandbox.frame(2100);copies.length=0;sandbox.frame(2117);
const blocks=copies.filter(x=>x.length===9);assert(blocks.length>=224&&blocks.length<=1014,'bounded block advection required');
assert(blocks.some(x=>x[1]!==x[5]||x[2]!==x[6]),'motion vectors must move previous-frame blocks');
assert(blocks.every(x=>x.slice(1).every(Number.isFinite)),'block bounds must be finite');
assert.equal(sandbox.probe().length,0,'Datamosh must not grow Dub history');
set('tide');assert.equal(sandbox.probe().mosh,null);set('datamosh');sandbox.frame(2134);
sandbox.__sonoraNative.generation=6;copies.length=0;sandbox.frame(2151);assert.equal(copies.filter(x=>x.length===9).length,1,'source change copies only the newly drawn frame, without old prediction blocks');
const retainedMosh=sandbox.probe().mosh;resize();assert.equal(sandbox.probe().mosh,retainedMosh,'resize retains prediction state');sandbox.frame(2168);
reduced=true;copies.length=0;sandbox.frame(2185);assert.equal(copies.filter(x=>x.length===9).length,1,'reduced motion copies only the new frame without advection or slice tears');assert.equal(sandbox.probe().burst,0);
reduced=false;sandbox.__sonoraNative={mode:'apple',generation:7,bands:[0,0,0],rms:0,timeline:{playing:false,position:8,track:'c'}};sandbox.frame(2202);const beforePause=images;sandbox.frame(2219);assert.equal(images,beforePause,'paused Apple timeline must hold its frame');
nodes.get('#audio').listeners.seeking();assert.equal(sandbox.probe().mosh,null);
for(const path of ['ios/SONORA/SONORAApp.swift','ios/SONORA/RendererHost.swift'])assert((await Bun.file(new URL('../'+path,import.meta.url)).text()).includes('"datamosh"'));
assert(html.includes('<option value="datamosh">Datamosh</option>'));
// The old wall-clock refresh must stay gone: only the target-band rising event adds islands.
set('tide');set('datamosh');reduced=false;
sandbox.__sonoraNative={mode:'microphone',generation:8,bands:[0,0,0],rms:0,timeline:{position:0,track:''}};
sandbox.frame(3000);const initialKey=sandbox.probe().key;
sandbox.frame(9000);assert.equal(sandbox.probe().key,initialKey,'silence must not periodically add shapes');
sandbox.__sonoraNative.bands=[0,.9,.9];sandbox.frame(9300);assert.equal(sandbox.probe().key,initialKey,'mids/treble must not trigger new shapes');
sandbox.__sonoraNative.bands=[.5,0,0];sandbox.frame(9600);assert.equal(sandbox.probe().key,9600,'target bass band must trigger');
sandbox.frame(15000);assert.equal(sandbox.probe().key,9600,'sustained bass must not retrigger');
sandbox.__sonoraNative.bands=[.1,0,0];sandbox.frame(15100);sandbox.__sonoraNative.bands=[.5,0,0];sandbox.frame(15200);assert.equal(sandbox.probe().key,15200,'lower threshold must rearm the next onset');
sandbox.__sonoraNative.bands=[0,0,0];sandbox.frame(15220);sandbox.__sonoraNative.bands=[.5,0,0];sandbox.frame(15240);assert.equal(sandbox.probe().key,15200,'cooldown must suppress rapid repeat');
for(let t=15300;t<=16300;t+=20)sandbox.frame(t);const heldKey=sandbox.probe().key;for(let t=16400;t<=18400;t+=20)sandbox.frame(t);assert.equal(sandbox.probe().key,heldKey,'steady energy must not fire after adaptive rearm');
// Genuine Hz/bin mapping for browser FFT at two sample rates, not the procedural Apple bands.
vm.runInContext('this.spectrum=(rate,bin)=>{__sonoraNative=null;audio.paused=false;analyser={fftSize:1024,context:{sampleRate:rate},getByteFrequencyData(){}};data=new Uint8Array(512);if(bin>=0)data[bin]=255;};',sandbox);
for(const [rate,inside,outside] of [[48000,3,20],[44100,3,20]]){
  set('tide');set('datamosh');sandbox.spectrum(rate,-1);sandbox.frame(16000);const seedKey=sandbox.probe().key;
  sandbox.spectrum(rate,outside);sandbox.frame(16400);assert.equal(sandbox.probe().key,seedKey);
  // All bins in the selected band exceed threshold for the next positive case.
  vm.runInContext('data.fill(255,1,6)',sandbox);sandbox.frame(16800);assert.equal(sandbox.probe().key,16800);
}
set('tide');set('datamosh');sandbox.__sonoraNative={mode:'apple',generation:9,bands:[.9,0,0],rms:0,timeline:{playing:true,position:5,track:'no-spectrum'}};sandbox.frame(17000);const appleKey=sandbox.probe().key;sandbox.__sonoraNative.timeline.position=6;sandbox.frame(20000);assert.equal(sandbox.probe().key,appleKey,'procedural Apple bass is not a frequency trigger');
// Fullscreen gesture arbitration and long composited transitions use the shared style path.
nodes.get('#scene').options=[...html.matchAll(/<option value="([^"]+)">/g)].map(([,value])=>({value}));
sandbox.__sonoraNative=null;set('bloom');
const art=nodes.get('#art');
const down=(x,y,id=1)=>art.listeners.pointerdown({isPrimary:true,button:0,pointerId:id,clientX:x,clientY:y});
const up=(x,y,id=1)=>art.listeners.pointerup({pointerId:id,clientX:x,clientY:y});
down(500,200);up(100,200);assert.equal(sandbox.probe().scene,'bloom','nonfullscreen swipe must be ignored');
fullscreen=true;clock=21000;down(500,200);up(100,200);assert.equal(sandbox.probe().scene,'orbit');assert.equal(sandbox.probe().transition.start,21000);
copies.length=0;sandbox.frame(23500);
const fullFrames=copies.filter(a=>a.length===9);
assert(sandbox.probe().transition&&fullFrames.length===3,'5 second fade captures the incoming frame and blends two whole frames at midpoint');
assert.notEqual(fullFrames[1][0],fullFrames[2][0],'outgoing and incoming buffers must both be drawn');
assert(fullFrames.slice(1).every(a=>a[1]===0&&a[2]===0&&a[3]===a[0].width&&a[4]===a[0].height&&a[5]===0&&a[6]===0&&a[7]===640&&a[8]===400),'transition must never sample displaced tiles or overdraw tile seams');
clock=23500;down(100,200);up(500,200);assert.equal(sandbox.probe().scene,'bloom');assert.equal(sandbox.probe().transition.start,23500,'rapid reverse must rebase on current visible frame');
down(500,100);up(450,400);assert.equal(sandbox.probe().scene,'bloom','vertical gesture must not change pattern');
down(500,200);up(480,200);assert.equal(sandbox.probe().scene,'bloom','tap/short drag must be ignored');
down(500,200);art.listeners.pointercancel();up(100,200);assert.equal(sandbox.probe().scene,'bloom');
down(100,200);up(500,200);assert.equal(sandbox.probe().scene,nodes.get('#scene').options.at(-1).value,'previous wraps to last pattern');
sandbox.frame(28501);assert.equal(sandbox.probe().transition,null,'fade must finish');
clock=29000;down(500,200);up(100,200);assert.equal(sandbox.probe().scene,nodes.get('#scene').options[0].value,'next wraps to first pattern');
const retainedTransition=sandbox.probe().transition;resize();assert.equal(sandbox.probe().transition,retainedTransition,'resize retains the running crossfade');
reduced=true;clock=30000;down(500,200);up(100,200);assert.equal(sandbox.probe().scene,'orbit');assert.equal(sandbox.probe().transition,null,'reduced motion switches without glitch/fade');
reduced=false;clock=31000;set('tide');const exitingTransition=sandbox.probe().transition;fullscreen=false;sandbox.frame(31016);assert.equal(sandbox.probe().transition,exitingTransition,'exit fullscreen keeps the running transition');
fullscreen=true;reduced=false;
for(const {value:style} of nodes.get('#scene').options){
  sandbox.__sonoraNative={mode:'apple',generation:20,bands:[0,0,0],rms:0,timeline:{playing:true,position:5,track:'one'}};
  set(style==='dub'?'bloom':'dub');clock=32000;set(style);assert(sandbox.probe().transition);
  sandbox.__sonoraNative.generation=21;sandbox.frame(32016);assert.equal(sandbox.probe().transition,null,style+' must cancel on native source generation');
  set(style==='dub'?'bloom':'dub');clock=33000;set(style);sandbox.__sonoraNative.timeline.track='two';sandbox.frame(33016);assert.equal(sandbox.probe().transition,null,style+' must cancel on track change');
  set(style==='dub'?'bloom':'dub');clock=34000;set(style);sandbox.__sonoraNative.timeline.position=30;sandbox.frame(34016);assert.equal(sandbox.probe().transition,null,style+' must cancel on native seek');
  set(style==='dub'?'bloom':'dub');clock=35000;set(style);nodes.get('#audio').listeners.seeking();assert.equal(sandbox.probe().transition,null,style+' must cancel on browser seek');
  sandbox.__sonoraNative=null;set(style==='dub'?'bloom':'dub');clock=35500;set(style);nodes.get('#audio').src='blob:'+style;sandbox.frame(35516);assert.equal(sandbox.probe().transition,null,style+' must cancel on browser source change');
}
// Cymatic is recomputed from bounded analytic nodes: no stale particle/bitmap state.
fullscreen=false;set('cymatic');
const capture=now=>{grains=[];sandbox.frame(now);const result=JSON.stringify(grains);assert(grains.length>100&&grains.length<=96*96*2);assert(grains.every(a=>a.every(Number.isFinite)));grains=null;return result;};
sandbox.__sonoraNative={mode:'apple',generation:40,bands:[0,0,0],rms:0,timeline:{playing:false,position:5,track:'plate'}};
const plate=capture(36000);assert.equal(capture(36100),plate,'paused Cymatic must be deterministic');
sandbox.__sonoraNative.timeline.position=15;assert.notEqual(capture(36200),plate,'timeline must reshape the nodes');
reduced=true;const quiet=capture(36300);sandbox.__sonoraNative.timeline.position=25;assert.equal(capture(36400),quiet,'reduced motion must freeze timeline art');
reduced=false;resize();sandbox.__sonoraNative.timeline.position=5;assert.equal(capture(36500),plate,'resize/seek must not retain old particles');
sandbox.__sonoraNative={mode:'microphone',generation:41,bands:[0,0,0],rms:0,timeline:{position:0,track:''}};reduced=true;const silent=capture(36600);sandbox.__sonoraNative.bands=[.8,.7,.9];assert.notEqual(capture(36700),silent,'real bands must change nodal geometry even at fixed phase');
assert(html.includes('<option value="cymatic">Cymatic</option>'));
for(const path of ['ios/SONORA/SONORAApp.swift','ios/SONORA/RendererHost.swift'])assert((await Bun.file(new URL('../'+path,import.meta.url)).text()).includes('"cymatic"'));
// Dice move and rotate as rigid faces; inspect paint and shared pip mapping.
fullscreen=false;reduced=false;set('dice');assert.equal(nodes.get('#scene').value,'dice');
nodes.get('#scene').listeners.change({target:{value:'bloom'}});assert.equal(sandbox.probe().scene,'bloom');
nodes.get('#scene').listeners.change({target:{value:'dice'}});assert.equal(sandbox.probe().scene,'dice');
const definitions=sandbox.diceDefinitions;
assert.deepEqual(Array.from(definitions.faces,f=>f.value).sort(),[1,2,3,4,5,6]);
for(const f of definitions.faces){
  const opposite=definitions.faces.find(g=>g.n.every((n,k)=>n===-f.n[k]));assert.equal(f.value+opposite.value,7);
  const dots=definitions.pips[f.value];assert.equal(dots.length,f.value);assert.equal(new Set(dots.map(String)).size,f.value);
  assert(dots.every(uv=>uv.every(n=>Math.abs(n)+.145<1)),'pips are inset on their face');
  const cross=[f.u[1]*f.v[2]-f.u[2]*f.v[1],f.u[2]*f.v[0]-f.u[0]*f.v[2],f.u[0]*f.v[1]-f.u[1]*f.v[0]];
  assert.deepEqual(cross,Array.from(f.n),'face basis points outwards');
}
function assertDiceInk(){
  const rgba=ink=>{const match=/^rgba\((\d+),(\d+),(\d+),([\d.]+)\)$/.exec(ink);assert(match,'translucent Dice ink');return match.slice(1).map(Number);};
  for(const paint of dicePaint){const [r,g,b,a]=rgba(paint.ink);assert(a>0&&a<=.035);assert(['39,137,127','182,245,212','255,145,123'].includes([r,g,b].join(',')));}
  for(const line of diceLines){const [r,g,b,a]=rgba(line.ink);assert(a>0&&a<=.56);assert(line.width>0&&line.width<=.85);assert(['182,245,212','255,145,123'].includes([r,g,b].join(',')));}
  const pips=dicePaint.filter(p=>p.path.length===12),rings=diceLines.filter(p=>p.path.length===12);
  assert(pips.length>0);assert(rings.length>=pips.length);
  for(let i=0;i<pips.length;i++)assert.deepEqual(rings.at(-pips.length+i).path,pips[i].path);
  assert(diceLines.filter(p=>p.path.length===32).length>=mesh.length,'current face contours are present');
}
const diceCapture=now=>{dicePaint=[];diceLines=[];sandbox.frame(now);const result=JSON.stringify({fills:dicePaint,lines:diceLines});assertDiceInk();assert(dicePaint.length>0&&dicePaint.length<=21*7);assert(dicePaint.every(p=>p.path.every(xy=>xy.every(Number.isFinite))));dicePaint=null;return result;};
sandbox.__sonoraNative={mode:'microphone',generation:51,bands:[0,0,0],rms:0,timeline:{position:0,track:''}};
const idle=diceCapture(37000);assert.equal(diceCapture(37100),idle,'silence holds dice');
sandbox.__sonoraNative.bands=[.7,.3,.2];diceCapture(37200);const moving=diceCapture(37300);assert.notEqual(moving,idle,'real bands drive movement and rotation');
const trail=sandbox.diceProbe().afterimages;assert(trail.length>=2&&trail.length<=3,'moving Dice retains bounded timed afterimages');assert(trail[0].stamp<trail.at(-1).stamp,'afterimages are genuinely time delayed');assert.notDeepEqual(trail[0].shapes[0].edge,trail.at(-1).shapes[0].edge,'afterimages depict different positions');
const retained=sandbox.diceProbe().time;resize();assert.equal(sandbox.diceProbe().time,retained,'resize retains movement');
reduced=true;const reducedDice=diceCapture(37400);assert.equal(diceCapture(37500),reducedDice,'reduced motion holds dice');
reduced=false;sandbox.__sonoraNative.bands=[0,0,0];assert.equal(diceCapture(37600),idle,'motion preference reset');
sandbox.__sonoraNative.bands=[.7,0,0];diceCapture(37700);sandbox.__sonoraNative.generation++;sandbox.__sonoraNative.bands=[0,0,0];assert.equal(diceCapture(37800),idle,'source change resets movement');
sandbox.__sonoraNative={mode:'apple',generation:50,bands:[0,0,0],rms:0,timeline:{playing:false,position:5,track:'dice'}};
const dice=diceCapture(54000);assert.equal(diceCapture(59000),dice,'paused Apple Dice holds');
sandbox.__sonoraNative.timeline.position=15;assert.notEqual(diceCapture(59100),dice,'Apple position drives procedural movement');
sandbox.__sonoraNative.timeline.position=5;assert.equal(diceCapture(59200),dice,'Apple seeks recompute deterministically');
reduced=true;const stillDice=diceCapture(59300);sandbox.__sonoraNative.timeline.position=25;assert.equal(diceCapture(59400),stillDice,'reduced motion freezes Apple');
reduced=false;resize();sandbox.__sonoraNative.timeline.position=5;assert.equal(diceCapture(59500),dice,'Apple resize is deterministic');
vm.runInContext('this.diceLocal=(paused,fill)=>{__sonoraNative=null;audio.src="blob:dice-local";audio.paused=paused;analyser={getByteFrequencyData(){}};data=new Uint8Array(512);data.fill(fill,1,14);};',sandbox);
sandbox.diceLocal(true,255);assert.equal(diceCapture(59600),idle,'paused local analyser cannot move dice');
sandbox.diceLocal(false,255);diceCapture(59700);const localMoving=diceCapture(59800);assert.notEqual(localMoving,idle,'playing local sound moves dice');
nodes.get('#audio').paused=true;assert.equal(diceCapture(65500),localMoving,'local pause holds dice');
// A free body changes heading without wall or object contact.
const curved=[{x:0,y:0,r:.2,vx:1,vy:0}];
for(let i=0;i<60;i++)sandbox.stepDice(curved);
assert(curved[0].y>.1&&curved[0].vy>.2,'free trajectory curves');
// Exercise the actual solver: approaching bodies exchange momentum, separating ones do not.
const pair=[{x:-.49,y:0,r:.5,vx:1,vy:0},{x:.49,y:0,r:.5,vx:-1,vy:0}];
sandbox.stepDice(pair);assert(pair[0].vx<0&&pair[1].vx>0,'dice bounce apart');
assert(Math.hypot(pair[1].x-pair[0].x,pair[1].y-pair[0].y)>=1-1e-9,'collision resolves overlap');
const wall=[{x:2.49,y:0,r:.5,vx:1,vy:0}];sandbox.stepDice(wall);assert(wall[0].vx<0&&wall[0].x<=2.5,'wall reverses velocity');
const bodies=sandbox.diceBodies();let contacts=0;
for(let step=0;step<3600;step++){
  const before=bodies.map(b=>[b.vx,b.vy]);sandbox.stepDice(bodies);
  for(const b of bodies)assert(Math.abs(b.x)+b.r<=3+1e-9&&Math.abs(b.y)+b.r<=3+1e-9,'collision proxies stay in box');
  for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
    const a=bodies[i],b=bodies[j],distance=Math.hypot(a.x-b.x,a.y-b.y);
    assert(distance>=a.r+b.r-.04,'bounded proxy overlap');
    if(distance<a.r+b.r+.02&&(before[i][0]!==a.vx||before[i][1]!==a.vy))contacts++;
  }
}
assert(contacts>0,'initial arrangement produces real collisions');
// The box itself translates and tilts with the deterministic artwork clock.
function boxAt(position){dicePaint=[];diceLines=[];sandbox.diceFrame(60000,320,560,1,1,1,false,true,true,'apple:box',position);const box=diceLines.find(line=>line.path.length===4).path;dicePaint=null;return box;}
const box0=boxAt(0),box5=boxAt(5);assert.notDeepEqual(box0,box5,'box moves');
assert.notEqual(box5[0][1],box5[1][1],'box tilts');assert.deepEqual(boxAt(0),box0,'box seek is deterministic');
// Sweep rotations on portrait and landscape; contours and pips remain fitted.
for(const [w,h] of [[320,560],[390,300],[1440,780],[844,300]]) for(const position of [0,1,5,15,30,100]){
  dicePaint=[];diceLines=[];sandbox.diceFrame(60000,w,h,1,1,1,false,true,true,'apple:test',position);
  assert(mesh.length>=7&&mesh.length<=21);assert.equal(new Set(mesh.map(f=>f.i)).size,7);
  assert(mesh.every((f,j)=>f.normal[2]>.001&&(!j||mesh[j-1].depth<=f.depth)),'front faces, far-to-near');
  let paint=0;
  for(const f of mesh){
    assert(mesh.filter(g=>g.i===f.i).length<=3);
    const face=dicePaint[paint++];assert.equal(face.path.length,32);
    const unit=Math.min(w*.075,h*.075),t=position%30,ox=w*.5+unit*.24*Math.sin(t*.37),oy=h*.48+unit*.2*Math.sin(t*.29),angle=.12*Math.sin(t*.31),cos=Math.cos(angle),sin=Math.sin(angle);
    assert(face.path.every(([x,y])=>{const dx=(x-ox)/unit,dy=(y-oy)/unit;return Math.abs(dx*cos+dy*sin)<=3+1e-8&&Math.abs(-dx*sin+dy*cos)<=3+1e-8&&x>=0&&x<=w&&y>=0&&y<=h;}),'dice remain within moving box and viewport');
    assert(diceLines.find(line=>line.path.length===4).path.every(([x,y])=>x>=0&&x<=w&&y>=0&&y<=h),'moving box fits viewport');
    for(let side=0;side<4;side++)for(let j=0;j<8;j++){
      const t=j/8,u=side===0?-1+2*t:side===1?1:side===2?1-2*t:-1,v=side===0?-1:side===1?-1+2*t:side===2?1:1-2*t;
      assert(face.path[side*8+j].every((n,k)=>Math.abs(n-f.point(u,v)[k])<1e-8),'outline shares face map');
    }
    for(const [u,v] of definitions.pips[f.face.value]){
      const pip=dicePaint[paint++];assert.equal(pip.path.length,12);
      for(let j=0;j<12;j++){const a=j/12*Math.PI*2,expected=f.point(u+Math.cos(a)*.145,v+Math.sin(a)*.145);assert(pip.path[j].every((n,k)=>Number.isFinite(n)&&Math.abs(n-expected[k])<1e-8),'pip shares deformation map');}
    }
  }
  assert.equal(paint,dicePaint.length);assertDiceInk();dicePaint=null;
}
assert.equal(sandbox.probe().length,0,'Dice stores no histories');assert.equal(sandbox.probe().mosh,null);
for(const path of ['ios/SONORA/SONORAApp.swift','ios/SONORA/RendererHost.swift'])assert((await Bun.file(new URL('../'+path,import.meta.url)).text()).includes('"dice"'));
const swift=await Bun.file(new URL('../ios/SONORA/SONORAApp.swift',import.meta.url)).text();
const styles=nodes.get('#scene').options.map(o=>o.value),host=await Bun.file(new URL('../ios/SONORA/RendererHost.swift',import.meta.url)).text();
assert.deepEqual(JSON.parse('['+host.match(/guard \[([^\]]+)\]\.contains\(value\)/)[1]+']'),styles,'native guard and web cycle must agree');
assert.deepEqual([...swift.match(/Picker\("Visual style"[^\n]+/)[0].matchAll(/\.tag\("([^"]+)"\)/g)].map(m=>m[1]),styles,'native menu and web cycle must agree');
assert(/Picker\("Visual style"[^\n]+pickerStyle\(\.menu\)/.test(swift));assert(/Picker\("Source"[^\n]+pickerStyle\(\.menu\)/.test(swift));
// Actual Velvet Canvas2D paint: bounded translucent feathered planes.
fullscreen=false;reduced=false;
const materialCapture=(style,drawFrame)=>{
  material=[];drawFrame();const trace=material;material=null;
  const fills=trace.filter(p=>p.op==='fill'),lines=trace.filter(p=>p.op==='stroke');
  assert.equal(fills.length,52,style+' fixed surface budget');
  assert.equal(lines.length,0,style+' is surface-led, not generic linewaves');
  assert(fills.every(p=>p.path.length===(97)));
  assert(trace.every(p=>p.path.every(xy=>xy.every(Number.isFinite))));
  assert(trace.every(p=>Number.isFinite(p.alpha)&&p.alpha>0&&p.alpha<=1));
  const gradients=fills.filter(p=>typeof p.ink==='object');
  assert.equal(gradients.length,48);
  for(const {ink} of gradients){
    assert.equal(ink.kind,'radial');assert(ink.args.every(Number.isFinite));
    assert(ink.stops.length>=3&&ink.stops.every(([n,color])=>Number.isFinite(n)&&n>=0&&n<=1&&!/NaN|Infinity/.test(color)));
  }
  assert(fills.every(p=>p.alpha<=.042),'velour feather shells remain translucent');
  return {trace,json:JSON.stringify(trace)};
};
for(const style of ['velvet']){
  reduced=false;
  nodes.get('#scene').listeners.change({target:{value:style}});assert.equal(sandbox.probe().scene,style);assert.equal(nodes.get('#scene').value,style);
  sandbox.__sonoraNative={mode:'apple',generation:60,bands:[0,0,0],rms:0,timeline:{playing:false,position:5,track:'fabric'}};
  const capture=now=>materialCapture(style,()=>sandbox.frame(now)).json;
  const paused=capture(40000);assert.equal(capture(45000),paused,style+' Apple pause must not drift');
  sandbox.__sonoraNative.timeline.position=15;assert.notEqual(capture(45100),paused,style+' follows Apple position');
  reduced=true;const frozen=capture(45200);sandbox.__sonoraNative.timeline.position=25;assert.equal(capture(49900),frozen,style+' reduced motion freezes timeline');
  reduced=false;resize();sandbox.__sonoraNative.timeline.position=5;assert.equal(capture(50000),paused,style+' resize/seek has no retained fabric');
  sandbox.__sonoraNative.generation++;sandbox.__sonoraNative.timeline.track='new-fabric';assert.equal(capture(50100),paused,style+' source switch has no retained fabric');
  sandbox.__sonoraNative={mode:'microphone',generation:62,bands:[0,0,0],rms:0,timeline:{position:0,track:''}};
  reduced=true;const silent=capture(50200);assert.equal(capture(55000),silent,style+' live-source reduced motion freezes phase and drift');
  for(let band=0;band<3;band++){
    sandbox.__sonoraNative.bands=[0,0,0];sandbox.__sonoraNative.bands[band]=.9;
    assert.notEqual(capture(55100+band),silent,style+' retains independent band '+band+' response at fixed phase');
  }
  for(const [w,h] of [[320,560],[390,300],[1440,780],[844,300]])for(const phase of [0,1,5,13,50])for(const bands of [[0,0,0],[1,1,1]]){
    vm.runInContext(`phase=${phase}`,sandbox);
    const {trace}=materialCapture(style,()=>sandbox.materialFrames[style](w,h,...bands,false));
    assert(trace.every(p=>p.path.every(([x,y])=>x>=-w&&x<=w*2&&y>=-h&&y<=h*2)),style+' coordinates remain viewport-bounded');
  }
  assert.equal(sandbox.probe().length,0);assert.equal(sandbox.probe().mosh,null,'new materials use no histories');
}
// Actual Ensō Canvas2D paint: one stroke-led ink circle, no fills; Apple is timeline art, silence/pause hold.
const ensoPaint=(drawFrame,bounds=[-40,680,-40,440])=>{material=[];drawFrame();const trace=material;material=null;
  assert(trace.every(p=>p.op==='stroke'&&p.path.every(xy=>xy.every(Number.isFinite))),'Ensō paints finite stroke geometry only');
  assert(trace.every(p=>Number.isFinite(p.alpha)&&p.alpha>0&&p.alpha<=1),'Ensō ink stays translucent');
  assert(trace.every(p=>p.path.every(([x,y])=>x>=bounds[0]&&x<=bounds[1]&&y>=bounds[2]&&y<=bounds[3])),'Ensō stays viewport-bounded');
  return trace;};
const ensoGeom=trace=>JSON.stringify(trace.map(p=>p.path));
const ensoFrame=t=>ensoPaint(()=>sandbox.frame(t));
reduced=false;
nodes.get('#scene').listeners.change({target:{value:'enso'}});
sandbox.__sonoraNative={mode:'apple',generation:65,bands:[0,0,0],rms:0,timeline:{playing:false,position:120,duration:0,track:'enso'}};
clock=60000;const ensoPaused=ensoGeom(ensoFrame(60000));clock=60040;assert.equal(ensoGeom(ensoFrame(60040)),ensoPaused,'paused Apple Ensō holds its stroke');
sandbox.__sonoraNative.timeline.position=180;clock=60080;assert.notEqual(ensoGeom(ensoFrame(60080)),ensoPaused,'seek recomputes the Ensō stroke');
reduced=true;clock=60120;const ensoFrozen=ensoGeom(ensoFrame(60120));sandbox.__sonoraNative.timeline.position=200;clock=60160;assert.equal(ensoGeom(ensoFrame(60160)),ensoFrozen,'reduced motion holds the partial Ensō stroke');
reduced=false;
sandbox.__sonoraNative={mode:'microphone',generation:66,bands:[0,0,0],rms:0,timeline:{position:0,track:''}};
clock=60200;assert.equal(ensoGeom(ensoFrame(60200)),'[]','silence holds the brush before any stroke');
sandbox.__sonoraNative.bands=[.7,.6,.5];for(let t=60220;t<=63200;t+=100){clock=t;sandbox.frame(t);}
clock=63220;assert(ensoFrame(63220).length>=3,'live audio advances the brush');
for(const [w,h] of [[320,560],[390,300],[1440,780],[844,300]]){
  const trace=ensoPaint(()=>sandbox.materialFrames.enso(w,h,.7,.6,.5,false,false,true,0),[-w*.1,w*1.1,-h*.1,h*1.1]);
  assert(trace.every(p=>p.path.every(([x,y])=>x>=-w*.1&&x<=w*1.1&&y>=-h*.1&&y<=h*1.1)),'Ensō remains fitted across viewports');
}
reduced=false;set('velvet');set('satin');assert.equal(sandbox.probe().scene,'velvet','removed style must be rejected');
assert(!html.includes('drawSatinRibbon')&&!html.includes('value="satin"'),'removed renderer and option must stay absent');
assert.deepEqual(nodes.get('#scene').options.map(o=>o.value),['bloom','orbit','tide','dub','datamosh','cymatic','dice','velvet','enso']);
for(const [id,label] of [['velvet','Velvet'],['enso','Ensō']]){
  assert(html.includes(`<option value="${id}">${label}</option>`));assert(swift.includes(`Text("${label}").tag("${id}")`));
}
assert.deepEqual(JSON.parse('['+code.match(/if\s*\(\s*!\s*\[([^\]]+)\]\s*\.includes\(value\)/)[1].replaceAll("'",'"')+']'),styles,'browser guard and shared catalog agree');
// Traverse every expanded-cycle destination, then wrap in each direction (existing gesture mocks).
fullscreen=true;set('bloom');
for(let i=1;i<=styles.length;i++){down(500,200);up(100,200);assert.equal(sandbox.probe().scene,styles[i%styles.length]);}
for(let i=1;i<=styles.length;i++){down(100,200);up(500,200);assert.equal(sandbox.probe().scene,styles[(styles.length-i)%styles.length]);}
// Exercise actual scheduled draw callbacks and Canvas paint, not just the pacing arithmetic.
let nextRAF,scheduled=0;
sandbox.requestAnimationFrame=callback=>{nextRAF=callback;scheduled++;};
vm.runInContext('this.pacing=()=>({frameRate,frameOrigin,frameBucket,lastFrame,phase});',sandbox);
fullscreen=false;set('bloom');
const fpsButton=nodes.get('#frameRate'),attrs={};fpsButton.setAttribute=(key,value)=>attrs[key]=value;
assert(html.includes('id="frameRate" type="button" aria-pressed="false">24fps</button>'));
assert.equal(sandbox.pacing().frameRate,0,'default remains automatic rAF');
const tick=t=>{clock=t;nextRAF(t);};
const begin=(fps,start)=>{clock=start;sandbox.SONORA.setFrameRate(fps===24?0:24);sandbox.SONORA.setFrameRate(fps);nextRAF=sandbox.frame;tick(start);};
const counts=[];
for(const hz of [60,120])for(const fps of [0,24])for(const quiet of [false,true]){
  reduced=quiet;sandbox.__sonoraNative={mode:'microphone',generation:80,bands:[.4,.3,.2],rms:.2,timeline:{position:0,track:''}};
  const start=clock+10000;begin(fps,start);const beforePaint=strokes,beforeRAF=scheduled,phaseBefore=sandbox.pacing().phase;
  for(let i=1;i<=hz*2;i++)tick(start+i*1000/hz);
  const draws=(strokes-beforePaint)/43,elapsed=sandbox.pacing().phase-phaseBefore;
  assert.equal(draws,(fps||hz)*2,`${hz}Hz/${fps} actual painted frames, reduced=${quiet}`);
  assert.equal(scheduled-beforeRAF,hz*2,'even skipped callbacks must schedule the next rAF');
  const expected=quiet?0:2000/16.67*(.003+.4*.013);
  assert(Math.abs(elapsed-expected)<1e-8,'24fps must retain auto elapsed phase speed, not the old cap-2 slowdown');
  counts.push({hz,fps,reduced:quiet,draws,phaseDelta:Number(elapsed.toFixed(9))});
}
reduced=false;begin(24,clock+10000);const accepted=sandbox.pacing();
for(const bad of [-1,23,30,60,'24',NaN,Infinity,null,undefined])sandbox.SONORA.setFrameRate(bad);
assert.deepEqual(sandbox.pacing(),accepted,'shared boundary rejects everything except numeric 0/24');
assert.equal(attrs['aria-pressed'],'true');
const gate=clock;tick(gate+1);assert.equal(sandbox.pacing().lastFrame,gate,'same bucket skips render work');
sandbox.SONORA.setFrameRate(24);tick(gate+2);assert.equal(sandbox.pacing().lastFrame,gate,'same mode must not reset pacing on native updates');
fpsButton.listeners.click();assert.equal(sandbox.pacing().frameRate,0);assert.equal(attrs['aria-pressed'],'false');tick(gate+3);assert.equal(sandbox.pacing().lastFrame,gate+3);
fpsButton.listeners.click();assert.equal(sandbox.pacing().frameRate,24);assert.equal(sandbox.pacing().frameOrigin,null);tick(gate+4);assert.equal(sandbox.pacing().lastFrame,gate+4,'mode switch resets gate immediately');
const beforeStall=sandbox.pacing().phase;tick(gate+10004);assert(sandbox.pacing().phase-beforeStall<=4*(.003+.4*.013)+1e-8,'stall delta remains bounded');
const paintAfterStall=strokes;tick(gate+10005);tick(gate+10006);assert.equal(strokes,paintAfterStall,'resume must not replay missed frames');
for(const fps of [0,24]){
  reduced=false;sandbox.__sonoraNative={mode:'apple',generation:81,bands:[0,0,0],rms:0,timeline:{playing:false,position:7,track:'paced'}};
  begin(fps,clock+10000);tick(clock+100);assert.equal(sandbox.pacing().phase,1.75);tick(clock+1000);assert.equal(sandbox.pacing().phase,1.75,'paused Apple art holds at either rate');
  sandbox.__sonoraNative.timeline.position=11;tick(clock+100);assert.equal(sandbox.pacing().phase,2.75,'Apple time is not integrated from frame count');
  reduced=true;tick(clock+100);sandbox.__sonoraNative.timeline.position=15;tick(clock+100);assert.equal(sandbox.pacing().phase,0,'reduced-motion Apple art stays deterministic at either rate');
}
reduced=false;begin(24,clock+10000);nodes.get('#audio').listeners.seeking();sandbox.__sonoraNative.generation++;tick(clock+100);
assert.equal(sandbox.pacing().frameRate,24,'source/seek must not change selected fps');
fullscreen=true;sandbox.__sonoraNative={mode:'microphone',generation:90,bands:[.4,.3,.2],rms:.2,timeline:{position:0,track:''}};
set('bloom');clock+=100;set('orbit');const fadeStart=clock;assert(sandbox.probe().transition);
// Rebase the cap at transition time, then follow a 60 Hz display for five wall-clock seconds.
begin(24,fadeStart);for(let i=1;i<300;i++)tick(fadeStart+i*1000/60);
assert(sandbox.probe().transition,'fade remains active before five seconds');tick(fadeStart+5000);assert.equal(sandbox.probe().transition,null,'24fps fade completes in five wall-clock seconds');
for(const [w,h] of [[390,844],[320,560],[1440,780],[844,300]])for(const style of ['velvet'])for(const t of [0,1,5,13,50]){
  vm.runInContext(`phase=${t}`,sandbox);const {trace}=materialCapture(style,()=>sandbox.materialFrames[style](w,h,1,1,1,false));
  assert(trace.every(p=>p.path.every(([x,y])=>x>=0&&x<=w&&y>=0&&y<=h)),style+' fitted material must remain inside narrow/desktop viewport');
}
assert(swift.includes('Toggle("24fps", isOn: $use24fps)')&&swift.includes('frameRate: use24fps ? 24 : 0'));
assert(host.includes('let frameRate: Int')&&host.includes('controller.setFrameRate(frameRate)')&&host.includes('guard value == 0 || value == 24, frameRate != value else { return }'));
assert(host.includes('window.SONORA.setFrameRate(frameRate); window.SONORA.setPayload(payload)')&&host.includes('"frameRate": frameRate'),'pageReady applies validated pending frame rate');
console.log('PASS: 24fps scheduled Canvas draws, phase speed, independent reduced motion:',JSON.stringify(counts));
console.log('PASS: validated browser/native 0/24 toggle, reset/idempotent gate, bounded stalls without backlog, deterministic paused Apple art, unchanged source/seek fps and five-second capped crossfade; fitted Velvet geometry');
console.log('PASS: Velvet actual Canvas2D traces: finite viewport-bounded surfaces, fixed 52 fills and radial shading; independent bass/mid/high response, deterministic Apple pause/time/seek, reduced-motion freeze with live bands, stateless resize/source, nine-style browser/native ordering and bidirectional full-cycle wrap; Ensō stroke-led ink circle holds on pause/silence/reduced motion and recomputes on Apple seek; shared all-style transition lifecycle checks retained');
console.log('PASS: Dice audio-driven bounded movement, pause/reset/reduced-motion, deterministic Apple seeking, translucent fitted faces and attached pips');
console.log('PASS: Cymatic bounded finite powder geometry, band response, Apple pause/timeline/reduced motion, stateless resize and native routing; all destinations cancel transitions on native source/track/timeline and browser seeking; fullscreen swipe direction/wrap/gesture rejection, 5s whole-frame crossfade without tiled sampling, rapid reversal and lifecycle cancellation; Datamosh 40–250Hz onset, sustained-note suppression, hysteresis/cooldown, browser Hz mapping, silence/no Apple false triggers; Datamosh bounded block advection, source/reset/reduced motion and native routing; Dub feedback, delayed ribbons, bounded history, shared routing, reset, reduced motion, paused Apple art, and native source wiring');
