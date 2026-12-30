import assert from 'node:assert/strict';
import vm from 'node:vm';

const html=await Bun.file(new URL('../index.html',import.meta.url)).text();
// The renderer moved out of index.html in the phase-1 split; load the classic script sources in page order.
const readSrc=name=>Bun.file(new URL('../'+name,import.meta.url)).text();
const flatten=ts=>new Bun.Transpiler({loader:'ts'}).transformSync(ts).replace(/^import[^\n]*\n/gm,'').replace(/^export(?=\s*(?:let|const|var|function|class))/gm,'').replace(/^export\s*\{[^}]*\};?\s*$/gm,'');
const readFlat=async name=>flatten(await readSrc(name));
const renderer=(await Promise.all(['src/ui.ts','src/audio.ts',...['bloom','orbit','cymatic','tide','velvet','enso','dice','dub','datamosh'].map(s=>`src/styles/${s}.ts`),'src/main.ts','src/link.ts'].map(readFlat))).join('\n')+'\n// Adoption runs separately in the browser; mock harnesses stub it out.\nfunction initAdoption(){}';
let width=640,height=400,now=0,reduced=false,fullscreen=false;
const canvases=[];
function makeCanvas(){
  const calls=[],context=new Proxy({calls,beginPath(){},moveTo(...p){calls.push(['point',...p])},lineTo(...p){calls.push(['point',...p])},fillRect(...p){calls.push(['rect',...p])},stroke(){calls.push(['stroke'])},fill(){calls.push(['fill'])},clearRect(...p){calls.push(['clear',...p])},drawImage(...p){calls.push(['image',...p])},setTransform(...p){calls.push(['camera',...p])},createRadialGradient(){return {addColorStop(){}}}}, {get:(o,k)=>k in o?o[k]:()=>{}});
  const node={calls,context,clientWidth:640,clientHeight:400,_width:640,_height:400,paused:false,currentTime:0,src:'',listeners:{},files:[],get width(){return this._width},set width(v){this._width=v;calls.length=0},get height(){return this._height},set height(v){this._height=v;calls.length=0},getContext(){return context},getBoundingClientRect(){return {width,height}},addEventListener(k,fn){this.listeners[k]=fn},setAttribute(){},getAttribute(){return null},matches(){return false},load(){}};
  canvases.push(node);return node;
}
const nodes=new Map(),get=s=>{if(!nodes.has(s))nodes.set(s,makeCanvas());return nodes.get(s)};
const document={querySelector:get,createElement:makeCanvas,body:{classList:{contains:k=>k==='visualizer-fullscreen'&&fullscreen}}};
let resize;const sandbox={document,SONORA:{},requestAnimationFrame(){},ResizeObserver:class{constructor(fn){resize=fn}observe(){}},matchMedia:()=>({matches:reduced}),devicePixelRatio:1,performance:{now:()=>now},URL:{createObjectURL:()=>'',revokeObjectURL(){}},Uint8Array,Math};sandbox.window=sandbox;
vm.createContext(sandbox);vm.runInContext(await Bun.file(new URL('../i18n.js',import.meta.url)).text(),sandbox);
vm.runInContext(renderer+`\nthis.frame=draw;this.probe=()=>({phase,scene,dice:diceState,history:dubHistory,feedback:dubFeedback,mosh:moshLast,key:moshKey,tide:tideHistory,open:bloomOpen,hold:heldShape,transition:sceneTransition,art:[artWidth,artHeight],view:[viewScale,viewLeft,viewTop]});`,sandbox);
const art=get('#art'),audio=get('#audio');resize();
sandbox.__sonoraNative={mode:'microphone',generation:1,bands:[.8,.6,.7],rms:.65,timeline:{position:0,track:'mic'}};
const frame=t=>{now=t;art.calls.length=0;sandbox.frame(t);return art.calls.slice()};
const styles=['bloom','orbit','tide','dub','datamosh','cymatic','dice','velvet','enso'];
for(const style of styles){
  sandbox.SONORA.setStyle(style);width=640;height=400;fullscreen=false;resize();
  for(let t=100;t<=1000;t+=100)frame(t+styles.indexOf(style)*10000);
  const before=sandbox.probe(),initialArt=before.art.join(','),initialPhase=before.phase;
  assert(frame(1050+styles.indexOf(style)*10000).some(x=>['point','rect'].includes(x[0])),style+' must draw actual geometry');
  const state=sandbox.probe();
  const feedback=state.feedback,history=state.history.length,tide=state.tide.length,dice=state.dice,key=state.key,mosh=state.mosh;
  // Enter a portrait viewport, then return to a wider normal viewport. Both backing stores change.
  fullscreen=true;width=390;height=844;resize();const entered=sandbox.probe();
  assert.equal(entered.art.join(','),initialArt,style+' keeps artwork coordinates');
  assert.equal(entered.phase,state.phase,style+' keeps phase on entry');
  assert.equal(entered.view[0],Math.min(390/640,844/400),style+' uses uniform contain scale');
  assert(art.calls.some(x=>x[0]==='image'&&x[1]!==art),style+' transfers the visible pixels on entry');
  assert.equal(entered.dice,dice,style+' keeps Dice object identity');
  assert.equal(entered.mosh,mosh,style+' keeps Datamosh state identity');
  assert.equal(entered.feedback,feedback,style+' keeps feedback canvas identity');
  assert.equal(entered.history.length,history,style+' keeps delayed Dub geometry');
  assert.equal(entered.tide.length,tide,style+' keeps Tide memory');
  assert.equal(entered.key,key,style+' keeps pigment key');
  frame(1066+styles.indexOf(style)*10000);const beforeExit=sandbox.probe();
  fullscreen=false;width=900;height=420;resize();const returned=sandbox.probe();
  assert.equal(returned.art.join(','),initialArt,style+' keeps artwork coordinates on exit');
  assert.equal(returned.view[0],Math.min(900/640,420/400),style+' keeps square aspect under uniform fit');
  assert.equal(returned.feedback,feedback,style+' keeps feedback on exit');
  assert.equal(returned.dice,dice,style+' keeps Dice movement on exit');
  assert.equal(returned.mosh,beforeExit.mosh,style+' keeps current prediction on exit');
  const phase=returned.phase;frame(1083+styles.indexOf(style)*10000);
  assert(sandbox.probe().phase>phase,style+' keeps animating after exit');
  if(style==='dub')assert(sandbox.probe().history.length>=history,'Dub resumes delayed geometry');
  if(style==='datamosh')assert.equal(sandbox.probe().key,key,'Datamosh retains pigment without a new onset');
  if(style==='tide')assert(sandbox.probe().tide.length>0,'Tide retains positive memory');
  if(style==='dice')assert(sandbox.probe().dice.time>0,'Dice retains movement');
  const repeated=sandbox.probe();resize();assert.equal(sandbox.probe().phase,repeated.phase,'repeated callback is harmless');
  sandbox.devicePixelRatio=2;resize();const dense=sandbox.probe();
  assert.equal(dense.phase,repeated.phase,style+' keeps phase during DPR resize');assert.equal(dense.feedback,repeated.feedback,style+' keeps feedback identity at DPR2');assert.equal(dense.mosh,repeated.mosh,style+' keeps prediction at DPR2');assert.equal(dense.dice,repeated.dice,style+' keeps Dice movement at DPR2');
  const camera=art.calls.filter(c=>c[0]==='camera').at(-1);assert(camera&&camera[1]===camera[4],'uniform camera must not stretch either axis');
  if(style==='dub'||style==='datamosh')assert(dense.feedback.calls.some(c=>c[0]==='image'),'DPR resize must copy old feedback pixels');
  sandbox.devicePixelRatio=1;resize();
}
// View changes, including DPR updates, must not end/restart a live five-second crossfade.
fullscreen=true;now=90000;sandbox.SONORA.setStyle('bloom');frame(92000);const transition=sandbox.probe().transition;assert(transition);
width=390;height=844;sandbox.devicePixelRatio=2;resize();assert.equal(sandbox.probe().transition,transition);
frame(92500);assert.equal(sandbox.probe().transition.start,90000);
fullscreen=false;width=900;height=420;resize();assert.equal(sandbox.probe().transition,transition);
frame(94000);assert.equal(sandbox.probe().transition,transition,'exit must not cancel a running crossfade');
frame(95000);assert.equal(sandbox.probe().transition,null,'transition still ends on its original elapsed-time deadline');sandbox.devicePixelRatio=1;resize();
// Sustained sound keeps moving dice through view changes.
sandbox.SONORA.setStyle('dice');width=640;height=400;resize();
let t=100000;for(let i=0;i<400;i++)frame(t+=80);
const moving=sandbox.probe().dice;assert(moving.time>0);
const geometry=()=>frame(t+=80).filter(x=>x[0]==='point').slice(0,80).map(x=>x.slice(1));
const first=geometry(),second=geometry();assert.notDeepEqual(second,first,'Dice moves under sustained sound');
sandbox.__sonoraNative.bands=[0,0,0];const quiet=geometry();assert.deepEqual(quiet,second,'silence holds Dice');
reduced=true;const still=geometry();assert.deepEqual(geometry(),still,'reduced motion holds Dice geometry');
reduced=false;sandbox.__sonoraNative.bands=[.8,.6,.7];geometry();
sandbox.__sonoraNative.generation++;geometry();assert(sandbox.probe().dice.time<1,'source generation still resets Dice');
console.log('PASS: all nine styles retain coordinates, phase, state identity and active drawing through portrait fullscreen and wide return; Dub/Datamosh buffers and histories persist, Dice moves with sound and reduced motion freezes');
