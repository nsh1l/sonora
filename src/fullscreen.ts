(()=>{const stage=document.documentElement,toggle=document.querySelector('#fullscreenToggle') as HTMLElement,exit=document.querySelector('#fullscreenExit') as HTMLElement,chrome=[document.querySelector('.top') as HTMLElement,document.querySelector('#state') as HTMLElement,document.querySelector('#welcome') as HTMLElement,document.querySelector('.bottom') as HTMLElement,document.querySelector('.pwa-install') as HTMLElement,document.querySelector('.public-links') as HTMLElement,document.querySelector('#performance') as HTMLElement,toggle].filter(Boolean);
const trigger=document.querySelector('#creditsTrigger') as HTMLElement as HTMLElement,dialog=document.querySelector('#creditsDialog') as HTMLElement as HTMLElement,close=document.querySelector('#creditsClose') as HTMLElement as HTMLElement,displacement=document.querySelector('#creditsDisplacement') as HTMLElement,noise=document.querySelector('#creditsNoise') as HTMLElement,main=document.querySelector('main') as HTMLElement,install=document.querySelector('.pwa-install') as HTMLElement,performancePanel=document.querySelector('#performance') as HTMLElement;
let immersive=false,wantsFullscreen=false,credits=false,priorFullscreen=false,envelope=0,warpTime=0,warpLast=null,warpSource='',returnTarget=toggle;
const setInert=(node,value)=>{node.inert=value;node.toggleAttribute('inert',value);if(value)node.setAttribute('aria-hidden','true');else node.removeAttribute('aria-hidden')};
const restoreFocus=()=>{if(!immersive)returnTarget.focus?.({preventScroll:true})};
function render(active,returnFocus=false){const performanceToggle=document.querySelector('#performanceToggle') as HTMLElement as HTMLElement;if(active&&performanceToggle?.getAttribute('aria-expanded')==='true')performanceToggle.click();immersive=active;document.body.classList.toggle('visualizer-fullscreen',active);toggle.setAttribute('aria-pressed',String(active));toggle.setAttribute('aria-label',active?window.SONORA_I18N.t('fullscreen.exit'):window.SONORA_I18N.t('fullscreen.enter'));chrome.forEach(node=>setInert(node,active));setInert(exit,!active||credits);if(credits){setInert(main,true);setInert(install,true);}if(active&&!credits)exit.focus?.({preventScroll:true});else if(returnFocus&&!credits)restoreFocus()}
function leave(returnFocus=true){wantsFullscreen=false;render(false,returnFocus);if(document.fullscreenElement===stage&&document.exitFullscreen)document.exitFullscreen()?.catch(()=>{});}
function enter(){if(immersive)return;returnTarget=credits?trigger:toggle;wantsFullscreen=true;render(true);if(!stage.requestFullscreen)return;try{stage.requestFullscreen()?.catch(()=>{/* CSS fullscreen is already active; a late rejection must not steal focus. */});}catch(_){/* Unsupported/denied native fullscreen keeps the same CSS fallback. */}}
function clearWarp(){envelope=0;warpTime=0;warpLast=null;warpSource='';displacement.setAttribute('scale','0');noise.setAttribute('baseFrequency','.012 .026');}
function closeCredits(restore=true){if(!credits)return;credits=false;returnTarget=trigger;dialog.hidden=true;document.body.classList.toggle('credits-open',false);setInert(main,false);setInert(install,false);if(performancePanel)setInert(performancePanel,false);clearWarp();if(restore&&priorFullscreen)render(true);else leave(false);trigger.focus?.({preventScroll:true});}
trigger.addEventListener('click',()=>{if(credits)return;priorFullscreen=immersive;credits=true;dialog.hidden=false;document.body.classList.toggle('credits-open',true);if(performancePanel)setInert(performancePanel,true);clearWarp();enter();render(true);close.focus?.({preventScroll:true});});
close.addEventListener('click',()=>closeCredits());
// Called only by the existing admitted drawing path: no second clock or audio graph.
window.SONORA.updateCredits=(now,bass,mids,highs,still,phase,native,audio)=>{
if(!credits)return;
const source=native?`${native.mode}:${native.generation}:${native.timeline?.track||''}`:(audio.src||'idle');
if(source!==warpSource){clearWarp();warpSource=source;}
if(still){clearWarp();warpSource=source;return;}
const elapsed=warpLast===null?16.67:Math.max(0,Math.min(80,now-warpLast));warpLast=now;
const clamp=value=>Number.isFinite(value)?Math.max(0,Math.min(1,value)):0;
const drive=clamp(bass)*.55+clamp(mids)*.3+clamp(highs)*.15;
if(native?.mode==='apple'||window.__sonoraLink){
  // Playback-position art only: deterministic deformation, including a held paused timeline.
  envelope=drive;warpTime=phase;
}else{
  const live=native?.mode==='microphone'||(!native&&!audio.paused);
  const target=live?drive:0;envelope+=(target-envelope)*(1-Math.exp(-elapsed/180));
  if(envelope<.001)envelope=0;
  if(target>.001)warpTime+=elapsed*.00035;
}
displacement.setAttribute('scale',(Math.min(6,envelope*6)).toFixed(3));
noise.setAttribute('baseFrequency',`${(.012+Math.sin(warpTime)*.002).toFixed(5)} ${(.026+Math.cos(warpTime*.7)*.003).toFixed(5)}`);
};
toggle.addEventListener('click',()=>{if(!credits)enter()});exit.addEventListener('click',()=>{if(!credits)leave()});document.addEventListener('keydown',event=>{if(credits){if(event.key==='Escape'){event.preventDefault();closeCredits();}else if(event.key==='Tab'){event.preventDefault();close.focus?.({preventScroll:true});}return;}if(event.key==='Escape'&&immersive)leave()});document.addEventListener('fullscreenchange',()=>{const native=document.fullscreenElement===stage;if(native&&!wantsFullscreen){document.exitFullscreen?.()?.catch(()=>{});return}wantsFullscreen=native;if(!native&&credits){closeCredits(false);return;}render(native,!native)});render(false)})();
