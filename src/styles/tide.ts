// Horizontal contour strata cover the entire field instead of another radial variation.
// Tide owns its bounded sample history; main.ts resets it through resetTideMemory.
import {ctx, density, release, offsetX, offsetY, holdShape, audio} from '../ui';
import {analyser} from '../audio';
import type {Band, NativePayload, ShapeSnapshot} from '../types';

export let tideHistory:{bass:Band;mids:Band;highs:Band;phase:number;age:number}[]=[],tideEmit=0;
export function resetTideMemory(){tideHistory.length=0;tideEmit=0}
export function drawTide(w:number,h:number,shape:ShapeSnapshot,now:number,native:NativePayload|undefined,elapsed:number,bass:Band,mids:Band,highs:Band,live:boolean,still:boolean){
  // Horizontal contour strata cover the entire field instead of another radial variation.
  const count=21+density*5,t=shape.phase,mid=shape.mids,hi=shape.highs;
  for(let row=0;row<count;row++){const y=h*(.11+row*.8/count+offsetY*.5),amp=h*(.03+shape.level*.13),bend=Math.sin(row*.32+t)*amp;ctx.beginPath();ctx.moveTo(0,h);for(let i=0;i<=140;i++){const x=i/140*w,u=i/140,edge=Math.sin(u*Math.PI),wave=Math.sin((u+offsetX)*11+t*1.4+row*.21)*amp*.34+Math.sin((u+offsetX)*23-t+row*.35)*hi*amp*.5;ctx.lineTo(x,y+bend*edge+wave*edge+Math.sin((u+offsetX)*4+row*.13)*mid*h*.12)}ctx.lineTo(w,h);ctx.closePath();ctx.fillStyle=`hsla(${row<count*.42?178+row*3:18+row*3},${row<count*.42?57:75}%,${row<count*.42?24:48}%,${.065+row*.002})`;ctx.fill();ctx.strokeStyle=`hsla(${row<count*.42?169:22+row*2},80%,75%,${.1+row*.012+highs*.08})`;ctx.lineWidth=(row%5===0?1.5:.7)+highs*.2;ctx.stroke()}
  const genuine=native?.mode==='microphone'||((!native||native.mode==='local')&&Boolean(analyser&&audio.src));
  if(still||!genuine){tideHistory.length=0;tideEmit=0;}
  else if(live&&!holdShape){
    const tau=[850,1800,3200][release-1];
    for(const sample of tideHistory)sample.age+=elapsed;
    while(tideHistory.length&&tideHistory[0].age>tau*3)tideHistory.shift();
    if(Math.max(bass,mids,highs)>.055&&now-tideEmit>=90){tideHistory.push({bass,mids,highs,phase:t,age:0});tideEmit=now;if(tideHistory.length>24)tideHistory.shift()}
  }
  for(let j=0;j<tideHistory.length;j++){const sample=tideHistory[j],fade=Math.exp(-sample.age/[850,1800,3200][release-1]),y=h*(.15+j*.68/24+offsetY*.5);ctx.beginPath();for(let i=0;i<=80;i++){const u=i/80,x=u*w,edge=Math.sin(u*Math.PI),wave=Math.sin((u+offsetX)*12+sample.phase+j*.4)*sample.bass*h*.065+Math.sin((u+offsetX)*25+sample.phase)*sample.mids*h*.025;i?ctx.lineTo(x,y+wave*edge):ctx.moveTo(x,y+wave*edge)}ctx.strokeStyle=`rgba(182,245,212,${(.08+.24*fade+highs*.08).toFixed(3)})`;ctx.lineWidth=.6+highs*.8;ctx.stroke()}
}
