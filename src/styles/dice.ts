// Dice: opposite faces sum to seven; pips live in each face's fixed local basis.
import {ctx} from '../ui';
import type {Band} from '../types';

const dicePips=[[],[[0,0]],[[-.48,-.48],[.48,.48]],[[-.48,-.48],[0,0],[.48,.48]],[[-.48,-.48],[.48,-.48],[-.48,.48],[.48,.48]],[[-.48,-.48],[.48,-.48],[0,0],[-.48,.48],[.48,.48]],[[-.48,-.48],[.48,-.48],[-.48,0],[.48,0],[-.48,.48],[.48,.48]]];
const diceFaces=[
  {value:1,n:[0,0,1],u:[1,0,0],v:[0,1,0]},
  {value:6,n:[0,0,-1],u:[-1,0,0],v:[0,1,0]},
  {value:2,n:[1,0,0],u:[0,1,0],v:[0,0,1]},
  {value:5,n:[-1,0,0],u:[0,-1,0],v:[0,0,1]},
  {value:3,n:[0,1,0],u:[0,0,1],v:[1,0,0]},
  {value:4,n:[0,-1,0],u:[0,0,-1],v:[1,0,0]}
];
let diceState:null|{source:string;still:boolean;position:number|null;last:number;time:number;steps:number;bodies:{x:number;y:number;size:number;r:number;vx:number;vy:number}[];afterimages:{stamp:number;shapes:unknown}[];lastImage:number}|null=null;
export function resetDice(){diceState=null;}
const diceLayout=[[-1.8,-1.8,.38],[0,-1.8,.34],[1.8,-1.8,.4],[-1.8,0,.36],[0,0,.43],[1.8,0,.37],[0,1.8,.39]];
function diceBodies(){return diceLayout.map(([x,y,size],i)=>({x,y,size,r:size*Math.sqrt(3),vx:(i%2?-.8:.8)+i*.07,vy:(i%3-1)*.5+.25}));}
function stepDice(bodies:NonNullable<typeof diceState>["bodies"]){
  const dt=1/60;
  for(const [i,b] of bodies.entries()){
    const turn=(i%2?-.32:.32)*dt,cos=Math.cos(turn),sin=Math.sin(turn),vx=b.vx*cos-b.vy*sin;
    b.vy=b.vx*sin+b.vy*cos;b.vx=vx;
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    for(const [p,v] of [['x','vx'],['y','vy']]){
      const limit=3-b.r;
      if(b[p]<-limit){b[p]=-limit;b[v]=Math.abs(b[v]);}
      if(b[p]>limit){b[p]=limit;b[v]=-Math.abs(b[v]);}
    }
  }
  // shortcut: circular 2D proxies approximate rotating cubes; use oriented rigid bodies for exact contacts.
  for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
    const a=bodies[i],b=bodies[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),overlap=a.r+b.r-d;
    if(overlap<=0)continue;
    const nx=d?dx/d:1,ny=d?dy/d:0,relative=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
    a.x-=nx*overlap/2;a.y-=ny*overlap/2;b.x+=nx*overlap/2;b.y+=ny*overlap/2;
    if(relative<0){a.vx+=relative*nx;a.vy+=relative*ny;b.vx-=relative*nx;b.vy-=relative*ny;}
  }
  for(const b of bodies){const limit=3-b.r;b.x=Math.max(-limit,Math.min(limit,b.x));b.y=Math.max(-limit,Math.min(limit,b.y));}
}
export function drawDice(now:number,w:number,h:number,bass:Band,mids:Band,highs:Band,still:boolean,live:boolean,apple:boolean,source:string,position:number){
  const clamp=value=>Number.isFinite(value)?Math.max(0,Math.min(1,value)):0;
  if(!diceState||diceState.source!==source||diceState.still!==still||diceState.position!==null&&(position<diceState.position-.1||position>diceState.position+2))
    diceState={source,still,position:null,last:now,time:0,steps:0,bodies:diceBodies(),afterimages:[],lastImage:-Infinity};
  const state=diceState,elapsed=Math.max(0,Math.min(80,now-state.last));state.last=now;state.position=position;
  const levels=[bass,mids,highs].map(clamp);
  if(!apple&&live&&!still)state.time+=elapsed/1000*(levels[0]*1.2+levels[1]*.7+levels[2]*.4);
  // shortcut: Apple repeats a 30-second simulation to bound seek work; use checkpoints for longer unique sequences.
  const t=still?0:apple?Math.max(0,Number.isFinite(position)?position:0)%30:state.time;
  const target=Math.floor(t*60+1e-8);
  if(target<state.steps){state.bodies=diceBodies();state.steps=0;state.afterimages=[];state.lastImage=-Infinity;}
  while(state.steps<target){stepDice(state.bodies);state.steps++;}
  const unit=Math.min(w*.075,h*.075),ox=w*.5+unit*.24*Math.sin(t*.37),oy=h*.48+unit*.2*Math.sin(t*.29),angle=.12*Math.sin(t*.31),cos=Math.cos(angle),sin=Math.sin(angle),faces=[];
  const boxPoint=(x,y)=>[ox+(x*cos-y*sin)*unit,oy+(x*sin+y*cos)*unit];
  for(let i=0;i<state.bodies.length;i++){
    const {x:px,y:py,size}=state.bodies[i],a=.42+i*.71+t*(.25+i*.023),b=.56+i*1.13+t*(.34+i*.019),c=i*.39+t*(.18+i*.017);
    const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c);
    const rotate=([x,y,z]:number[])=>{const yy=y*ca-z*sa,zz=y*sa+z*ca,xx=x*cb+zz*sb;z=-x*sb+zz*cb;return [xx*cc-yy*sc,xx*sc+yy*cc,z];};
    const scale=unit*size;
    const point3=q=>{const r=rotate(q);return [...boxPoint(px+r[0]*size,py+r[1]*size),r[2]*scale+i*.03*unit];};
    for(const face of diceFaces){
      const normal=rotate(face.n);if(normal[2]<=.001)continue;
      const point=(u,v)=>point3(face.n.map((n,k)=>n+face.u[k]*u+face.v[k]*v));
      faces.push({i,face,normal,point,depth:point(0,0)[2]});
    }
  }
  faces.sort((a,b)=>a.depth-b.depth);
  const shapes=faces.map(({i,face,normal,point})=>{
    const edge=[];for(let side=0;side<4;side++)for(let j=0;j<8;j++){
      const t=j/8;edge.push(point(side===0?-1+2*t:side===1?1:side===2?1-2*t:-1,side===0?-1:side===1?-1+2*t:side===2?1:1-2*t));
    }
    const pips=dicePips[face.value].map(([u,v])=>Array.from({length:12},(_,j)=>{const angle=j/12*Math.PI*2;return point(u+Math.cos(angle)*.145,v+Math.sin(angle)*.145)}));
    return {i,normal,edge,pips};
  });
  const stamp=t*1000;
  if(!still&&stamp-state.lastImage>=45){state.afterimages.push({stamp,shapes});state.lastImage=stamp;}
  state.afterimages=state.afterimages.filter(sample=>stamp-sample.stamp>=0&&stamp-sample.stamp<=160).slice(-3);
  ctx.save();ctx.lineJoin='round';
  const path=points=>{ctx.beginPath();points.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();};
  const paint=(sample,alpha,blur=0)=>{
    ctx.save();ctx.globalAlpha=alpha;ctx.filter=blur?`blur(${blur}px)`:'none';
    for(const {i,normal,edge,pips} of sample){
      const ink=i===2?'255,145,123':'182,245,212';path(edge);ctx.strokeStyle=`rgba(${ink},.34)`;ctx.lineWidth=.85;ctx.stroke();
      for(const rim of pips){path(rim);ctx.strokeStyle=`rgba(${ink},.4)`;ctx.lineWidth=.65;ctx.stroke();}
    }
    ctx.restore();
  };
  paint(shapes,.35,3);
  state.afterimages.slice(0,-1).forEach((sample,index)=>paint(sample.shapes,(index+1)*.12,1.5));
  path([boxPoint(-3,-3),boxPoint(3,-3),boxPoint(3,3),boxPoint(-3,3)]);ctx.lineWidth=.65;ctx.strokeStyle='rgba(182,245,212,.16)';ctx.stroke();
  for(const {i,normal,edge,pips} of shapes){
    const shade=.58+normal[2]*.34,ink=i===2?'255,145,123':'182,245,212';
    path(edge);ctx.fillStyle=i===2?`rgba(255,145,123,${.035*shade})`:`rgba(39,137,127,${.035*shade})`;ctx.fill();
    ctx.lineWidth=.85;ctx.strokeStyle=`rgba(${ink},${.3+normal[2]*.2})`;ctx.stroke();
    ctx.lineWidth=.65;ctx.strokeStyle=`rgba(${ink},${.38+normal[2]*.18})`;ctx.fillStyle=`rgba(${ink},.035)`;
    for(const rim of pips){path(rim);ctx.fill();ctx.stroke();}
  }
  ctx.restore();
}
