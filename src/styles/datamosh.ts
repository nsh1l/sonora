// Datamosh is a live P-frame-style reconstruction, not corrupted video decoding.
// Pigment state is Datamosh-owned; the previous-frame buffer is shared with Dub (dub.ts).
import {ctx, audio} from '../ui';
import {phase, resetDub, sceneTransition, captureArt, resizeArtBuffer} from '../main';
import {visualSource, timelinePosition, timelinePlaying, band, analyser, data} from '../audio';
import {dubFeedback, ensureFeedback} from './dub';
import type {Band, NativePayload} from '../types';

let moshLast:null|{source:string;position:number;still:boolean;now:number}=null,moshKey=0,moshGate=false,moshBandLevel=0,moshTriggerTime=-Infinity,moshEnergy=0,moshBurst=0,moshHit=-Infinity;
// Pigment state clears without touching Dub's geometry (main.resetDub orchestrates both).
export function resetMoshState(){moshLast=null;moshKey=0;moshGate=false;moshBandLevel=0;moshTriggerTime=-Infinity;moshEnergy=0;moshBurst=0;moshHit=-Infinity}
export function drawDatamosh(now:number,w:number,h:number,bass:Band,mids:Band,highs:Band,still:boolean,apple:boolean){
  const native:NativePayload|undefined=window.__sonoraNative,source=visualSource();
  const position=timelinePosition();
  if(moshLast&&(source!==moshLast.source||still!==moshLast.still||position<moshLast.position-.1||position>moshLast.position+2))resetDub();
  if(moshLast&&apple&&!still&&timelinePlaying()===false&&position===moshLast.position){if(sceneTransition){ctx.clearRect(0,0,w,h);ctx.drawImage(dubFeedback,0,0,dubFeedback.width,dubFeedback.height,0,0,w,h);}return;}
  const elapsed=moshLast?Math.min(80,Math.max(0,now-moshLast.now)):16.67;
  const fresh=!moshLast;moshLast={source,position,still,now};
  // ponytail: one shared previous-frame canvas, bounded 28x36 block field; use GPU advection only if measured fill-rate warrants it.
  const sharedCanvas=ensureFeedback();
  resizeArtBuffer(sharedCanvas);
  const feedback=sharedCanvas.getContext('2d'),dpr=sharedCanvas.width/w,t=still?0:phase*7;
  const energy=bass*.65+mids*.25+highs*.25;
  moshBurst*=Math.exp(-elapsed/240);
  if(!still&&!apple&&energy-moshEnergy>.08&&now-moshHit>260){moshBurst=Math.min(1,(energy-moshEnergy)*4);moshHit=now;}moshEnergy=energy;
  ctx.save();ctx.globalCompositeOperation='source-over';ctx.imageSmoothingEnabled=false;
  // A 40–250 Hz rising threshold refreshes pigment islands; held notes do not retrigger.
  const palette=['#172a2b','#dd5a44','#b6ca63','#59776d','#b59fbd'];
  if(fresh||still){ctx.fillStyle=palette[0];ctx.fillRect(0,0,w,h);moshKey=now;}
  else{
    ctx.drawImage(dubFeedback,0,0,dubFeedback.width,dubFeedback.height,0,0,w,h);
    const cols=28,rows=Math.min(36,Math.max(8,Math.round(cols*h/w))),bw=w/cols,bh=h/rows;
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
      const noise=Math.sin(x*12.9898+y*78.233+t*.7),flow=Math.sin(y*.35+t*.32);
      const dx=(flow*(2+bass*18)+noise*moshBurst*45)*elapsed/16.67;
      const dy=(Math.cos(x*.24-t*.21)*(1+mids*7)+noise*highs*5)*elapsed/16.67;
      const sx=Math.max(0,Math.min(w-bw,x*bw-dx)),sy=Math.max(0,Math.min(h-bh,y*bh-dy));
      ctx.drawImage(dubFeedback,sx*dpr,sy*dpr,bw*dpr,bh*dpr,x*bw,y*bh,bw+.5,bh+.5);
    }
    // Horizontal slice displacement holds old imagery, creating prediction-error smears.
    for(let i=0;i<5;i++){const sy=(.5+.46*Math.sin(i*2.1+t*.16))*h,sh=Math.min(h-sy,3+highs*18);ctx.globalAlpha=.45+moshBurst*.3;ctx.drawImage(dubFeedback,0,sy*dpr,dubFeedback.width,sh*dpr,Math.sin(i+t)*moshBurst*w*.12,sy,w,sh);}
    ctx.globalAlpha=1;
  }
  // Collaged pigment planes provide material for the motion vectors to tear apart.
  let triggerEnergy=0;
  if(!apple){
    if(native?.mode==='microphone')triggerEnergy=native.bands[0]; // Native bass is analyzed at 40–250 Hz.
    else if(analyser&&data&&!audio.paused){
      const binHz=analyser.context.sampleRate/analyser.fftSize;
      const from=Math.max(1,Math.ceil(40/binHz)),to=Math.min(data.length,Math.floor(250/binHz)+1);
      if(to>from)triggerEnergy=band(from,to);
    }
  }
  // Follow the local spectral floor so mastered tracks need not fall nearly silent to rearm.
  const rise=triggerEnergy-moshBandLevel;
  const rising=triggerEnergy>=.12&&rise>=.035&&!moshGate;
  if(rise<=.01||triggerEnergy<.12)moshGate=false;else if(rise>=.035)moshGate=true;
  moshBandLevel+=(triggerEnergy-moshBandLevel)*(1-Math.exp(-elapsed/450));
  const onset=!still&&!apple&&rising&&now-moshTriggerTime>=300;
  if(onset)moshTriggerTime=now;
  const refresh=fresh||still||onset;
  if(refresh){
    for(let i=0;i<7;i++){
      const x=w*(.12+i*.12+.07*Math.sin(i*3+t*.12)),y=h*(.18+.58*((i*3%7)/7));
      ctx.fillStyle=palette[1+i%4];ctx.globalAlpha=still||fresh?.88:.48;
      ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+w*.18,y-h*.2,x-w*.08,y+h*.3,x+w*.19,y+h*.28);ctx.lineTo(x+w*.23,y+h*.06);ctx.closePath();ctx.fill();
    }moshKey=now;
  }
  if(onset){
    ctx.globalAlpha=.07+highs*.08;ctx.fillStyle=palette[1+Math.floor((Math.sin(t*.16)+1)*1.49)];
    const x=w*(.5+.4*Math.sin(t*.13)),y=h*(.5+.35*Math.cos(t*.19));ctx.fillRect(x,y,w*(.04+bass*.09),h*.17);
  }
  if(!still){
    ctx.globalAlpha=.14;ctx.fillStyle='#d0cbbb';
    for(let i=0;i<14;i++){const x=(i*83+Math.floor(t*8)*19)%w,y=(i*37+Math.floor(t*4)*11)%h;ctx.fillRect(x,y,2+highs*9,1);}
  }
  ctx.restore();captureArt(dubFeedback);
}
