// Cached aquatic silhouettes and organic arrival transitions.
import {drawEnemyOrganism} from "./biology.js";
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v);},mod=(v,n)=>((v%n)+n)%n;
const types=["grazer","hunter","lancer","urchin","mite","leviathan"];
export function createAmbientSwimmers(seed=1,count=48){
 let n=seed>>>0;const rand=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
 return Array.from({length:count},(_,i)=>({u:rand(),v:rand(),angle:rand()*TAU,phase:rand()*TAU,depth:i%3===0?.55:.24+rand()*.18,kind:types[i%6],hue:(i%6)/6,speed:7+rand()*13,size:8+rand()*22}));
}
const sprites=new Map();
function canvasOf(n){try{if(typeof OffscreenCanvas!=="undefined")return new OffscreenCanvas(n,n);if(typeof document!=="undefined"){const c=document.createElement("canvas");c.width=c.height=n;return c;}}catch{}return null;}
function sprite(e,theme){
 const hue=Math.round((e.hue||0)*12)/12,key=[e.boss?e.depthIndex??"boss":e.kind,e.labKind,e.ancient?e.weaponId:"",e.architect?"architect":"",hue,theme].join(":");
 if(sprites.has(key))return sprites.get(key);
 const c=canvasOf(96),out=canvasOf(96);if(!c||!out)return null;const x=c.getContext("2d"),y=out.getContext("2d");if(!x||!y)return null;
 try{drawEnemyOrganism(x,{...e,x:48,y:48,r:20,face:0,wob:.4,flash:0,vx:40,vy:0,arrival:null,arrivalAlpha:1},0,0,theme);y.filter="blur(2.5px)";y.drawImage(c,0,0);y.filter="none";}catch{return null;}
 if(sprites.size>=72)sprites.delete(sprites.keys().next().value);sprites.set(key,out);return out;
}
function silhouette(c,e,x,y,r,a,alpha,theme){
 c.save();c.translate(x,y);c.rotate(a);c.globalAlpha=alpha;c.globalCompositeOperation="source-over";
 const img=sprite(e,theme);if(img)c.drawImage(img,-r*2.4,-r*2.4,r*4.8,r*4.8);
 else{c.fillStyle="hsla("+Math.round((e.hue||.5)*360)+" 40% 62% / .5)";c.beginPath();c.ellipse(0,0,r,r*.65,0,0,TAU);c.fill();}c.restore();
}
export function drawAmbientSwimmers(c,list,cam,w,h,time,pressure,theme,lab=false){
 if(!list?.length||!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return;
 const count=Math.min(list.length,(lab?18:28)+Math.max(0,Math.floor(pressure||0))*3),W=w+160,H=h+160;
 for(let i=0;i<count;i++){
  const q=list[i],d=q.depth,a=q.angle+.23*Math.sin(time*.12+q.phase),x=mod(q.u*W+Math.cos(q.angle)*time*q.speed-cam.x*d,W)-80,y=mod(q.v*H+Math.sin(q.angle)*time*q.speed-cam.y*d,H)-80;
  const fade=clamp(Math.min(x+60,W-100-x,y+60,H-100-y)/60),alpha=(.16+d*.34)*fade*(.88+.12*Math.sin(time*.7+q.phase));
  if(alpha>.005)silhouette(c,q,cam.x+x-w/2,cam.y+y-h/2,q.size*(.55+d*.65),a,alpha,theme);
 }
}
// Resident creatures have no arrival animation. Offspring and guardians
// have their own origin, independent of the surrounding environment.
export function enemyArrivalMode(e,environment,requested=null){
 if(e.ancient||e.architect||e.labResident)return null;
 if(requested==="brood"||requested==="sac")return requested;
 if(e.boss)return "sac";
 const floor=environment==="seabed"||environment==="labyrinth";
 if(e.kind==="broodmass")return "wall-brood";
 if(e.tank||requested==="wall"||requested==="wall-brood")return "wall";
 if(floor)return "ground";
 return "depth";
}
export function arrivalFallback(mode,environment){
 const floor=environment==="seabed"||environment==="labyrinth";
 return floor?"ground":mode==="wall-brood"?"sac":"depth";
}
export function arrivalProgress(e){return e.arrival?clamp((e.arrival.age-e.arrival.delay)/e.arrival.duration):1;}
export function beginArrival(e,{mode="depth",x=e.x,y=e.y,fromX=x,fromY=y,wallX=fromX,wallY=fromY,angle=e.face||0,delay=0,duration=1.65}={}){
 if(e.arrival)return false;
 e.arrival={mode,x,y,fromX,fromY,wallX,wallY,angle,age:0,delay:Math.max(0,delay),duration:Math.max(.25,duration),vx:e.vx||0,vy:e.vy||0};
 e.x=fromX;e.y=fromY;e.vx=e.vy=0;e.face=angle;return true;
}
export function advanceArrival(e,dt){
 const q=e.arrival;if(!q)return false;q.age+=Math.max(0,dt);
 const p=arrivalProgress(e),u=ease(p);e.x=q.fromX+(q.x-q.fromX)*u;e.y=q.fromY+(q.y-q.fromY)*u;
 if(p>=1){e.x=q.x;e.y=q.y;e.vx=q.vx;e.vy=q.vy;e.biteCd=Math.max(e.biteCd||0,.45);e.arrival=null;return false;}return true;
}
export function arenaWallSite(world,p,r,angleOffset=0){
 const c=world*.5,a=Math.atan2(p.y-c,p.x-c)+angleOffset,nx=-Math.cos(a),ny=-Math.sin(a),R=c;
 const wallX=c-nx*R,wallY=c-ny*R,margin=Math.max(40,r+10);
 return {wallX,wallY,fromX:wallX+nx*10,fromY:wallY+ny*10,x:wallX+nx*(margin+28),y:wallY+ny*(margin+28),angle:Math.atan2(ny,nx)};
}
export function roomWallSite(edges,target,r,inside,point){
 if(!edges?.length)return null;let best=null,dist=Infinity;
 for(const q of edges){
  const dx=q.x2-q.x1,dy=q.y2-q.y1,d=Math.hypot(dx,dy);if(!(d>r*1.5))continue;
  const u=clamp(((target.x-q.x1)*dx+(target.y-q.y1)*dy)/(d*d),.15,.85),x=q.x1+dx*u,y=q.y1+dy*u;
  for(const sign of [-1,1]){const nx=-dy/d*sign,ny=dx/d*sign,margin=Math.max(40,r+10),tx=x+nx*(margin+28),ty=y+ny*(margin+28);
   if(!inside(tx,ty,margin))continue;const d2=(tx-target.x)**2+(ty-target.y)**2;if(d2>=dist)continue;
   const safe=point(tx,ty,margin);dist=d2;best={wallX:x,wallY:y,fromX:x+nx*10,fromY:y+ny*10,x:safe.x,y:safe.y,angle:Math.atan2(ny,nx)};
  }
 }return best;
}
export function drawArrival(c,e,time,beat,theme,background=false){
 const q=e.arrival;if(!q||q.age<q.delay)return;const p=arrivalProgress(e),depth=q.mode==="depth",u=ease(p),r=e.r;
 if(depth&&background){if(p<.76)silhouette(c,e,e.x,e.y,r*(.24+.64*u),q.angle,(.18+.66*u)*(1-ease((p-.43)/.33)),theme);return;}
 if(background||depth&&p<.43)return;
 if(q.mode==="ground"){drawGroundEmergence(c,e,time,beat,theme,p);return;}
 const wall=q.mode==="wall"||q.mode==="wall-brood",sac=q.mode==="sac"||q.mode==="wall-brood",h=Math.round((e.hue||.5)*360);
 if(wall||sac){
  const x=wall?q.wallX+Math.cos(q.angle)*15:q.x,y=wall?q.wallY+Math.sin(q.angle)*15:q.y,open=Math.sin(Math.PI*p),rr=r*(.42+.75*open);
  c.save();c.translate(x,y);c.rotate(wall?q.angle:0);c.globalCompositeOperation="source-over";c.globalAlpha=.72*Math.min(1,p*9)*(1-ease((p-.78)/.22));c.strokeStyle="hsla("+h+" 42% 70% / .64)";c.fillStyle="hsla("+h+" 39% 12% / .78)";c.lineWidth=Math.max(1.4,r*.045);
  c.beginPath();c.ellipse(0,0,wall?rr*.38:rr,rr,0,0,TAU);c.fill();c.stroke();
  for(let i=0;i<6;i++){const a=i*TAU/6+time*.12;c.beginPath();c.ellipse(Math.cos(a)*rr*(wall?.28:.76),Math.sin(a)*rr*.83,rr*.16,rr*.25,a,0,TAU);c.stroke();}c.restore();
 }
 const growth=depth?.46+.54*u:wall?.55+.45*u:sac?.25+.75*u:.45+.55*u,opacity=depth?ease((p-.43)/.43):ease(p*1.6);
 if(opacity<=.005)return;
 c.save();c.translate(e.x,e.y);c.scale(growth,growth);c.translate(-e.x,-e.y);drawEnemyOrganism(c,{...e,arrivalAlpha:opacity},time,beat,theme);c.restore();
}

// Sediment disturbance -> splitting substrate -> organism squirming free.
// All fragments are analytic, enemy-local geometry, not simulation objects.
export function drawGroundEmergence(c,e,time,beat,theme,p){
 const q=e.arrival,r=e.r,u=ease(p),opening=ease(p/.32)*(1-ease((p-.68)/.32)),rise=ease((p-.24)/.70),a=q.angle||0,h=Math.round((e.hue||.5)*360);
 c.save();c.translate(q.x,q.y);c.rotate(a);c.globalCompositeOperation="source-over";
 if(opening>.001){
  const rr=r*(.60+.65*ease(p/.65));
  c.globalAlpha=.68*opening;c.fillStyle="hsla("+h+" 18% 6% / .92)";c.strokeStyle="hsla("+h+" 27% 42% / .64)";c.lineWidth=Math.max(1,r*.045);
  c.beginPath();c.ellipse(0,0,rr,rr*.65,0,0,TAU);c.fill();c.stroke();
  for(let i=0;i<7;i++){const z=i*TAU/7+(e.seed||0)*.3,co=Math.cos(z),si=Math.sin(z),d=rr*(.82+.18*Math.sin(i*2.3));c.beginPath();c.moveTo(co*d,si*d*.65);c.lineTo(co*d*1.18-si*r*.12,si*d*.84+co*r*.08);c.lineTo(co*d*1.48,si*d*1.04);c.stroke();}
  for(let i=0;i<8;i++){const z=i*TAU/8+(e.seed||0),d=r*(.58+u*.96),s=r*(.035+.035*(i%3));c.globalAlpha=.46*opening;c.fillStyle="hsla("+h+" 24% 46% / .8)";c.beginPath();c.ellipse(Math.cos(z)*d,Math.sin(z)*d*.72,s*1.9,s,z+p,0,TAU);c.fill();}
 }
 c.restore();
 if(rise<=.001)return;
 // A compressed, wriggling silhouette expands continuously to full size.
 const flex=Math.sin(p*TAU*2)*(1-rise),sx=.42+.58*rise,sy=.22+.78*rise;
 c.save();c.translate(e.x,e.y);c.rotate(a+flex*.22);c.scale(sx,sy);c.rotate(-a);c.translate(-e.x,-e.y);
 drawEnemyOrganism(c,{...e,arrivalAlpha:rise},time,beat,theme);c.restore();
}
