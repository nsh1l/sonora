// A woven field of Lissajous trajectories; the mid band changes their orbit ratio.
import {ctx} from '../ui';
import {phase} from '../main';
import type {Band} from '../types';

export function drawOrbit(cx:number,cy:number,R:number,pulse:number,mids:Band,highs:Band){
  // A woven field of Lissajous trajectories; the mid band changes their orbit ratio.
  for(let ribbon=0;ribbon<15;ribbon++){const shift=ribbon*.095,scale=R*(.76+ribbon*.025)*pulse;ctx.beginPath();for(let i=0;i<=420;i++){const t=i/420*Math.PI*2,x=cx+Math.sin(t*(2+mids*.3)+phase+shift)*scale*1.16,y=cy+Math.sin(t*3-phase*.75+shift*2)*scale*.66; i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.strokeStyle=`hsla(${ribbon%3===0?17:175+ribbon*3},80%,${ribbon%3===0?71:76}%,${.18+ribbon*.022})`;ctx.lineWidth=ribbon%3===0?2.2:1;ctx.stroke()}
  for(let n=0;n<22;n++){const t=n*Math.PI*2/22+phase*.26,r=R*(.8+highs*.22);ctx.beginPath();ctx.arc(cx+Math.sin(2*t+phase)*r*1.16,cy+Math.sin(3*t-phase*.75)*r*.66,1.2+highs*3,0,Math.PI*2);ctx.fillStyle=n%4?'#b6f5d4':'#ff917b';ctx.fill()}
}
