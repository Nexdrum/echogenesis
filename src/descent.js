// Stage 3: a physical death-site current and continuous shaft traversal.
const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
export const DESCENT_SECONDS=3.2;
export function deathWhirlpool(e,time=0){return {x:e.x,y:e.y,r:Math.max(72,Math.min(112,(e.r||60)*.9)),chan:0,seed:0,born:time,whirlpool:true};}
export function vortexGrowth(g,time){return ease((time-g.born)/.85);}
export function vortexPull(g,p,dt,time,ready){
 if(!ready)return false;
 const dx=g.x-p.x,dy=g.y-p.y,d=Math.hypot(dx,dy),r=g.r*vortexGrowth(g,time);
 if(r<g.r*.85||d>r*1.8)return false;
 if(d<=r*.70)return true;
 const strength=clamp(1-d/(r*1.8)),v=dt*(180+strength*560);
 p.vx=(p.vx||0)+dx/d*v*strength;p.vy=(p.vy||0)+dy/d*v*strength;
 return false;
}
export function pullVortexFood(g,foods,dt,time){
 const r=g.r*vortexGrowth(g,time);
 for(const f of foods||[]){const dx=g.x-f.x,dy=g.y-f.y,d=Math.hypot(dx,dy);if(d<2||d>r*2.6)continue;const v=Math.min(d*.2,dt*95*(1-d/(r*2.6)));f.x+=dx/d*v;f.y+=dy/d*v;}
}
export function newDescent(g,p,cam){return {gate:{...g},age:0,duration:DESCENT_SECONDS,fromX:p.x,fromY:p.y,fromFace:p.face||0,fromZoom:cam.zoom||1,swapped:false};}
export function descentProgress(q){return clamp(q.age/q.duration);}
export function descentVisual(q){
 const u=descentProgress(q),cover=ease((u-.12)/.23)*(1-ease((u-.66)/.34)),zoom=q.fromZoom*(1-.48*ease(u/.46))+(1.05-q.fromZoom*.52)*ease((u-.56)/.44);
 return {u,cover,zoom};
}
export function advanceDescent(q,dt){q.age=Math.min(q.duration,q.age+Math.max(0,dt));const u=descentProgress(q);return {u,swap:!q.swapped&&u>=.50,done:u>=1};}
export function drawWhirlpool(c,g,time,hue,ready,beat=0){
 const growth=vortexGrowth(g,time);if(growth<=0)return;
 const r=g.r*growth,power=ready?1:.52,a=time*1.7*(g.ascending?-1:1);
 c.save();c.translate(g.x,g.y);c.globalCompositeOperation="source-over";
 const wash=c.createRadialGradient(0,0,r*.08,0,0,r*1.85);wash.addColorStop(0,"hsla("+hue+" 45% 5% / .94)");wash.addColorStop(.30,"hsla("+hue+" 65% 13% / .8)");wash.addColorStop(.65,"hsla("+hue+" 66% 42% / .20)");wash.addColorStop(1,"transparent");
 c.fillStyle=wash;c.beginPath();c.arc(0,0,r*1.85,0,TAU);c.fill();
 c.lineCap="round";
 for(let j=0;j<6;j++){
  c.beginPath();for(let i=0;i<=36;i++){const u=i/36,rr=r*(1.48*(1-u)**1.18+.045),z=a+j*TAU/6+u*TAU*1.20,x=Math.cos(z)*rr,y=Math.sin(z)*rr;if(!i)c.moveTo(x,y);else c.lineTo(x,y);}
  c.strokeStyle="hsla("+hue+" 65% "+(49+j%3*9)+"% / "+(.20*power)+")";c.lineWidth=4+beat*2;c.stroke();c.lineWidth=1.2;c.strokeStyle="hsla("+hue+" 78% 75% / "+(.48*power)+")";c.stroke();
 }
 for(let i=0;i<24;i++){const u=((time*.36+i/24)%1+1)%1,rr=r*(1.62*(g.ascending?u:1-u)**1.3+.02),z=a+i*2.39996+u*TAU*1.4;c.globalAlpha=power*Math.sin(Math.PI*u)*.72;c.fillStyle="hsl("+hue+" 75% 76%)";c.beginPath();c.arc(Math.cos(z)*rr,Math.sin(z)*rr,1.2+1.6*(1-u),0,TAU);c.fill();}
 c.globalAlpha=power*.85;c.fillStyle="hsl("+hue+" 60% 85%)";c.textAlign="center";c.font="700 11px system-ui";c.fillText(ready?(g.resumeLabel|| (g.sanctuaryReturn?"SANCTUARY":g.ascending?"ASCEND TO SURFACE":g.tutorialCurrent?"TUTORIAL":"DESCEND")):"METAMORPHOSIS",0,r*1.64+15);c.restore();
}
// The shaft is a visible, moving environment, not a fade to black. Its
// opaque central interval conceals the one world rebuild at mid-descent.
export function drawDescentShaft(c,w,h,q,hue,time){
 const {u,cover}=descentVisual(q);if(cover<=0)return;
 const R=Math.hypot(w,h)*.72,CX=w*.5,CY=h*.5;
 c.save();c.globalAlpha=cover;c.globalCompositeOperation="source-over";
 const g=c.createRadialGradient(CX,CY,0,CX,CY,R);g.addColorStop(0,"hsl("+hue+" 53% 11%)");g.addColorStop(.40,"hsl("+hue+" 42% 19%)");g.addColorStop(.76,"hsl("+hue+" 28% 34%)");g.addColorStop(1,"hsl("+hue+" 23% 18%)");c.fillStyle=g;c.fillRect(0,0,w,h);
 c.translate(CX,CY);
 for(let i=0;i<10;i++){const z=((i/10-u*2.7*(q.travelKind==="ascent"?-1:1))%1+1)%1,r=R*(.13+.99*z*z);c.strokeStyle="hsla("+hue+" 39% 58% / "+(.12+.32*z)+")";c.lineWidth=3+z*18;c.beginPath();c.ellipse(0,0,r,r*.88,0,0,TAU);c.stroke();c.strokeStyle="hsla("+hue+" 66% 76% / .17)";c.lineWidth=1.6;c.beginPath();c.ellipse(0,0,r+7,r*.88+5,0,0,TAU);c.stroke();}
 for(let i=0;i<16;i++){const a=i*TAU/16+u*.8,co=Math.cos(a),si=Math.sin(a);c.strokeStyle="hsla("+hue+" 40% 54% / .22)";c.lineWidth=3;c.beginPath();c.moveTo(co*R*.28,si*R*.24);c.quadraticCurveTo(co*R*.68-si*30,si*R*.60+co*30,co*R*1.1,si*R);c.stroke();}
 for(let i=0;i<30;i++){const z=((i/30-u*3.8*(q.travelKind==="ascent"?-1:1))%1+1)%1,a=i*2.39996+u*3,rr=R*(.08+z*z);c.fillStyle="hsla("+hue+" 70% 75% / "+(.16+z*.26)+")";c.beginPath();c.ellipse(Math.cos(a)*rr,Math.sin(a)*rr*.88,1+z*5,1+z*2,a,0,TAU);c.fill();}
 c.restore();
}
