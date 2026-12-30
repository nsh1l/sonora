// Web Audio analysis: the shared analyser pipeline and the band-value/timeline helpers every renderer reads.
// Band values are normalized 0..1 energies (BandValues contract in types.ts).
import {audio, state} from './ui';
import {linkWallStart} from './link';
import type {Band} from './types';

export let analyser:AnalyserNode|undefined,data:Uint8Array<ArrayBuffer>|undefined,recordDest:MediaStreamAudioDestinationNode|undefined;

function setupAudio(){if(analyser)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC){state.textContent=window.SONORA_I18N.t('state.unavailable');return}const ac=new AC(),source=ac.createMediaElementSource(audio);analyser=ac.createAnalyser();analyser.fftSize=1024;analyser.smoothingTimeConstant=.78;source.connect(analyser);analyser.connect(ac.destination);recordDest=ac.createMediaStreamDestination();source.connect(recordDest);window.SONORA.recordTracks=()=>recordDest?recordDest.stream.getAudioTracks():[];data=new Uint8Array(analyser.frequencyBinCount)}
export function visualSource(){const link=window.__sonoraLink;if(link)return `link:${link.generation}:${link.platform}`;const native=window.__sonoraNative;return native&&native.mode!=='local'?`${native.mode}:${native.generation}:${native.timeline?.track||''}`:(audio.src||'idle');}
export function timelinePosition(){const native=window.__sonoraNative;if(native&&native.mode==='apple')return native.timeline.position;const link=window.__sonoraLink;if(link){let p=Number.isFinite(link.position)?link.position:0;if(link.playing&&linkWallStart!=null)p+=Math.max(0,(performance.now()-linkWallStart)/1000);return link.duration>0?Math.min(p,link.duration):p;}return audio.currentTime;}
export function timelinePlaying(){const native=window.__sonoraNative;if(native&&native.mode==='apple')return native.timeline.playing;const link=window.__sonoraLink;if(link)return link.playing===true;return null;}
// Sum one FFT bin range into a normalized band value.
export function band(from:number,to:number):Band{let sum=0;for(let i=from;i<to;i++)sum+=data![i];return sum/((to-from)*255)}

export {setupAudio};
// The link wall-clock anchor is owned by src/link.ts; the deterministic timeline math only reads it.
