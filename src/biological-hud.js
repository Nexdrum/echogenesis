// Biological information is drawn in body-local coordinates, never a screen bar.
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),num=(v,d=0)=>Number.isFinite(v)?v:d;
export function vitality(e){return clamp(num(e?.hp)/Math.max(1,num(e?.maxHp,1)));}
export function biologicalState(p,{cost=1,nodes=0,stages=4,pressure=0,maxPressure=6,banked=0,gate=false,labyrinth=null}={}){
 return {health:vitality(p),dna:clamp(num(p?.dnaXP)/Math.max(1,num(cost,1))),growth:Math.max(0,Math.floor(num(labyrinth?.cleared,nodes))),stages:Math.max(1,Math.min(8,Math.floor(num(labyrinth?.total,stages)))),pressure:clamp(num(pressure)/Math.max(1,num(maxPressure,6))),banked:Math.max(0,Math.floor(num(banked))),ready:!!gate,labyrinth:!!labyrinth};
}
export function phaseVitality(e){if(!e?.architect)return [vitality(e)];const phase=clamp(Math.floor(num(e.labPhase)),0,2);return Array.from({length:3},(_,i)=>i<phase?0:i===phase?vitality(e):1);}
const ellipse=(c,x,y,rx,ry,a=0)=>{c.beginPath();c.ellipse(x,y,rx,ry,a,0,TAU);};
// In body-local coordinates, Cornu/Vox face +X, Arco faces along Y; Pulsus has no forward axis.
export function vitalFillAxis(id){return id==="cornu"||id==="vox"?Math.PI/2:0;}
function sac(c,x,y,rx,ry,f,hue,time,a=0,critical=false,fillAxis=a){
 f=clamp(f);c.save();c.translate(x,y);c.rotate(a);
 ellipse(c,0,0,rx,ry);c.fillStyle="rgba(10,22,28,.30)";c.fill();c.strokeStyle="hsla("+hue+" 48% 76% / .36)";c.lineWidth=.018;c.stroke();
 if(f>0){
  c.save();ellipse(c,0,0,rx*.87,ry*.87);c.clip();
  const fluid=c.createRadialGradient(0,0,0,0,0,Math.max(rx,ry));fluid.addColorStop(0,"hsla("+hue+" 74% 76% / "+(critical?.50+.15*Math.sin(time*8):.61)+")");fluid.addColorStop(1,"hsla("+hue+" 65% 42% / .34)");c.fillStyle=fluid;
  const delta=fillAxis-a,extent=.87*Math.hypot(rx*Math.sin(delta),ry*Math.cos(delta)),span=.87*Math.hypot(rx*Math.cos(delta),ry*Math.sin(delta)),height=extent*2*f;c.rotate(delta);c.fillRect(-span,extent-height,span*2,height);
  // A bright fluid meniscus gives continuous feedback even in a partially filled organ.
  c.strokeStyle="hsla("+hue+" 80% 87% / .56)";c.lineWidth=.014;c.beginPath();c.moveTo(-span,extent-height);c.quadraticCurveTo(0,extent-height+.035*Math.sin(time*3),span,extent-height);c.stroke();c.restore();
 }
 c.restore();
}
function vessel(c,x,y,xx,yy,hue,a=.35){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+xx)*.43,(y+yy)*.43,xx,yy);c.strokeStyle="hsla("+hue+" 64% 65% / "+a+")";c.lineWidth=.033;c.stroke();}
export function playerVitalGeometry(id,stages=8){
 if(id==="polyrhythm")return {health:Array.from({length:4},(_,i)=>{const a=i*TAU/4+Math.PI/4;return [Math.cos(a)*.35,Math.sin(a)*.35,.13,.19,a+Math.PI/2];}),dna:[0,0,.145,.145,0],buds:Array.from({length:stages},(_,i)=>{const a=-Math.PI/2+i*TAU/stages;return [Math.cos(a)*.69,Math.sin(a)*.69];}),gills:Array.from({length:6},(_,i)=>{const a=(i+.5)*TAU/6;return [Math.cos(a)*.89,Math.sin(a)*.89];})};
 if(id==="arco")return {health:[[-.31,-.19,.13,.32,-.19],[.31,-.19,.13,.32,.19]],dna:[0,.39,.105,.22,0],buds:Array.from({length:8},(_,i)=>[(i%2?1:-1)*(.26+Math.floor(i/2)*.15),.68-Math.floor(i/2)*.15]),gills:Array.from({length:6},(_,i)=>[(i%2?1:-1)*(.75+Math.floor(i/2)*.1),-.45+Math.floor(i/2)*.4])};
 if(id==="vox")return {health:[[-.57,-.18,.23,.10,-.12],[-.57,.18,.23,.10,.12]],dna:[-.80,0,.17,.085,0],buds:Array.from({length:8},(_,i)=>[-.32-Math.floor(i/2)*.20,(i%2?1:-1)*.39]),gills:Array.from({length:6},(_,i)=>[-.31-Math.floor(i/2)*.26,(i%2?1:-1)*.53])};
 return {health:[[-.16,-.19,.31,.105,-.08],[-.16,.19,.31,.105,.08]],dna:[-.52,0,.18,.085,0],buds:Array.from({length:8},(_,i)=>[-.56+Math.floor(i/2)*.24,(i%2?1:-1)*.43]),gills:Array.from({length:6},(_,i)=>[-.48+Math.floor(i/2)*.30,(i%2?1:-1)*.60])};
}
export function drawPlayerVitalOrgans(c,p,state,time=0,axis=0,beat=0){
 if(!p||!state||![p.x,p.y,p.r].every(Number.isFinite)||p.r<=0)return;
 const g=playerVitalGeometry(p.weaponId,state.stages),health=state.health,hue=health>.5?48+104*(health-.5)*2:5+43*health*2,critical=health<.25,poly=p.weaponId==="polyrhythm",arco=p.weaponId==="arco";
 const a=poly?0:arco?num(axis)+Math.PI/2:p.weaponId==="vox"?num(p.face):num(p.bodyRig?.angle,num(p.face));
 c.save();c.globalCompositeOperation="source-over";c.translate(p.x,p.y);c.rotate(a);const stretch=num(p.bodyRig?.stretch),breath=.025*Math.sin(time*3+num(p.wob)),recoil=Math.max(0,1-num(p.visual?.age,1)/Math.max(.06,num(p.visual?.duration,.24)));const cornu=!poly&&!arco&&p.weaponId!=="vox";c.scale(p.r*(cornu?(1+stretch+.04*beat+breath)*(1-.045*recoil):1),p.r*(cornu?(1-stretch*.46+.065*beat-breath)*(1+.035*recoil):1));c.lineCap="round";
 // Paired or radial vessels connect the vital tissue to the metabolism.
 for(let i=0;i<g.health.length;i++){const [x,y,rx,ry,rot]=g.health[i];vessel(c,g.dna[0],g.dna[1],x,y,hue,.29+health*.2);sac(c,x,y,rx,ry,health,hue,time,rot,critical,vitalFillAxis(p.weaponId));}
 sac(c,...g.dna.slice(0,4),state.dna,49,time,g.dna[4],false,vitalFillAxis(p.weaponId));
 for(let i=0;i<state.stages;i++){
  const [x,y]=g.buds[i],on=state.labyrinth?i>=state.growth:i<state.growth,hh=state.labyrinth?282:184,rr=.065;
  ellipse(c,x,y,rr,poly?rr:rr*.83);c.fillStyle=on?"hsla("+hh+" 83% 74% / "+(state.ready?.8+.17*beat:.91)+")":"rgba(14,33,40,.64)";c.fill();c.strokeStyle="hsla("+hh+" 65% 79% / .43)";c.lineWidth=.016;c.stroke();
 }
 // Pressure is reflected by progressively illuminated red-orange stress gills.
 for(let i=0;i<g.gills.length;i++){const [x,y]=g.gills[i],f=clamp(state.pressure*6-i);if(f<=0)continue;ellipse(c,x,y,.045,.095,Math.atan2(y,x)+Math.PI/2);c.fillStyle="hsla(17 90% 65% / "+f*(.55+.32*beat)+")";c.fill();}
 if(state.banked>0){const [x,y]=g.dna;ellipse(c,x,y,.065,.065);c.fillStyle="rgba(255,241,170,.70)";c.fill();}
 c.restore();
}
export function drawGuardianVitalOrgans(c,e,time=0){
 if(!e||e.mass<=0||e.arrival||![e.x,e.y,e.r].every(Number.isFinite)||e.r<=0)return;
 const phases=phaseVitality(e),health=vitality(e),h=e.architect?282:health>.35?345:16;
 c.save();c.globalCompositeOperation="source-over";c.translate(e.x,e.y);c.rotate(num(e.face));c.scale(e.r,e.r);
 if(e.architect){
  for(let i=0;i<3;i++){const a=i*TAU/3-Math.PI/2,x=Math.cos(a)*.42,y=Math.sin(a)*.42;vessel(c,0,0,x,y,h,.45);sac(c,x,y,.19,.27,phases[i],h,time,a+Math.PI/2,i===e.labPhase&&phases[i]<.25);}
 }else{
  for(let i=0;i<4;i++){const a=i*TAU/4;vessel(c,0,0,Math.cos(a)*.60,Math.sin(a)*.60,h,.30+health*.22);}
  sac(c,0,0,.39,.46,health,h,time,0,health<.25,Math.PI/2);
 }
 c.restore();
}
