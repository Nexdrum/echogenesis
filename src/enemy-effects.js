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
  else if(k==="parasite"){
   c.save();c.rotate(e.face||0);
   for(let i=0;i<3;i++){const a=seed+i*2.39996,rr=r*(.28+.20*(i%2)),x=Math.cos(a)*rr,y=Math.sin(a)*rr,s=unit*(1.15+.12*Math.sin(time*3+i));
    c.globalAlpha=.22*clamp(e[t]*4);dot(x,y,s*2,true);
    c.globalAlpha=.63*clamp(e[t]*4);dot(x-s*.43,y-s*.23,s*.75);dot(x+s*.55,y+s*.32,s*.53);
    c.globalAlpha=.35*clamp(e[t]*4);dot(x-s*.43,y-s*.23,s*.29,true);
   }c.restore();
  }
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
export const PRESSURE_TANKS=Object.freeze({pressuretank:{name:"Gravemantle",hue:.46,hp:1,speed:42,bite:48,scale:7},sporebastion:{name:"Sporebastion",hue:.10,hp:.82,speed:34,bite:32,scale:5},pulsemaw:{name:"Pulsemaw",hue:.82,hp:1.15,speed:30,bite:40,scale:6},broodmass:{name:"Broodmass",hue:.32,hp:1.05,speed:38,bite:42,scale:6}});
export function canHitEnemy(e,stats){return e.mass>0&&!e.arrival&&(e.kind!=="grazer"||stats?.component?.parasite>0);}
export function pressureTankContact(e,zone,pressureDamage=0){const def=PRESSURE_TANKS[e.kind]||PRESSURE_TANKS.pressuretank;return def.bite+def.scale*zone+pressureDamage*.8;}
export function pressureTankReach(e,p){return e.r+p.r*.65+9;}
export function pressureTankHP(zone){const z=Math.max(0,Math.min(7,Math.floor(zone)||0));return [1050,1550,2300,3400,5000,7200,10000,14000][z];}
export function pressureTankLimit(zone,pressure){return 1+(zone>=4?1:0)+(pressure>=3?1:0)+(pressure>=5?1:0);}
export function advancePressureTank(e,p,dt,zone=0){
 const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1,speed=(PRESSURE_TANKS[e.kind]||PRESSURE_TANKS.pressuretank).speed+Math.min(7,Math.max(0,zone))*2;
 const a=1-Math.exp(-Math.max(0,dt)*1.7);e.vx+=(dx/d*speed-e.vx)*a;e.vy+=(dy/d*speed-e.vy)*a;
}

export function pressureTankAttack(g,e,dt){
 const kind=e.kind;if(kind!=="sporebastion"&&kind!=="pulsemaw")return;
 const p=g.player,z=g.zone,d=Math.hypot(p.x-e.x,p.y-e.y),r=e.r+p.r*.65+38,ranged=kind==="sporebastion",range=ranged?560:r,windup=ranged?.72:.65;
 e.tankCd=Math.max(0,(e.tankCd??1.8)-dt);
 if(e.tankTell>0){
  e.tankTell=Math.max(0,e.tankTell-dt);if(e.tankTell>0)return;
  if(ranged){
   for(let j=-1;j<=1;j++){if(g.enemyShots.length>=160)break;const a=e.tankAngle+j*.19;g.enemyShots.push({x:e.x+Math.cos(a)*e.r*.8,y:e.y+Math.sin(a)*e.r*.8,vx:Math.cos(a)*220,vy:Math.sin(a)*220,r:8,life:3.4,dmg:19+z*3,color:"#ffc48c"});}
   e.tankCd=3.4;
  }else{
   if(g.rings.length<100)g.rings.push({x:e.x,y:e.y,r:r*.5,grow:r*2,life:.35,max:.35,color:"#ed9aff"});
   if(d<=range&&g._lineClear(e.x,e.y,p.x,p.y))g._damagePlayer(55+z*7,e.x,e.y);
   e.tankCd=2.6;
  }
 }else if(e.tankCd<=0&&d<=range&&g._lineClear(e.x,e.y,p.x,p.y)){e.tankTell=windup;e.tankAngle=Math.atan2(p.y-e.y,p.x-e.x);}
}
export function drawPressureTankTell(c,e,p){
 if(!(e.tankTell>0)||!e.tank)return;
 const ranged=e.kind==="sporebastion";if(!ranged&&e.kind!=="pulsemaw")return;
 const u=1-clamp(e.tankTell/(ranged?.72:.65));
 c.save();c.translate(e.x,e.y);c.strokeStyle=ranged?"#ffc48c":"#ed9aff";c.lineWidth=1.8+u*1.7;c.globalAlpha=.35+u*.5;c.beginPath();
 if(ranged){const a=e.tankAngle||0;for(const j of [-1,1]){const x=a+j*.23;c.moveTo(Math.cos(x)*e.r,Math.sin(x)*e.r);c.lineTo(Math.cos(x)*240,Math.sin(x)*240);}c.stroke();c.beginPath();c.arc(0,0,e.r+5,a-.36,a+.36);c.stroke();}
 else{const r=e.r+(p?.r||0)*.65+38;c.arc(0,0,r,0,TAU);c.stroke();c.beginPath();c.arc(0,0,e.r+(r-e.r)*u,0,TAU);c.stroke();}
 c.restore();
}
export function splitBroodmass(g,e){
 if(e.kind!=="broodmass"||e.broodSplit)return 0;e.broodSplit=true;
 const living=g.critters.filter(c=>c.mass>0&&c!==e),count=Math.min(6,Math.max(0,12-living.filter(c=>c.broodOffspring).length),Math.max(0,150-living.length));
 for(let i=0;i<count;i++){
  const a=i*TAU/count+(e.seed||0),child=g._mkCritter("skitter"),q=g._point(e.x+Math.cos(a)*(e.r+20),e.y+Math.sin(a)*(e.r+20),Math.max(40,child.r+8));
  Object.assign(child,q,{broodOffspring:true,aggressive:true,vx:Math.cos(a)*145,vy:Math.sin(a)*145,biteCd:.8});g._beginEnemyArrival?.(child,"brood",e);g.critters.push(child);
 }
 return count;
}
