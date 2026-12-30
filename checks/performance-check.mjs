import assert from 'node:assert/strict';
import vm from 'node:vm';
const html=await Bun.file(new URL('../index.html',import.meta.url)).text();
// The renderer moved out of index.html in the phase-1 split; load the classic script sources in page order.
const readSrc=name=>Bun.file(new URL('../'+name,import.meta.url)).text();
const flatten=ts=>new Bun.Transpiler({loader:'ts'}).transformSync(ts).replace(/^import[^\n]*\n/gm,'').replace(/^export(?=\s*(?:let|const|var|function|class))/gm,'').replace(/^export\s*\{[^}]*\};?\s*$/gm,'');
const readFlat=async name=>flatten(await readSrc(name));
const renderer=(await Promise.all(['src/ui.ts','src/audio.ts',...['bloom','orbit','cymatic','tide','velvet','enso','dice','dub','datamosh'].map(s=>`src/styles/${s}.ts`),'src/main.ts','src/link.ts'].map(readFlat))).join('\n')+'\n// Adoption runs separately in the browser; mock harnesses stub it out.\nfunction initAdoption(){}';
let now=0,reduced=false,fullscreen=false,strokes=0,points=[],inks=[];
const ctx=new Proxy({beginPath(){},moveTo(x,y){points.push([x,y])},lineTo(x,y){points.push([x,y])},stroke(){strokes++;inks.push(this.strokeStyle)},fill(){},clearRect(){},setTransform(){}},{get:(o,k)=>k in o?o[k]:()=>{}});
class Node {
  constructor(){this.listeners={};this.attributes={};this.hidden=false;this.value='';this.clientWidth=640;this.clientHeight=400;this.width=640;this.height=400;this.paused=false;this.currentTime=0;this.src='';this.files=[];}
  addEventListener(type,fn){(this.listeners[type]??=[]).push(fn)}
  fire(type,event={}){for(const fn of this.listeners[type]??[])fn({target:this,...event})}
  setAttribute(key,value){this.attributes[key]=String(value)}
  getAttribute(key){return this.attributes[key]}
  getContext(){return ctx}
  getBoundingClientRect(){return {width:640,height:400}}
  matches(){return false}
  load(){} focus(){document.activeElement=this}
}
const nodes=new Map(),events={};const get=id=>{if(!nodes.has(id))nodes.set(id,new Node());return nodes.get(id)};
const document={querySelector:selector=>get(selector),createElement:()=>new Node(),createElementNS:()=>new Node(),addEventListener:(type,fn)=>(events[type]??=[]).push(fn),body:{classList:{contains:name=>name==='visualizer-fullscreen'?fullscreen:false}}};
const sandbox={document,SONORA:{},SONORA_I18N:{t:key=>key},requestAnimationFrame(){},ResizeObserver:class{constructor(fn){this.fn=fn;resize=fn}observe(){}},matchMedia:()=>({matches:reduced}),performance:{now:()=>now},devicePixelRatio:1,URL:{createObjectURL:()=> 'blob:local',revokeObjectURL(){}},Uint8Array,Math};sandbox.window=sandbox;
let resize;vm.createContext(sandbox);
vm.runInContext(renderer+'\nthis.frame=draw;this.inspect=()=>({history:tideHistory.map(x=>({...x})),open:bloomOpen,offsetX,offsetY,scene,holdShape,density,release});',sandbox);
const audio=get('#audio');audio.src='blob:local';audio.paused=false;
const data=()=>vm.runInContext('data',sandbox);
vm.runInContext('data=new Uint8Array(512);analyser={getByteFrequencyData(){}};',sandbox);
const bands=(b,m,h)=>{data().fill(Math.round(b*255),1,14);data().fill(Math.round(m*255),14,92);data().fill(Math.round(h*255),92,240)};
const frame=(time)=>{now=time;points=[];inks=[];const before=strokes;sandbox.frame(time);return {points:JSON.stringify(points),inks:JSON.stringify(inks),strokes:strokes-before}};
const state=()=>sandbox.inspect();
bands(0,0,0);frame(20);assert.equal(state().history.length,0,'silence emits no memory');
bands(1,.4,.2);const attack=frame(120);assert(state().open>0);assert.notEqual(attack.points,frame(160).points,'attack shape changes');
bands(0,0,0);const open=state().open;frame(400);assert(state().open<open,'release decays');
assert.equal(sandbox.SONORA.setPerformance('release',3),true);assert.equal(sandbox.SONORA.setPerformance('density',3),true);
for(const value of [NaN,Infinity,-1,0,4,'2',null])assert.equal(sandbox.SONORA.setPerformance('density',value),false);
for(const value of [NaN,Infinity,-1,0,4,'2',null])assert.equal(sandbox.SONORA.setPerformance('release',value),false);
assert.equal(state().density,3);assert.equal(state().release,3);
const dense=frame(500).strokes;sandbox.SONORA.setPerformance('density',1);assert(frame(600).strokes<dense,'density changes drawn geometry');
sandbox.SONORA.setStyle('tide');bands(0,0,0);frame(700);assert.equal(state().history.length,0);
bands(.8,.5,.3);for(let t=800;t<6000;t+=100)frame(t);assert.equal(state().history.length,24,'history stays bounded');
const age=state().history.at(-1).age;audio.paused=true;for(let t=6000;t<7000;t+=100)frame(t);assert.equal(state().history.at(-1).age,age,'pause holds memory');
audio.paused=false;bands(0,0,0);for(let t=7000;t<22000;t+=100)frame(t);assert.equal(state().history.length,0,'silence decays without adding history');
bands(.8,.4,.2);frame(22100);assert(state().history.length);audio.fire('seeking');assert.equal(state().history.length,0,'seek clears memory');
frame(22200);const retainedHistory=state().history.length;resize();assert.equal(state().history.length,retainedHistory,'resize retains memory');
frame(22300);reduced=true;frame(22400);assert.equal(state().history.length,0,'reduced motion clears memory');reduced=false;
frame(22500);assert(state().history.length);audio.src='blob:other';frame(22600);assert.equal(state().history.length,1,'source change starts fresh memory');
sandbox.SONORA.setStyle('bloom');assert.equal(state().history.length,0);assert.equal(get('#performance').hidden,false);
sandbox.SONORA.setStyle('orbit');assert.equal(get('#performance').hidden,true);sandbox.SONORA.setStyle('bloom');
const toggle=get('#performanceToggle'),edit=get('#performanceEdit'),hold=get('#performanceHold'),art=get('#art');toggle.fire('click');assert.equal(toggle.getAttribute('aria-expanded'),'true');
frame(23000);hold.fire('click');assert.equal(hold.getAttribute('aria-pressed'),'true');const held=frame(23050);bands(.1,.8,1);const liveDetail=frame(23100);assert.equal(liveDetail.points,held.points,'hold freezes geometry');assert.notEqual(liveDetail.inks,held.inks,'hold retains live high-band detail');assert.equal(state().holdShape,true);
edit.fire('click');assert.equal(edit.getAttribute('aria-pressed'),'true');let prevented=false;edit.fire('keydown',{key:'ArrowRight',preventDefault(){prevented=true}});assert(prevented&&state().offsetX>0,'keyboard edit moves composition');
const beforeDrag=state().offsetX;art.fire('pointerdown',{isPrimary:true,button:0,pointerId:1,clientX:200,clientY:200});art.fire('pointermove',{pointerId:1,clientX:260,clientY:220});art.fire('pointerup',{pointerId:1,clientX:300,clientY:220});assert(state().offsetX>beforeDrag,'drag moves composition');
fullscreen=true;get('#scene').options=[{value:'bloom'},{value:'orbit'}];art.fire('pointerdown',{isPrimary:true,button:0,pointerId:2,clientX:500,clientY:200});art.fire('pointerup',{pointerId:2,clientX:100,clientY:200});assert.equal(state().scene,'bloom','edit mode consumes swipe');
toggle.fire('click');assert.equal(edit.getAttribute('aria-pressed'),'false','closing panel releases edit gestures');art.fire('pointerdown',{isPrimary:true,button:0,pointerId:3,clientX:500,clientY:200});art.fire('pointerup',{pointerId:3,clientX:100,clientY:200});assert.equal(state().scene,'orbit','ordinary fullscreen swipe survives');
sandbox.SONORA.setStyle('tide');audio.src='/samples/september-14.mp3';bands(.8,.5,.3);frame(24000);assert.equal(state().history.length,1,'streamed sample real FFT adds memory just like a selected file');
sandbox.__sonoraNative={mode:'microphone',generation:1,bands:[.8,.5,.3],rms:.7,timeline:{playing:true,position:0,track:'mic'}};frame(24100);assert.equal(state().history.length,1,'microphone sound adds a stratum');sandbox.__sonoraNative.generation=2;frame(24200);assert.equal(state().history.length,1,'generation resets old stratum');sandbox.__sonoraNative.bands=[0,0,0];frame(24300);assert.equal(state().history.length,1,'microphone silence adds no stratum');
sandbox.SONORA.setPerformance('release',1);const shortRelease=frame(24400).inks;sandbox.SONORA.setPerformance('release',3);assert.notEqual(frame(24400).inks,shortRelease,'release changes stratum afterglow');
sandbox.__sonoraNative={mode:'apple',generation:3,bands:[1,1,1],rms:1,timeline:{playing:false,position:5,track:'a'}};const apple=frame(25000).points;frame(26000);assert.equal(frame(27000).points,apple,'held Apple position is deterministic');assert.equal(state().history.length,0,'Apple cannot accumulate samples');sandbox.__sonoraNative.timeline.position=12;assert.notEqual(frame(28000).points,apple,'Apple seek redraws position art');
console.log('PASS: Bloom attack/release; Tide silence, bounded live-only memory, pause and resets; Apple deterministic hold/seek; density, drag, keyboard, hold detail, reduced motion and setter validation');
