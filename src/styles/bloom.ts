// Bass opens petals on attack; mids fold the sustained contours; treble cuts finer edges and veins.
import {ctx, density} from '../ui';
import type {Band, ShapeSnapshot} from '../types';

export function drawBloom(cx:number,cy:number,R:number,shape:ShapeSnapshot,highs:Band){
  const bp=shape.phase,bm=shape.mids,bh=shape.highs,attack=shape.attack,opening=1+shape.open*.22+attack*.13;
  const layers=7+density,veins=26+density*4;
  for(let layer=0;layer<layers;layer++){const size=R*(.58+layer*.06)*opening,rotation=bp*(layer%2?1:-1)+layer*.29;
    ctx.beginPath();for(let i=0;i<=240;i++){const a=i/240*Math.PI*2,petal=Math.pow(Math.abs(Math.cos(5*a+rotation)),.8+attack*.32+shape.open*.1),r=size*(.28+.73*petal)+R*bm*.13*Math.sin(11*a+bp*2)+R*bh*.06*Math.sin(31*a+bp*3+layer);const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*(.85+.09*Math.sin(bp+layer));i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.fillStyle=`hsla(${layer<4?174:12+layer*3},${layer<4?64:74}%,${layer<4?34:48}%,.035)`;ctx.fill();ctx.strokeStyle=`hsla(${layer<4?167:9+layer*3},80%,${layer<4?69:66}%,${.25+layer*.028})`;ctx.lineWidth=layer%3===0?1.6:.8;ctx.stroke()}
  for(let n=0;n<veins;n++){const a=n*Math.PI*2/veins+bp*.14,r=R*(.38+.52*Math.abs(Math.cos(5*a+bp)))*opening,fold=.34+bm*.12+shape.open*.08;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*r*.3,cy+Math.sin(a)*r*.3);ctx.quadraticCurveTo(cx+Math.cos(a+fold)*r*.75,cy+Math.sin(a+fold)*r*.75,cx+Math.cos(a)*r,cy+Math.sin(a)*r);ctx.strokeStyle=`rgba(195,247,221,${.12+highs*.5})`;ctx.lineWidth=.7+highs*.35+shape.open*.2;ctx.stroke()}
}
