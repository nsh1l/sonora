// Dub keeps a single feedback canvas and sampled geometry, never a growing stack of bitmaps.
// Owns the shared previous-frame feedback buffer that Dub and Datamosh both paint through.
import {ctx} from '../ui';
import {phase, resetDub, sceneTransition, captureArt, resizeArtBuffer} from '../main';
import {visualSource, timelinePosition, timelinePlaying} from '../audio';
import type {Band} from '../types';

export let dubFeedback:HTMLCanvasElement|undefined;
let dubHistory:{now:number;points:number[][];bass:Band;highs:Band}[]=[],dubLast:null|{source:string;position:number;now:number}=null,dubTransient=0,dubPrevious=0,dubHit=-Infinity,dubStill=false;
export function ensureFeedback(){if(!dubFeedback)dubFeedback=document.createElement('canvas');return dubFeedback}
// Dub's delayed-geometry state resets without touching Datamosh's pigment (main.resetDub orchestrates both).
export function resetDubState(){dubHistory.length=0;dubLast=null;dubTransient=0;dubPrevious=0;dubHit=-Infinity;if(dubFeedback)dubFeedback.getContext('2d')!.clearRect(0,0,dubFeedback.width,dubFeedback.height)}
export function drawDub(now:number,w:number,h:number,cx:number,cy:number,R:number,bass:Band,mids:Band,highs:Band,still:boolean,apple:boolean){
  const source=visualSource();
  const position=timelinePosition();
  if(dubLast&&(dubLast.source!==source||position<dubLast.position-.1||position>dubLast.position+2||still!==dubStill))resetDub();
  const elapsed=dubLast?Math.max(0,now-dubLast.now):16.67;
  dubLast={source,position,now};dubStill=still;
  // A paused playback-position instrument stays still; it is not analyzed audio.
  if(apple&&!still&&timelinePlaying()===false&&dubHistory.length){if(sceneTransition){ctx.clearRect(0,0,w,h);ctx.drawImage(dubFeedback,0,0,dubFeedback.width,dubFeedback.height,0,0,w,h);}return;}
  const sharedCanvas=ensureFeedback();
  resizeArtBuffer(sharedCanvas);
  const feedback=sharedCanvas.getContext('2d');
  if(still){ctx.clearRect(0,0,w,h);dubHistory.length=0;dubTransient=0;}
  else{
    ctx.clearRect(0,0,w,h);ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=Math.pow(.987,elapsed/16.67);
    ctx.translate(cx,cy);ctx.rotate(Math.sin(phase*.7)*.004);const zoom=1.004+bass*.007;ctx.scale(zoom,zoom);
    ctx.drawImage(dubFeedback,0,0,dubFeedback.width,dubFeedback.height,-cx,-cy,w,h);ctx.restore();
    ctx.fillStyle=`rgba(8,11,18,${1-Math.pow(.995,elapsed/16.67)})`;ctx.fillRect(0,0,w,h);
    dubTransient*=Math.exp(-elapsed/150);
    const drive=bass*.65+mids*.2+highs*.35;
    if(!apple&&drive-dubPrevious>.10&&now-dubHit>180){dubTransient=Math.min(1,(drive-dubPrevious)*3);dubHit=now;}
    dubPrevious=drive;
  }
  const points=[];
  for(let i=0;i<=180;i++){
    const t=i/180,a=t*Math.PI*2;
    const warp=Math.sin(a*3+phase*2)*(.20+mids*.23)+Math.sin(a*17-phase*3)*highs*.10;
    const r=R*(.49+bass*.25+warp);
    points.push([cx+Math.cos(a+phase*.6)*r*1.17,cy+Math.sin(a*2-phase*.45)*r*.72]);
  }
  if(!still){
    dubHistory.push({now,points,bass,highs});
    // ponytail: 96 geometry snapshots / 900ms; use a time-resampled ring only if measured high-refresh cost warrants it.
    while(dubHistory.length>96||dubHistory[0].now<now-900)dubHistory.shift();
  }
  function ribbon(sample,tap){
    const shift=still?0:dubTransient*(8+sample.highs*16);
    for(let color=0;color<3;color++){
      ctx.beginPath();sample.points.forEach(([x,y],i)=>{x+=(color-1)*shift+tap*12*Math.sin(phase);y+=tap*9; i?ctx.lineTo(x,y):ctx.moveTo(x,y);});
      ctx.strokeStyle=['#ff397c','#55ffe4','#8970ff'][color];ctx.shadowColor=ctx.strokeStyle;
      ctx.shadowBlur=color===1?(12+sample.bass*38)/(tap+1):0;ctx.lineWidth=(3+sample.bass*17)/(1+tap*.5);
      ctx.globalAlpha=(color===1?.40:.22)/(1+tap*.7);ctx.stroke();
    }
  }
  ctx.save();ctx.globalCompositeOperation='lighter';
  if(!still)for(let tap=3;tap>=1;tap--){const target=now-tap*180;let sample;for(let i=dubHistory.length-1;i>=0;i--)if(dubHistory[i].now<=target){sample=dubHistory[i];break;}if(sample)ribbon(sample,tap);}
  ribbon({points,bass,highs},0);
  ctx.shadowBlur=0;ctx.globalAlpha=.65;
  for(let i=0;i<24;i++){const [x,y]=points[(i*7)%points.length];ctx.beginPath();ctx.arc(x+Math.sin(i+phase)*highs*30,y+Math.cos(i*2-phase)*highs*30,1+highs*5+bass*2,0,Math.PI*2);ctx.fillStyle=i%2?'#55ffe4':'#ff397c';ctx.fill();}
  ctx.restore();
  captureArt(dubFeedback);
}
