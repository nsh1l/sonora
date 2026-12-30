// Link source: a SoundCloud link first tries real spectrum analysis through the relay (the official HLS
// stream played by our own element); otherwise the official SoundCloud/Mixcloud embeds own playback and
// SONORA draws deterministic playback-position art from their widget timeline.
import {audio, state, welcome, loadTrack} from './ui';
import {resetPerformanceMemory, resetDub} from './main';
import {resetDice} from './styles/dice';
import type {HlsEngine, HlsInstance, LinkRuntimeState} from './types';

export let linkWallStart:number|null=null;
let linkState:null|LinkRuntimeState=null,linkGeneration=0,linkWatchdog=0,linkFrame:HTMLIFrameElement|undefined,linkApiRequested=false,linkMessageBound=false,linkHls:HlsInstance|null=null,linkTicket=0,hlsPromise:Promise<HlsEngine>|null=null;
const linkInput=document.querySelector('#linkUrl') as HTMLInputElement|null,linkLoadButton=document.querySelector('#linkLoad') as HTMLButtonElement|null,linkClearButton=document.querySelector('#linkClear') as HTMLButtonElement|null,linkWidget=document.querySelector('#linkWidget') as HTMLElement|null,recordClipButton=document.querySelector('#recordClip') as HTMLButtonElement|null;
const cleanLinkText=value=>typeof value==='string'?value.replace(/[\u0000-\u001f]/g,' ').slice(0,160):'';
function parseLinkUrl(raw){
  let url;try{url=new URL(raw)}catch(_){return null}
  if(url.protocol!=='https:')return null;
  const host=url.hostname.toLowerCase();
  const platform=/^(www\.)?soundcloud\.com$/.test(host)||host==='m.soundcloud.com'?'soundcloud':/^(www\.|go\.)?mixcloud\.com$/.test(host)?'mixcloud':null;
  if(!platform)return null;
  // A bare artist/user page is not a playable track or playlist; require user/slug at minimum.
  if(url.pathname.split('/').filter(Boolean).length<2)return null;
  return {platform,href:url.href};
}
function linkFail(message){
  state.textContent=window.SONORA_I18N.t('state.linkError');
  const sub=document.querySelector('#trackSub');if(sub)sub.textContent=message;
}
function linkClearError(){
  // Replace only the watchdog error copy; a late handshake must not overwrite playing/paused states.
  if(state.textContent===window.SONORA_I18N.t('state.linkError'))state.textContent=window.SONORA_I18N.t('state.linkReady');
}
function linkMeta(title,artist,duration){
  if(!linkState)return;
  if(title)linkState.title=cleanLinkText(title);
  if(artist)linkState.artist=cleanLinkText(artist);
  if(Number.isFinite(duration)&&duration>0)linkState.duration=duration;
  const name=document.querySelector('#trackName');if(name)name.textContent=linkState.title||(linkState.platform==='soundcloud'?'SoundCloud':'Mixcloud');
  const sub=document.querySelector('#trackSub');if(sub)sub.textContent=(linkState.artist?linkState.artist+' · ':'')+window.SONORA_I18N.t('track.link');
}
function clearLink(){
  linkTicket+=1;
  clearTimeout(linkWatchdog);linkWatchdog=0;linkWallStart=null;linkFrame=undefined;
  if(linkHls){try{linkHls.destroy()}catch(_){/* already detached */}linkHls=null;}
  linkState=null;window.__sonoraLink=null;
  if(linkWidget){linkWidget.hidden=true;if(linkWidget.replaceChildren)linkWidget.replaceChildren();}
  if(recordClipButton&&!recordClipButton.hidden)recordClipButton.disabled=false;
  if(linkClearButton)linkClearButton.hidden=true;
}
function closeLink(){
  const wasActive=Boolean(linkState);
  clearLink();
  if(!wasActive)return;
  state.textContent=window.SONORA_I18N.t('state.awaiting');
  const name=document.querySelector('#trackName');if(name)name.textContent=window.SONORA_I18N.t('track.empty');
  const sub=document.querySelector('#trackSub');if(sub)sub.textContent=window.SONORA_I18N.t('track.privacy');
  if(welcome)welcome.hidden=false;
  resetDice();resetPerformanceMemory();resetDub();
}
async function loadLink(){
  if(!linkInput||!linkWidget)return;
  const parsed=parseLinkUrl(linkInput.value.trim());
  if(!parsed){linkFail(window.SONORA_I18N.t('link.unsupported'));return;}
  // SoundCloud: real spectrum analysis through the relay first; the official embed stays the fallback.
  if(parsed.platform==='soundcloud'&&await loadReactive(parsed))return;
  embedWidget(parsed);
}
// Spectrum mode: the relay hands back a same-origin HLS playlist, so the shared local pipeline plays and analyses it.
async function loadReactive(parsed){
  const ticket=++linkTicket;
  state.textContent=window.SONORA_I18N.t('state.linkResolving');
  let data:{hls:string;title?:string;artist?:string}|null=null;
  try{
    const options=typeof AbortSignal!=='undefined'&&AbortSignal.timeout?{signal:AbortSignal.timeout(15000)}:{};
    const response=await fetch('/api/link/resolve?url='+encodeURIComponent(parsed.href),options);
    if(!response.ok)throw new Error('resolve');
    data=await response.json() as {hls:string;title?:string;artist?:string};
    if(!data?.hls)throw new Error('playlist');
  }catch(_){return false;}
  // A superseded load must not fall back to the embed on top of the newer link.
  if(ticket!==linkTicket)return true;
  let engine:HlsEngine|null=null;
  if(typeof audio.canPlayType!=='function'||!audio.canPlayType('application/vnd.apple.mpegurl')){
    engine=await loadHls().catch(()=>null);
    if(ticket!==linkTicket)return true;
    if(!engine||!engine.isSupported())return false;
  }
  loadTrack(data!.hls,cleanLinkText(data!.title)||'SoundCloud',(cleanLinkText(data!.artist)?cleanLinkText(data!.artist)+' · ':'')+window.SONORA_I18N.t('track.reactive'));
  if(engine){
    const hls=new engine();
    // A fatal relay failure drops back to the official embed; the track is never lost.
    hls.on(engine.Events.ERROR,(_,details)=>{if(details?.fatal&&linkHls===hls)embedWidget(parsed);});
    hls.loadSource(data.hls);
    hls.attachMedia(audio);
    linkHls=hls;
  }
  state.textContent=window.SONORA_I18N.t('state.linkReactive');
  return true;
}
function loadHls(){
  if(window.Hls)return Promise.resolve(window.Hls);
  if(!hlsPromise)hlsPromise=new Promise((ok,fail)=>{const script=document.createElement('script');script.src='/hls.light.min.js';script.async=true;script.onload=()=>ok(window.Hls);script.onerror=()=>{hlsPromise=null;fail(new Error('hls'))};(document.head||document.documentElement)?.appendChild?.(script);});
  return hlsPromise;
}
function embedWidget(parsed){
  clearLink();
  // The widget owns playback now: stop and clear the local element; the transport stays disabled while link is active.
  window.SONORA.releaseLocal?.();
  linkGeneration+=1;
  linkState={generation:linkGeneration,platform:parsed.platform,title:'',artist:'',position:0,duration:0,playing:false};
  window.__sonoraLink=linkState;
  const frame=document.createElement('iframe');
  frame.title=parsed.platform==='soundcloud'?'SoundCloud player':'Mixcloud player';
  frame.src=parsed.platform==='soundcloud'
    ?'https://w.soundcloud.com/player/?url='+encodeURIComponent(parsed.href)+'&auto_play=false'
    :'https://www.mixcloud.com/widget/iframe/?feed='+encodeURIComponent(parsed.href)+'&hide_cover=1';
  if(linkWidget.replaceChildren)linkWidget.replaceChildren(frame);else linkWidget.append(frame);
  linkFrame=frame;
  linkWidget.hidden=false;
  if(recordClipButton)recordClipButton.disabled=true;
  if(linkClearButton)linkClearButton.hidden=false;
  const name=document.querySelector('#trackName');if(name)name.textContent=parsed.platform==='soundcloud'?'SoundCloud':'Mixcloud';
  const sub=document.querySelector('#trackSub');if(sub)sub.textContent=window.SONORA_I18N.t('track.link');
  if(welcome)welcome.hidden=true;
  state.textContent=window.SONORA_I18N.t('state.linkReady');
  // The embed must prove itself; a silent handshake becomes a plain error state while the widget stays visible.
  linkWatchdog=setTimeout(()=>{
    if(linkState&&linkState.generation===linkGeneration&&!linkState.connected)linkFail(window.SONORA_I18N.t('link.loadError'));
  },9000);
  if(parsed.platform==='soundcloud')wireSoundCloud(frame,linkGeneration);else wireMixcloud(frame,linkGeneration);
}
function wireSoundCloud(frame,generation){
  const bind=()=>{
    if(!window.SC||!window.SC.Widget||generation!==linkGeneration||!linkState)return;
    const widget=new window.SC.Widget(frame);
    widget.bind(window.SC.Widget.Events.READY,()=>{
      if(!linkState||linkState.generation!==generation)return;
      linkState.connected=true;clearTimeout(linkWatchdog);linkClearError();
      widget.getCurrentSound(sound=>{if(sound&&linkState&&linkState.generation===generation)linkMeta(sound.title,sound.user&&sound.user.username,sound.duration/1000);});
    });
    widget.bind(window.SC.Widget.Events.PLAY,()=>{if(!linkState||linkState.generation!==generation)return;linkState.connected=true;linkState.playing=true;linkWallStart=performance.now();state.textContent=window.SONORA_I18N.t('state.playing');});
    widget.bind(window.SC.Widget.Events.PAUSE,()=>{if(!linkState||linkState.generation!==generation)return;if(linkWallStart!=null){linkState.position+=Math.max(0,(performance.now()-linkWallStart)/1000);linkWallStart=null;}linkState.playing=false;if(linkState.duration>0&&linkState.position<linkState.duration)state.textContent=window.SONORA_I18N.t('state.paused');});
    widget.bind(window.SC.Widget.Events.FINISH,()=>{if(!linkState||linkState.generation!==generation)return;linkState.playing=false;linkWallStart=null;linkState.position=linkState.duration;state.textContent=window.SONORA_I18N.t('state.ended');});
    widget.bind(window.SC.Widget.Events.PLAY_PROGRESS,event=>{
      if(!linkState||linkState.generation!==generation)return;
      linkState.connected=true;
      // Official progress wins; the wall clock rebases so the art stays smooth without drifting.
      if(event&&Number.isFinite(event.relativePosition)&&linkState.duration>0){linkState.position=event.relativePosition*linkState.duration;if(linkState.playing)linkWallStart=performance.now();}
    });
  };
  if(window.SC&&window.SC.Widget)bind();
  else if(!linkApiRequested){
    // Load the official widget API once; later link loads bind through the same script.
    linkApiRequested=true;
    const script=document.createElement('script');
    script.src='https://w.soundcloud.com/player/api.js';script.async=true;
    script.onload=()=>{if(linkState&&linkState.platform==='soundcloud')bind();};
    script.onerror=()=>linkFail(window.SONORA_I18N.t('link.loadError'));
    (document.head||document.documentElement)?.appendChild?.(script);
  }
}
function wireMixcloud(frame,generation){
  // The shared listener handles events; each new embed gets a fresh details request.
  bindMixcloudMessages();
  frame?.contentWindow?.postMessage(JSON.stringify({event:'command',method:'getCloudcastDetails'}),'https://www.mixcloud.com');
}
// Bind only when a Mixcloud embed is actually loaded: a Bun eval harness never exits while a global 'message' listener exists.
function bindMixcloudMessages(){
  if(linkMessageBound)return;
  linkMessageBound=true;
  window.addEventListener?.('message',event=>{
  if(!linkState||linkState.platform!=='mixcloud'||event.origin!=='https://www.mixcloud.com')return;
  let data;try{data=JSON.parse(event.data)}catch(_){return}
  const type=data&&data.event;
  if(type==='PLAYER_READY'||/DETAIL/.test(String(type))){
    linkState.connected=true;clearTimeout(linkWatchdog);linkClearError();
    const details=data.details||data.data;
    if(type!=='PLAYER_READY'&&details)linkMeta(details.name||details.title,details.owner&&details.owner.username,details.audio_length);
    else linkFrame?.contentWindow?.postMessage(JSON.stringify({event:'command',method:'getCloudcastDetails'}),'https://www.mixcloud.com');
  }else if(type==='PLAYER_PLAY'){
    linkState.connected=true;clearTimeout(linkWatchdog);
    linkState.playing=true;linkWallStart=performance.now();
    state.textContent=window.SONORA_I18N.t('state.playing');
  }else if(type==='PLAYER_PAUSE'){
    if(linkWallStart!=null){linkState.position+=(performance.now()-linkWallStart)/1000;linkWallStart=null;}
    linkState.playing=false;
    if(linkState.duration>0&&linkState.position<linkState.duration)state.textContent=window.SONORA_I18N.t('state.paused');
  }else if(type==='PLAYER_PROGRESS'){
    // Official progress wins; wall-clock accumulation rebases so pause never double counts.
    if(Number.isFinite(data.position)&&data.position>=0){linkState.position=data.position;if(linkState.playing)linkWallStart=performance.now();}
    if(Number.isFinite(data.duration)&&data.duration>0)linkState.duration=data.duration;
    linkState.connected=true;clearTimeout(linkWatchdog);
  }else if(type==='PLAYER_ENDED'){
    linkState.playing=false;linkWallStart=null;linkState.position=linkState.duration;
    state.textContent=window.SONORA_I18N.t('state.ended');
  }
  });
}
export {clearLink};
linkLoadButton?.addEventListener('click',loadLink);
linkClearButton?.addEventListener('click',closeLink);
linkInput?.addEventListener('keydown',event=>{if(event.key==='Enter')loadLink();});
if(linkInput)linkInput.placeholder=window.SONORA_I18N.t('link.placeholder');
window.SONORA.clearLink=closeLink;
