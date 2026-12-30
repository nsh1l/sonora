// Quiet Storm materials are analytic drawings, not cloth physics or isolated vocals.
import {ctx} from '../ui';
import {phase} from '../main';
import type {Band} from '../types';

export function drawVelvet(w:number,h:number,bass:Band,mids:Band,highs:Band,still:boolean){
  // ponytail: four planes x twelve feather shells x 97 vertices; profile before adding finer nap.
  const t=still?0:phase,unit=Math.min(w*.46,h*.44),ox=w*(w<760?.5:.57),oy=h*.48;
  ctx.save();
  for(let plane=0;plane<4;plane++){
    const angle=-.46+plane*.38+Math.sin(t*.23+plane)*.09,c=Math.cos(angle),s=Math.sin(angle);
    const x=ox+(plane-1.5)*unit*.11,y=oy+(plane-1.5)*unit*.13;
    const light=ctx.createRadialGradient(x+Math.sin(t*.31+plane+mids*.65)*unit*.26,y-unit*.13,0,x,y,unit*.75);
    light.addColorStop(0,plane%2?'#d89764':'#c77c86');light.addColorStop(.48,plane%2?'#874c55':'#654559');light.addColorStop(1,'#173635');
    ctx.fillStyle=light;
    for(let shell=0;shell<12;shell++){
      const feather=1-shell*.018,breath=1+bass*.075+Math.sin(t*.42+plane)*.018;
      ctx.beginPath();
      for(let i=0;i<=96;i++){
        const a=i/96*Math.PI*2,shoulder=1+.12*Math.sin(a*2+plane*.8)+.045*Math.cos(a*3+t*.19);
        const u=Math.cos(a)*unit*.64*shoulder*feather*breath,v=Math.sin(a)*unit*(.23+plane*.018)*feather*breath;
        const px=x+u*c-v*s,py=y+u*s+v*c;i?ctx.lineTo(px,py):ctx.moveTo(px,py);
      }
      ctx.closePath();ctx.globalAlpha=.025+shell*.0015;ctx.fill();
    }
    // Nap stays broad and dim; high-band energy changes its tint, never sparks or flicker.
    ctx.globalAlpha=.018+highs*.016;ctx.fillStyle='#eab18c';ctx.fill();
  }
  ctx.restore();
}
