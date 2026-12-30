// Cymatic: nodal powder / spectral misregistration, not a physical plate simulation.
import {ctx} from '../ui';
import {phase} from '../main';
import type {Band} from '../types';

export function drawCymatic(w:number,h:number,cx:number,cy:number,bass:Band,mids:Band,highs:Band,still:boolean){
  // Cymatic: nodal powder / spectral misregistration, not a physical plate simulation.
  // ponytail: fixed 96x96 field; raise resolution only after profiling, no particle histories.
  const size=Math.min(w*.78,h*.82),step=size/96,m=3+bass*4,n=5+mids*6;
  const t=still?0:phase,warp=Math.sin(t*.41)*.55,threshold=.14+bass*.18;
  const cm=[],cn=[];for(let i=0;i<96;i++){const u=(i+.5)/96;cm.push(Math.cos(m*Math.PI*u));cn.push(Math.cos(n*Math.PI*u));}
  ctx.save();ctx.translate(w<760?w*.5:cx,cy);ctx.rotate(.12+Math.sin(t*.23)*.09);ctx.globalCompositeOperation='lighter';
  for(let y=0;y<96;y++)for(let x=0;x<96;x++){
    const field=cm[x]*cn[y]-cn[x]*cm[y]+warp*(cn[x]*cn[y]-cm[x]*cm[y]);
    const density=Math.max(0,1-Math.abs(field)/threshold);if(!density)continue;
    const grain=((x*73+y*151+x*y*13)%97)/97,grainSize=step*(.18+density*.62);
    const px=(x-47.5)*step+(grain-.5)*step*.65,py=(y-47.5)*step;
    ctx.globalAlpha=(.2+density*.7)*(.55+grain*.45);
    ctx.fillStyle='#347fff';ctx.fillRect(px+step*(.8+highs*2.4),py-step*.4,grainSize,grainSize);
    ctx.fillStyle=field>0?'#ff573f':'#f4ead3';ctx.fillRect(px,py,grainSize,grainSize);
  }
  ctx.restore();
}
