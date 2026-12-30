// Render loop: scene switching, band pipeline, frame clock, view camera, crossfades.
// The renderer state (scene, phase, render clock, view camera) lives here; controls live in ui.ts.
import {canvas, ctx, audio, performancePanel, frameRateButton, density, release, offsetX, offsetY, holdShape, heldShape, limited, cancelPerformanceEdit, releaseDrag, resetPerfHold} from './ui';
import {setupAudio, analyser, data, band, visualSource, timelinePosition} from './audio';
import type {SceneName, ShapeSnapshot} from './types';
import {drawBloom} from './styles/bloom';
import {drawOrbit} from './styles/orbit';
import {drawCymatic} from './styles/cymatic';
import {drawTide, resetTideMemory} from './styles/tide';
import {drawVelvet} from './styles/velvet';
import {drawEnso} from './styles/enso';
import {drawDice, resetDice} from './styles/dice';
import {drawDub, resetDubState, dubFeedback} from './styles/dub';
import {drawDatamosh, resetMoshState} from './styles/datamosh';
import './fullscreen';  // side-effect module: the fullscreen/credits controller
import {initAdoption} from './adoption';

window.SONORA.setStyle=(value: string)=>{if(!(['bloom','orbit','tide','dub','datamosh','cymatic','dice','velvet','enso'] as string[]).includes(value)||scene===value)return;const animate=document.body.classList.contains('visualizer-fullscreen')&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&canvas.width&&canvas.height;if(animate){if(!transitionOld){transitionOld=document.createElement('canvas');transitionNew=document.createElement('canvas');}for(const layer of [transitionOld,transitionNew]){layer.width=artWidth*viewDpr;layer.height=artHeight*viewDpr;}captureArt(transitionOld);sceneTransition={start:performance.now(),source:visualSource(),position:timelinePosition()};}else sceneTransition=null;resetDice();resetDub(false);resetPerformanceMemory();scene=value as SceneName;(document.querySelector('#scene') as HTMLSelectElement).value=value;performancePanel.hidden=value!=='bloom'&&value!=='tide';cancelPerformanceEdit()};

let phase=0,scene:SceneName='bloom',level=0,beat=0,lastFrame=0;

let frameRate=0,frameOrigin:null|number=null,frameBucket=-1;

let sceneTransition=null as null|{start:number;source:string;position:number},transitionOld:HTMLCanvasElement|undefined,transitionNew:HTMLCanvasElement|undefined;
// Renderer-owned feedback buffers reset together; the buffers themselves live with their styles.
export function resetDub(clear=true){if(clear)sceneTransition=null;resetMoshState();resetDubState();if(clear)ctx.clearRect(0,0,artWidth,artHeight)}
// Native shell teardown, seeks and source changes all release this crossfade bookkeeping.
export function cancelSceneTransition(){sceneTransition=null}
function setFrameRate(value:number){if((value!==0&&value!==24)||value===frameRate)return;frameRate=value;frameOrigin=null;frameBucket=-1;lastFrame=performance.now();frameRateButton.setAttribute('aria-pressed',String(value===24));}
window.SONORA.setFrameRate=setFrameRate;

// The artwork has one stable coordinate system. A view resize changes only its contain camera.
let artWidth=canvas.clientWidth,artHeight=canvas.clientHeight,viewDpr=1,viewScale=1,viewLeft=0,viewTop=0;
function captureArt(target:HTMLCanvasElement){const out=target.getContext('2d')!,sx=viewLeft*viewDpr,sy=viewTop*viewDpr,sw=artWidth*viewScale*viewDpr,sh=artHeight*viewScale*viewDpr;out.clearRect(0,0,target.width,target.height);out.drawImage(canvas,sx,sy,sw,sh,0,0,target.width,target.height)}
function resizeArtBuffer(target:HTMLCanvasElement,dpr=viewDpr){const width=Math.round(artWidth*dpr),height=Math.round(artHeight*dpr);if(target.width===width&&target.height===height)return;const previous=document.createElement('canvas');previous.width=target.width;previous.height=target.height;previous.getContext('2d')!.drawImage(target,0,0);target.width=width;target.height=height;target.getContext('2d')!.drawImage(previous,0,0,width,height)}
function resize(){const dpr=Math.min(devicePixelRatio||1,2),r=canvas.getBoundingClientRect(),width=Math.round(r.width*dpr),height=Math.round(r.height*dpr);if(!width||!height)return;if(!artWidth||!artHeight){artWidth=r.width;artHeight=r.height}if(canvas.width===width&&canvas.height===height&&viewDpr===dpr)return;
  let previous:null|HTMLCanvasElement=null;if(canvas.width&&canvas.height){previous=document.createElement('canvas');previous.width=artWidth*viewDpr;previous.height=artHeight*viewDpr;captureArt(previous)}
  canvas.width=width;canvas.height=height;for(const layer of [dubFeedback,transitionOld,transitionNew])if(layer)resizeArtBuffer(layer,dpr);viewDpr=dpr;viewScale=Math.min(r.width/artWidth,r.height/artHeight);viewLeft=(r.width-artWidth*viewScale)/2;viewTop=(r.height-artHeight*viewScale)/2;
  ctx.setTransform(dpr*viewScale,0,0,dpr*viewScale,viewLeft*dpr,viewTop*dpr);ctx.beginPath();ctx.rect(0,0,artWidth,artHeight);ctx.clip();if(previous)ctx.drawImage(previous,0,0,previous.width,previous.height,0,0,artWidth,artHeight);
}
new ResizeObserver(resize).observe(canvas);

// Render-adjacent memory resets: gestures, Tide history, Bloom opening, Hold shape.
let lastShape:null|ShapeSnapshot=null;
function resetPerformanceMemory(){releaseDrag();resetTideMemory();tideSource='';tidePosition=null;tideLast=0;bloomOpen=0;resetPerfHold()}
let tideSource='',tidePosition=null as null|number,tideReduced=false,tideLast=0,bloomOpen=0;

function draw(now=0){requestAnimationFrame(draw);
// Clock buckets retain fractional cadence (alternating 2/3 refreshes at 60 Hz), never replay missed frames.
if(frameRate===24){if(frameOrigin===null)frameOrigin=now;const bucket=Math.floor((now-frameOrigin)*24/1000+1e-7);if(bucket===frameBucket)return;frameBucket=bucket;}
const w=artWidth,h=artHeight;if(!w||!h)return;const dt=Math.min((now-lastFrame)/16.67||1,frameRate===24?4:2);lastFrame=now;if(scene!=='dub'&&scene!=='datamosh')ctx.clearRect(0,0,w,h);
const native=window.__sonoraNative,nativeOn=native&&(native.mode==='microphone'||native.mode==='apple');if(native?.mode==='spotify'||(window.__sonoraShell&&!nativeOn&&native?.mode!=='local')){resetPerformanceMemory();window.SONORA.updateCredits?.(now,0,0,0,matchMedia('(prefers-reduced-motion: reduce)').matches,0,native,audio);sceneTransition=null;if(scene==='dub'||scene==='datamosh')resetDub();return;}
if(sceneTransition){const position=timelinePosition();if(sceneTransition.source!==visualSource()||position<sceneTransition.position-.1||position>sceneTransition.position+2)sceneTransition=null;else sceneTransition.position=position;}
if(analyser)analyser.getByteFrequencyData(data);let bass=nativeOn?native.bands[0]:(data?band(1,14):0),mids=nativeOn?native.bands[1]:(data?band(14,92):0),highs=nativeOn?native.bands[2]:(data?band(92,240):0),rms=nativeOn?native.rms:0;
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const source=`${native?.generation??''}:${visualSource()}`,position=timelinePosition();
if(source!==tideSource||still!==tideReduced||(tidePosition!==null&&(position<tidePosition-.1||position>tidePosition+2))){resetPerformanceMemory();tideSource=source;tideReduced=still;}
tidePosition=position;
if(nativeOn&&native.mode==='apple'){
  // ponytail: deterministic time-based art, not detected beats; actual audio analysis is microphone-only.
  const p=still?0:native.timeline.position;phase=p*.25;bass=.16+Math.abs(Math.sin(p*.71))*.2;mids=.12+Math.abs(Math.sin(p*.37+1))*.24;highs=.08+Math.abs(Math.sin(p*1.13+2))*.18;level=bass;beat=0;
}else if(window.__sonoraLink){
  // Link embeds cannot reach the analyser; the widget timeline drives the same deterministic position art.
  const p=still?0:timelinePosition();phase=p*.25;bass=.16+Math.abs(Math.sin(p*.71))*.2;mids=.12+Math.abs(Math.sin(p*.37+1))*.24;highs=.08+Math.abs(Math.sin(p*1.13+2))*.18;level=bass;beat=0;
}else{const drive=Math.max(bass,rms*.8);level+=(drive-level)*Math.min(1,.12*dt);beat=Math.max(0,beat-.022*dt);if(drive>level+.12)beat=Math.min(1,beat+.25);if(!still)phase+=dt*(.003+((nativeOn||!audio.paused)?drive*.013:0));}
window.SONORA.updateCredits?.(now,bass,mids,highs,still,phase,native?.mode==='local'?null:native,audio);
const baseX=.59,baseY=.49,cx=w*(scene==='bloom'?limited(baseX+offsetX,.25,.75):baseX),cy=h*(scene==='bloom'?limited(baseY+offsetY,.25,.75):baseY),R=Math.min(w*.48,h*.71),pulse=1+level*.22+beat*.07;
const live=native?.mode==='microphone'||(native?.mode==='apple'?native.timeline.playing:window.__sonoraLink?window.__sonoraLink.playing===true:!audio.paused);
const elapsed=Math.max(0,now-(tideLast||now));tideLast=now;
if(native?.mode==='apple'||window.__sonoraLink)bloomOpen=bass;
else if(!holdShape&&live){const target=Math.max(0,bass);bloomOpen+= (target-bloomOpen)*(1-Math.exp(-elapsed/(target>bloomOpen?75:[150,420,900][release-1])))}
const shape:ShapeSnapshot=holdShape&&heldShape?heldShape:{phase,level,mids,highs,bass,open:bloomOpen,attack:beat};lastShape={phase,level,mids,highs,bass,open:bloomOpen,attack:beat};

if(scene==='bloom')drawBloom(cx,cy,R,shape,highs);
else if(scene==='orbit')drawOrbit(cx,cy,R,pulse,mids,highs);
else if(scene==='cymatic')drawCymatic(w,h,cx,cy,bass,mids,highs,still);
else if(scene==='velvet')drawVelvet(w,h,bass,mids,highs,still);
else if(scene==='enso')drawEnso(w,h,bass,mids,highs,still,(native?.mode==='apple')||Boolean(window.__sonoraLink),live,position);
else if(scene==='dice')drawDice(now,w,h,bass,mids,highs,still,live,(native?.mode==='apple')||Boolean(window.__sonoraLink),source,position);
else if(scene==='datamosh')drawDatamosh(now,w,h,bass,mids,highs,still,(nativeOn&&native.mode==='apple')||Boolean(window.__sonoraLink));
else if(scene==='dub')drawDub(now,w,h,cx,cy,R,bass,mids,highs,still,(nativeOn&&native.mode==='apple')||Boolean(window.__sonoraLink));
else drawTide(w,h,shape,now,native,elapsed,bass,mids,highs,live,still);

if(sceneTransition)blendScene(now,w,h);
}

// Keep two bounded frames: the visible outgoing image and the current incoming drawing.
function blendScene(now:number,w:number,h:number){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){sceneTransition=null;return;}
  const p=Math.max(0,Math.min(1,(now-sceneTransition!.start)/5000));
  if(p>=1){sceneTransition=null;return;}
  captureArt(transitionNew!);
  const fade=p*p*(3-2*p);
  ctx.clearRect(0,0,w,h);ctx.save();ctx.imageSmoothingEnabled=true;ctx.globalAlpha=1-fade;
  // Blend complete frames: no tiled displacement or visible grid seams.
  ctx.drawImage(transitionOld!,0,0,transitionOld!.width,transitionOld!.height,0,0,w,h);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=fade;ctx.imageSmoothingEnabled=true;ctx.drawImage(transitionNew!,0,0,transitionNew!.width,transitionNew!.height,0,0,w,h);ctx.restore();
}
export function stepScene(direction:number){const options=[...(document.querySelector('#scene') as HTMLSelectElement).options].map(option=>option.value),index=options.indexOf(scene);window.SONORA.setStyle(options[(index+direction+options.length)%options.length]);}

// Source/seek resets live with the render clock they reset.
audio.addEventListener('seeking',()=>{sceneTransition=null;resetDice();resetPerformanceMemory();if(scene==='dub'||scene==='datamosh')resetDub()});
draw();
// Deferred adoption (deep link, Share frame, Record clip) runs after setStyle exists, as the old module block did.
initAdoption?.();

export {scene, phase, level, beat, frameRate, draw, resetPerformanceMemory, lastShape, sceneTransition, captureArt, resizeArtBuffer};
