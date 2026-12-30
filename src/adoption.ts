// Adoption layer — deep link, Share frame, Record clip. main.ts calls initAdoption() as its last
// statement, preserving the old module block's deferred execution (setStyle exists first).
export function initAdoption(){
const {t}=window.SONORA_I18N;
const linked=new URLSearchParams(location.search).get('scene');
if(['bloom','orbit','tide','dub','datamosh','cymatic','dice','velvet','enso'].includes(linked ?? ''))window.SONORA.setStyle(linked!);
const art=document.querySelector('#art') as HTMLCanvasElement|null;
const artCanvas=art!;
const shareFrame=document.querySelector('#shareFrame') as HTMLButtonElement|null,recordClip=document.querySelector('#recordClip') as HTMLButtonElement|null;
shareFrame?.addEventListener('click',()=>{
  artCanvas.toBlob(blob=>{
    if(!blob)return;
    const image=new File([blob],'sonora-frame.png',{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[image]}))
      navigator.share({files:[image],title:'SONORA',text:t('brand.tagline'),url:location.origin+'/?scene='+(document.querySelector('#scene') as HTMLSelectElement).value}).catch(()=>{});
    else{const anchor=document.createElement('a');anchor.href=URL.createObjectURL(blob);anchor.download='sonora-frame.png';anchor.click();URL.revokeObjectURL(anchor.href);}
  });
});
const CLIP_MAX_MS=30000;
if(recordClip){
  const supported=typeof MediaRecorder==='function'&&typeof artCanvas.captureStream==='function';
  const type=supported?[['video/mp4','mp4'],['video/webm;codecs=vp9,opus','webm'],['video/webm','webm']].find(([mime])=>MediaRecorder.isTypeSupported(mime)):null;
  if(!type)recordClip.hidden=true;
  else{
    let recorder=null,timer=0;
    const stop=()=>{
      clearTimeout(timer);
      const active=recorder;recorder=null;
      if(active&&active.state!=='inactive')active.stop();
      recordClip.setAttribute('aria-pressed','false');
      recordClip.textContent=t('record.clip');
    };
    recordClip.addEventListener('click',()=>{
      if(recorder){stop();return;}
      const chunks=[],stream=artCanvas.captureStream(30);
      for(const track of window.SONORA.recordTracks?.()??[])stream.addTrack(track);
      try{recorder=new MediaRecorder(stream,{mimeType:type[0]})}catch(_){return}
      recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)};
      recorder.onerror=stop;
      recorder.onstop=()=>{
        const blob=new Blob(chunks,{type:type[0]});
        const anchor=document.createElement('a');anchor.href=URL.createObjectURL(blob);anchor.download='sonora-clip.'+type[1];anchor.click();URL.revokeObjectURL(anchor.href);
      };
      recorder.start();
      recordClip.setAttribute('aria-pressed','true');
      recordClip.textContent=t('record.stop');
      timer=setTimeout(stop,CLIP_MAX_MS);
    });
  }
}
}
