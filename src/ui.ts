// Controls: DOM references, Performance panel, transport wiring, gesture input.
// Owns DOM element references and performance-panel state; renderer state lives in main.ts/audio.ts.
import {cancelSceneTransition, resetPerformanceMemory, resetDub, stepScene, scene, lastShape, frameRate} from './main';
import {resetDice} from './styles/dice';
import {clearLink} from './link';
import {setupAudio, analyser, data} from './audio';
import type {ShapeSnapshot} from './types';

const canvas: HTMLCanvasElement = document.querySelector('#art')!, ctx = canvas.getContext('2d')!,
  audio: HTMLAudioElement = document.querySelector('#audio')!, file: HTMLInputElement = document.querySelector('#audioFile')!,
  play: HTMLButtonElement = document.querySelector('#play')!, seek: HTMLInputElement = document.querySelector('#seek')!,
  state: HTMLElement = document.querySelector('#state')!, welcome: HTMLElement = document.querySelector('#welcome')!;

function setPlayIcon(paused){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',paused?'M8 5v14l11-7z':'M6 5h4v14H6zm8 0h4v14h-4z');svg.append(path);play.replaceChildren(svg)}

let loaded=false,objectURL:string|undefined;

const performancePanel: HTMLElement = document.querySelector('#performance')!, performanceToggle: HTMLButtonElement = document.querySelector('#performanceToggle')!, performanceControls: HTMLElement = document.querySelector('#performanceControls')!, performanceEdit: HTMLButtonElement = document.querySelector('#performanceEdit')!, performanceHold: HTMLButtonElement = document.querySelector('#performanceHold')!;
performancePanel.hidden=false;
let density=2,release=2,editMode=false,holdShape=false,heldShape:null|ShapeSnapshot=null,offsetX=0,offsetY=0,dragStart:null|{id:number,x:number,y:number}=null,swipeStart:null|{id:number,x:number,y:number,time:number}=null;
const limited=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
function releaseDrag(){dragStart=null}
// Held-shape memory lives with the Hold control; the renderer calls this on every memory reset.
function resetPerfHold(){heldShape=null;holdShape=false;performanceHold.setAttribute('aria-pressed','false')}
// Style switches collapse the panel exactly as the inline renderer did.
function cancelPerformanceEdit(){performanceControls.hidden=true;performanceToggle.setAttribute('aria-expanded','false');editMode=false;performanceEdit.setAttribute('aria-pressed','false')}
function moveComposition(dx,dy){if(!Number.isFinite(dx)||!Number.isFinite(dy))return;offsetX=limited(offsetX+dx,-.16,.16);offsetY=limited(offsetY+dy,-.16,.16)}
window.SONORA.setPerformance=(name,value)=>{if(name==='density'&&Number.isInteger(value)&&value>=1&&value<=3){density=value;(document.querySelector('#performanceDensity') as HTMLInputElement).value=String(value);return true}if(name==='release'&&Number.isInteger(value)&&value>=1&&value<=3){release=value;(document.querySelector('#performanceRelease') as HTMLInputElement).value=String(value);return true}return false};
performanceToggle.addEventListener('click',()=>{performanceControls.hidden=!performanceControls.hidden;performanceToggle.setAttribute('aria-expanded',String(!performanceControls.hidden));if(performanceControls.hidden){editMode=false;releaseDrag();performanceEdit.setAttribute('aria-pressed','false')}});
for(const name of ['density','release'])(document.querySelector('#performance'+name[0].toUpperCase()+name.slice(1)) as HTMLInputElement).addEventListener('input',event=>window.SONORA.setPerformance(name,Number((event.target as HTMLInputElement).value)));
performanceEdit.addEventListener('click',()=>{editMode=!editMode;performanceEdit.setAttribute('aria-pressed',String(editMode));if(editMode)performanceEdit.focus?.()});
performanceHold.addEventListener('click',()=>{holdShape=!holdShape;heldShape=holdShape&&lastShape?{...lastShape}:null;performanceHold.setAttribute('aria-pressed',String(holdShape))});
performanceEdit.addEventListener('keydown',(event:KeyboardEvent)=>{if(!editMode||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();moveComposition((event.key==='ArrowRight'?1:event.key==='ArrowLeft'?-1:0)*.02,(event.key==='ArrowDown'?1:event.key==='ArrowUp'?-1:0)*.02)});
const frameRateButton: HTMLButtonElement = document.querySelector('#frameRate')!;
frameRateButton.addEventListener('click',()=>window.SONORA.setFrameRate(frameRate===24?0:24));
const fmt=(t:number)=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;

function loadTrack(src,title,description){clearLink();cancelSceneTransition();resetDice();resetPerformanceMemory();resetDub();if(objectURL){URL.revokeObjectURL(objectURL);objectURL=undefined;}audio.src=src;audio.load();loaded=true;document.querySelector('#trackName').textContent=title;document.querySelector('#trackSub').textContent=description;welcome.hidden=true;state.textContent=window.SONORA_I18N.t('state.ready');for(const el of [play,seek,document.querySelector('#back') as HTMLButtonElement,document.querySelector('#forward') as HTMLButtonElement])el.disabled=false;}
window.SONORA.pauseLocal=()=>audio.pause();
window.SONORA.releaseLocal=()=>{audio.pause();audio.removeAttribute('src');audio.load();if(objectURL){URL.revokeObjectURL(objectURL);objectURL=undefined;}if(data)data.fill(0);file.value='';loaded=false;seek.value='0';document.querySelector('#current').textContent='0:00';document.querySelector('#duration').textContent='0:00';for(const el of [play,seek,document.querySelector('#back') as HTMLButtonElement,document.querySelector('#forward') as HTMLButtonElement])el.disabled=true;cancelSceneTransition();resetDice();resetPerformanceMemory();resetDub();};
file.addEventListener('change',()=>{const f=file.files?.[0];if(!f)return;const url=URL.createObjectURL(f);loadTrack(url,f.name.replace(/\.[^.]+$/,''),window.SONORA_I18N.t('track.ready'));objectURL=url;});
async function startPlayback(){try{setupAudio();if(!analyser)return;await (analyser.context as AudioContext).resume();await audio.play();}catch(_){state.textContent=window.SONORA_I18N.t('state.playbackError');document.querySelector('#trackSub').textContent=window.SONORA_I18N.t('error.playbackRetry');}}
// The sample is fetched only after a click; it is not part of the offline shell cache.
document.querySelector('#sampleTrack').addEventListener('click',()=>{loadTrack('/samples/september-14.mp3','So1loh — September 14',window.SONORA_I18N.t('track.sample'));startPlayback();});
play.addEventListener('click',()=>{if(audio.paused)startPlayback();else audio.pause()});
audio.addEventListener('play',()=>{play.setAttribute('aria-label',window.SONORA_I18N.t('transport.pause'));setPlayIcon(false);state.textContent=window.SONORA_I18N.t('state.playing')});audio.addEventListener('pause',()=>{play.setAttribute('aria-label',window.SONORA_I18N.t('transport.play'));setPlayIcon(true);if(loaded&&audio.currentTime<audio.duration)state.textContent=window.SONORA_I18N.t('state.paused')});audio.addEventListener('ended',()=>{play.setAttribute('aria-label',window.SONORA_I18N.t('transport.play'));setPlayIcon(true);state.textContent=window.SONORA_I18N.t('state.ended')});
audio.addEventListener('loadedmetadata',()=>{document.querySelector('#duration').textContent=fmt(audio.duration);seek.disabled=false});audio.addEventListener('timeupdate',()=>{document.querySelector('#current').textContent=fmt(audio.currentTime||0);if(!seek.matches(':active')&&audio.duration)seek.value=String(audio.currentTime/audio.duration*1000)});seek.addEventListener('input',()=>{if(audio.duration)audio.currentTime=Number(seek.value)/1000*audio.duration});document.querySelector('#back').addEventListener('click',()=>{audio.currentTime=0});document.querySelector('#forward').addEventListener('click',()=>{audio.currentTime=Math.max(0,audio.duration-1)});(document.querySelector('#scene') as HTMLSelectElement).addEventListener('change',e=>window.SONORA.setStyle((e.target as HTMLSelectElement).value));
audio.addEventListener('error',()=>{state.textContent=window.SONORA_I18N.t('state.readError');document.querySelector('#trackSub').textContent=audio.error?.code===2?window.SONORA_I18N.t('error.audioNetwork'):window.SONORA_I18N.t('error.audioFormat')});
// Fullscreen swipes and Move-composition drags share one gesture state.
canvas.addEventListener('pointerdown',(event:PointerEvent)=>{
  if(document.body.classList.contains('credits-open')||!event.isPrimary||event.button!==0){swipeStart=null;return;}
  if(editMode&&(scene==='bloom'||scene==='tide')){dragStart={id:event.pointerId,x:event.clientX,y:event.clientY};swipeStart=null;canvas.setPointerCapture?.(event.pointerId);return;}
  if(!document.body.classList.contains('visualizer-fullscreen')){swipeStart=null;return;}
  swipeStart={id:event.pointerId,x:event.clientX,y:event.clientY,time:performance.now()};canvas.setPointerCapture?.(event.pointerId);
});
canvas.addEventListener('pointermove',(event:PointerEvent)=>{if(!dragStart||event.pointerId!==dragStart.id||document.body.classList.contains('credits-open'))return;moveComposition((event.clientX-dragStart.x)/canvas.clientWidth,(event.clientY-dragStart.y)/canvas.clientHeight);dragStart.x=event.clientX;dragStart.y=event.clientY});
canvas.addEventListener('pointerup',(event:PointerEvent)=>{
  if(document.body.classList.contains('credits-open')){dragStart=null;swipeStart=null;return;}
  if(dragStart&&event.pointerId===dragStart.id){moveComposition((event.clientX-dragStart.x)/canvas.clientWidth,(event.clientY-dragStart.y)/canvas.clientHeight);dragStart=null;swipeStart=null;return;}
  const start=swipeStart;swipeStart=null;
  if(document.body.classList.contains('credits-open')||!start||event.pointerId!==start.id||!document.body.classList.contains('visualizer-fullscreen'))return;
  const dx=event.clientX-start.x,dy=event.clientY-start.y;
  if(performance.now()-start.time>1200||Math.abs(dx)<Math.max(50,canvas.clientWidth*.08)||Math.abs(dx)<Math.abs(dy)*1.5)return;
  stepScene(dx<0?1:-1);
});
canvas.addEventListener('pointercancel',()=>{swipeStart=null;dragStart=null;});
document.addEventListener?.('keydown',(event:KeyboardEvent)=>{if(document.body.classList.contains('credits-open')||!document.body.classList.contains('visualizer-fullscreen')||editMode||performanceControls.contains?.(event.target as Node)||event.ctrlKey||event.metaKey||event.altKey||event.repeat)return;if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();stepScene(event.key==='ArrowRight'?1:-1);}});

export {canvas, ctx, audio, file, play, seek, state, welcome, performancePanel, performanceToggle, performanceControls, performanceEdit, performanceHold, frameRateButton, density, release, offsetX, offsetY, holdShape, heldShape, limited, loadTrack, releaseDrag, resetPerfHold, cancelPerformanceEdit};
