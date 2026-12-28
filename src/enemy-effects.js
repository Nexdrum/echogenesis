// Enemy-local impact marks: bounded by the 17 known traits, no particle
// allocation, gradients, shadow blur, or timers per strike.
const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const ENEMY_HIT_TRAITS={
 rupture:["#ffbd80",.28],pierce:["#ffebad",.23],chain:["#f6e66e",.30],venom:["#99ed63",.32],force:["#ffd081",.25],focus:["#fff3bf",.28],pull:["#e99ccc",.40],parasite:["#d4a3f2",.32],resonance:["#e3afff",.40],inferno:["#ff8036",.32],refraction:["#9cecff",.32],vortex:["#a98eff",.42],fission:["#adf3d6",.30],frost:["#a8edff",.32],echo:["#d3a2ff",.40],harmonic:["#fff0a4",.36],drain:["#ff83a8",.38]
};
const KEYS=Object.keys(ENEMY_HIT_TRAITS),STATUS=[["venom","poisonT"],["inferno","burnT"],["parasite","parasiteT"],["frost","frostT"]];
export function markEnemyHit(e,component,time=0,angle=0){
 if(!e||!component||!Number.isFinite(time))return;
 for(const k of KEYS){if(!(component[k]>0))continue;const mark=(e.hitMarks??={})[k];if(mark){mark.at=time;mark.angle=Number.isFinite(angle)?angle:0;}else e.hitMarks[k]={at:time,angle:Number.isFinite(angle)?angle:0};}
}
export function activeEnemyHits(e,time){
 const active=[];if(!e.hitMarks)return active;
 for(const k of KEYS){const m=e.hitMarks[k];if(!m)continue;const age=time-m.at;if(age<0||age>=ENEMY_HIT_TRAITS[k][1])continue;active.push({key:k,age,progress:age/ENEMY_HIT_TRAITS[k][1],angle:m.angle});}
 return active;
}
export function drawEnemyHitEffects(c,e,time){
 if(!e||e.mass<=0||![e.x,e.y,e.r,time].every(Number.isFinite)||e.r<=0)return;
 const active=activeEnemyHits(e,time),statuses=STATUS.filter(([k,t])=>e[t]>0);if(!active.length&&!statuses.length)return;
 const r=e.r,seed=(e.seed||0)*.13,unit=Math.max(1.5,Math.min(5,r*.08));
 c.save();c.translate(e.x,e.y);c.lineCap="round";c.lineJoin="round";c.lineWidth=Math.max(.9,Math.min(2.5,r*.055));
 const arc=(rr,a=0,b=TAU)=>{c.beginPath();c.arc(0,0,rr,a,b);c.stroke();};
 const line=(x,y,xx,yy)=>{c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();};
 const dot=(x,y,s,fill=false)=>{c.beginPath();c.arc(x,y,s,0,TAU);if(fill)c.fill();else c.stroke();};
 const points=(n,fn)=>{for(let i=0;i<n;i++){const a=seed+i*TAU/n;fn(Math.cos(a),Math.sin(a),a,i);}};
 // Status overlays are tied to the real combat timers, not independent
 // visual timers. Their distinct interior/perimeter locations layer cleanly.
 for(const [k,t] of statuses){
  const color=ENEMY_HIT_TRAITS[k][0];c.strokeStyle=color;c.fillStyle=color;c.globalAlpha=.60*clamp(e[t]*4);
  if(k==="venom"){points(5,(x,y,a,i)=>dot(x*r*.73,y*r*.73,unit*(.65+.28*Math.sin(time*6+i)),false));}
  else if(k==="inferno"){points(5,(x,y,a,i)=>{const f=.80+.2*Math.sin(time*12+i);c.beginPath();c.moveTo(x*r*.91-y*unit,y*r*.91+x*unit);c.quadraticCurveTo(x*r*1.08-y*unit,y*r*1.08+x*unit,x*r*(1.12+.16*f),y*r*(1.12+.16*f));c.quadraticCurveTo(x*r*1.04+y*unit,y*r*1.04-x*unit,x*r*.91+y*unit,y*r*.91-x*unit);c.closePath();c.fill();});}
  else if(k==="parasite"){points(4,(x,y,a,i)=>{const rr=r*.48;dot(x*rr,y*rr,unit*.90,true);c.beginPath();c.moveTo(x*rr,y*rr);c.quadraticCurveTo(x*r*.74-y*unit,y*r*.74+x*unit,x*r*.85,y*r*.85);c.stroke();});}
  else{points(6,(x,y,a)=>{c.beginPath();c.moveTo(x*r*.84-y*unit,y*r*.84+x*unit);c.lineTo(x*r*1.09,y*r*1.09);c.lineTo(x*r*.84+y*unit,y*r*.84-x*unit);c.lineTo(x*r*.76,y*r*.76);c.closePath();c.stroke();});}
 }
 // At most six simultaneous transient glyphs; large fusions cycle their
 // active traits across frames instead of drawing seventeen overlapping halos.
 const start=active.length>6?Math.floor(time*20)%active.length:0;
 for(let i=0;i<Math.min(6,active.length);i++){
  const {key:k,progress:u,angle}=active[(start+i)%active.length],rr=r*(.83+.28*u),a=angle+Math.PI,spread=unit*(1+u);
  c.strokeStyle=ENEMY_HIT_TRAITS[k][0];c.fillStyle=c.strokeStyle;c.globalAlpha=.8*(1-u);c.save();c.rotate(a);
  if(k==="rupture"){for(let j=-1;j<=1;j++){const z=j*.55;c.beginPath();c.moveTo(Math.cos(z)*r*.60,Math.sin(z)*r*.60);c.lineTo(Math.cos(z)*rr,Math.sin(z)*rr);c.lineTo(Math.cos(z+.17)*(rr+spread),Math.sin(z+.17)*(rr+spread));c.stroke();}}
  else if(k==="pierce")line(-r*1.15,0,r*1.15,0);
  else if(k==="focus"){line(r*.57,-spread,r*.98,0);line(r*.57,spread,r*.98,0);}
  else if(k==="force"){arc(rr,-.8,.8);arc(rr+spread,-.48,.48);}
  else if(k==="chain"){c.beginPath();c.moveTo(r*.50,-spread*2);c.lineTo(r*.93,-spread);c.lineTo(r*.65,0);c.lineTo(r*1.10,spread*2);c.stroke();}
  else if(k==="pull"){for(const side of [-1,1]){c.beginPath();c.moveTo(r*.55,side*spread);c.quadraticCurveTo(rr+spread,side*spread*2,r*1.4,0);c.stroke();}}
  else if(k==="vortex"){for(let j=0;j<3;j++)arc(rr+spread*.7,j*TAU/3+u*3,j*TAU/3+u*3+.80);}
  else if(k==="refraction"){for(let j=-1;j<=1;j++)line(r*.58,0,rr+spread,j*spread*2);}
  else if(k==="fission"){arc(rr,-.8,-.15);arc(rr,.15,.8);}
  else if(k==="resonance"){arc(rr);arc(rr+spread);}
  else if(k==="echo"){arc(rr+spread*2,-1.0,1.0);arc(rr,-.65,.65);}
  else if(k==="harmonic"){arc(rr,-1.15,1.15);arc(rr+spread,-.85,.85);arc(rr+spread*2,-.55,.55);}
  else if(k==="drain"){for(const side of [-1,1]){dot(rr,side*spread,unit*.7,true);line(rr,side*spread,rr+spread*2,side*spread*.4);}}
  else if(k==="venom"||k==="parasite"){dot(rr,0,unit*(1+u));dot(rr*.8,spread*1.5,unit*.55);}
  else if(k==="inferno"){line(r*.75,-spread,rr+spread,0);line(rr+spread,0,r*.75,spread);}
  else if(k==="frost"){line(r*.75,0,rr+spread,0);line(rr,-spread,rr,spread);}
  c.restore();
 }
 c.restore();
}
export function pressureTankHP(zone){const z=Math.max(0,Math.min(7,Math.floor(zone)||0));return [1050,1550,2300,3400,5000,7200,10000,14000][z];}
export function pressureTankLimit(zone,pressure){return 1+(zone>=4?1:0)+(pressure>=3?1:0)+(pressure>=5?1:0);}
export function advancePressureTank(e,p,dt,zone=0){
 const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1,speed=42+Math.min(7,Math.max(0,zone))*2;
 const a=1-Math.exp(-Math.max(0,dt)*1.7);e.vx+=(dx/d*speed-e.vx)*a;e.vy+=(dy/d*speed-e.vy)*a;
}
