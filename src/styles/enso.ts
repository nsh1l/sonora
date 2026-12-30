// Ensō: one track is one brushstroke circle around the field center; redrawn statelessly each frame.
import {ctx} from '../ui';
import {visualSource} from '../audio';
import type {Band, NativePayload} from '../types';

let ensoState:null|{source:string;angle:number;gate:number;pressure:number;last:number}=null;
function ensProgress(position,duration){const progress=Number.isFinite(duration)&&duration>0?position/duration:position/240;return Math.min(1,Math.max(0,progress))*Math.PI*2;}
export function drawEnso(w:number,h:number,bass:Band,mids:Band,highs:Band,still:boolean,apple:boolean,playing:boolean,position:number){
  const native:NativePayload|undefined=window.__sonoraNative,source=visualSource();
  const duration=apple?(native&&native.mode==='apple'?native.timeline.duration:window.__sonoraLink&&window.__sonoraLink.duration>0?window.__sonoraLink.duration:undefined):undefined;
  const now=performance.now();
  // A source switch starts a fresh stroke; silence and pause hold the current one.
  if(!ensoState||ensoState.source!==source)ensoState={source,angle:apple?ensProgress(position,duration):0,gate:0,pressure:0,last:now};
  const state=ensoState,elapsed=Math.max(0,Math.min(80,now-state.last));state.last=now;
  const held=apple?still||playing===false:!playing;
  if(apple&&!still)state.angle=ensProgress(position,duration);
  else if(!apple&&playing&&!still){
    // Live brush: elapsed-time advance gated by the real bands, so silence decays to a hold.
    const activity=Math.min(1,(bass+mids+highs)*2.2);
    state.gate+=(activity-state.gate)*(1-Math.exp(-elapsed/220));
    state.angle+=elapsed/1000*(Math.PI*2/240)*(0.55+mids*3.2)*state.gate;
  }
  // Held strokes must not ease: a paused or reduced-motion timeline redraws the identical frame.
  if(!held)state.pressure+=(bass-state.pressure)*(1-Math.exp(-elapsed/300));
  const span=Math.min(state.angle,Math.PI*2+.12);
  if(span<=0)return;
  const unit=Math.min(w,h)*.5,cx=w*.5,cy=h*.5,R=unit*.6,pressure=state.pressure,seed=Math.floor(state.angle*8),start=-Math.PI*.5,step=.026,count=Math.floor(span/step);
  const hash=n=>Math.abs(Math.sin(n)*43758.5453)%1;
  const wobble=i=>(hash(i*12.9898+seed*78.233+.37)-.5)*unit*.016;
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  // Ink bleed underlay: bass presses brush width and bleed opacity, never stepping instantly.
  ctx.strokeStyle=`rgba(244,234,211,${(.05+pressure*.13).toFixed(3)})`;ctx.lineWidth=unit*(.075+pressure*.13);
  ctx.beginPath();let pen=false;
  for(let i=0;i<=count;i++){
    if(hash(i*12.9898+seed*78.233)<highs*.5){pen=false;continue;}
    const a=start+i*step,j=wobble(i),x=cx+Math.cos(a)*(R+j),y=cy+Math.sin(a)*(R+j);
    pen?ctx.lineTo(x,y):ctx.moveTo(x,y);pen=true;
  }
  if(pen)ctx.stroke();
  // Main chalk stroke with entry/exit taper; high treble opens dry-brush gaps (飛白).
  ctx.strokeStyle=`rgba(244,234,211,${(.5+pressure*.24).toFixed(3)})`;
  for(let i=0;i<count;i++){
    if(hash((i+.5)*12.9898+seed*78.233+7.7)<highs*.45)continue;
    const a0=start+i*step,a1=a0+step*1.9,taper=Math.min(1,i/7,(count-i)/7),wob=.78+.4*Math.abs(Math.sin(a0*2.3+seed*.63));
    ctx.lineWidth=unit*(.028+pressure*.06)*(.55+.45*taper)*wob;
    ctx.beginPath();ctx.moveTo(cx+Math.cos(a0)*(R+wobble(i)),cy+Math.sin(a0)*(R+wobble(i)));ctx.lineTo(cx+Math.cos(a1)*(R+wobble(i+1)),cy+Math.sin(a1)*(R+wobble(i+1)));ctx.stroke();
  }
  // Faint vermilion misregistration edge rides slightly off the ink line.
  ctx.strokeStyle=`rgba(255,87,63,${(.14+highs*.12).toFixed(3)})`;ctx.lineWidth=unit*.013;
  ctx.beginPath();pen=false;
  for(let i=0;i<=count;i++){
    if(hash(i*78.233+seed*12.7+3.1)<highs*.62){pen=false;continue;}
    const a=start+(i+5)*step,j=wobble(i+9)*1.4,x=cx+Math.cos(a)*(R+j)+unit*.02,y=cy+Math.sin(a)*(R+j)-unit*.012;
    pen?ctx.lineTo(x,y):ctx.moveTo(x,y);pen=true;
  }
  if(pen)ctx.stroke();
  ctx.restore();
}
