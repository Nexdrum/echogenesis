// Stage 4. A geological breach at the bottom rim, not a floor portal.
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v);},hash=n=>{const v=Math.sin(n*127.1+17.3)*43758.5453;return v-Math.floor(v);};
export const RUPTURE_SECONDS=1.65, BREACH_TRAVEL_SECONDS=2.4, ASCENT_SECONDS=4.4;
export function makeBreach(world,angle=-Math.PI/2){
 const R=world*.5,nx=Math.cos(angle),ny=Math.sin(angle),wallX=R+nx*R,wallY=R+ny*R;
 return {wallX,wallY,nx,ny,angle,width:116,x:wallX-nx*62,y:wallY-ny*62,r:80,chan:0,seed:0,labyrinthPortal:true,wallBreach:true,opened:false,age:0,eligible:false};
}
export function beginMawRupture(b,e,time){b.opened=true;b.age=0;return {x:e.x,y:e.y,r:e.r||110,born:time,age:0,duration:RUPTURE_SECONDS};}
export function ruptureShake(q){if(!q||q.age>=q.duration)return {x:0,y:0};const u=q.age/q.duration,k=13*(1-u)**2;return {x:Math.sin(q.age*79)*k,y:Math.sin(q.age*103)*k*.7};}
export function breachContact(b,p){if(!b?.opened||!b.eligible)return false;const dx=p.x-b.wallX,dy=p.y-b.wallY,along=dx*b.nx+dy*b.ny,side=-dx*b.ny+dy*b.nx;return along>-92&&along<40&&Math.abs(side)<b.width*.66;}
export function drawBreach(c,b,time,hue){
 if(!b)return;const a=b.age||0,open=b.opened?ease(a/.60):0,W=b.width;
 c.save();c.translate(b.wallX,b.wallY);c.rotate(b.angle);c.globalCompositeOperation="source-over";c.lineJoin="round";
 // The dark tunnel extends through the actual rim, with a rough stone lip.
 c.fillStyle="hsl("+hue+" 19% 8%)";c.strokeStyle="hsl("+hue+" 26% 40%)";c.lineWidth=8;
 c.beginPath();c.moveTo(-76,-W*.70);c.bezierCurveTo(-15,-W,90,-W*.87,250,-W*.55);c.lineTo(250,W*.55);c.bezierCurveTo(90,W*.87,-15,W,-76,W*.70);c.quadraticCurveTo(-100,0,-76,-W*.70);c.closePath();c.fill();c.stroke();
 const shade=c.createLinearGradient(-70,0,240,0);shade.addColorStop(0,"hsla("+hue+" 29% 29% / .62)");shade.addColorStop(.55,"hsla("+hue+" 29% 12% / .8)");shade.addColorStop(1,"#05070b");
 c.fillStyle=shade;c.beginPath();c.moveTo(-72,-W*.64);c.bezierCurveTo(15,-W*.9,115,-W*.7,245,-W*.51);c.lineTo(245,W*.51);c.bezierCurveTo(115,W*.7,15,W*.9,-72,W*.64);c.closePath();c.fill();
 for(const side of [-1,1])for(let i=0;i<7;i++){const x=-50+i*45,y=side*W*(.75-i*.034),r=15+hash(i+42)*14;c.fillStyle="hsl("+hue+" 17% "+(20+hash(i+3)*13)+"%)";c.strokeStyle="hsla("+hue+" 23% 55% / .38)";c.lineWidth=1.7;c.beginPath();for(let j=0;j<7;j++){const z=j*TAU/7,rr=r*(.76+hash(i*17+j)*.35),xx=x+Math.cos(z)*rr,yy=y+Math.sin(z)*rr;if(!j)c.moveTo(xx,yy);else c.lineTo(xx,yy);}c.closePath();c.fill();c.stroke();}
 // The original blockage breaks apart in analytic trajectories (no physics particles).
 if(!b.opened||a<1.5)for(let i=0;i<17;i++){
  const z=hash(i+81)*TAU,baseX=-15+hash(i+51)*65,baseY=(hash(i+31)-.5)*W*1.65,r=22+hash(i+73)*22,flight=b.opened?ease(a/1.5):0;
  c.save();c.translate(baseX+Math.cos(z)*flight*(100+hash(i)*150),baseY+Math.sin(z)*flight*(100+hash(i)*150));c.rotate(flight*(hash(i+8)-.5)*6);c.globalAlpha=1-flight;
  c.fillStyle="hsl("+hue+" 14% "+(23+hash(i+11)*14)+"%)";c.strokeStyle="hsl("+hue+" 19% 47%)";c.lineWidth=2.2;c.beginPath();
  for(let j=0;j<7;j++){const t=j*TAU/7,rr=r*(.75+hash(i*9+j)*.42);if(!j)c.moveTo(Math.cos(t)*rr,Math.sin(t)*rr);else c.lineTo(Math.cos(t)*rr,Math.sin(t)*rr);}c.closePath();c.fill();c.stroke();c.restore();
 }
 // On the first victory the rocks break, but the deeper passage remains
 // sealed by a second membrane until the existing eligibility requirement.
 if(b.opened&&!b.eligible){c.globalAlpha=open*.9;c.fillStyle="hsl("+hue+" 20% 14%)";c.strokeStyle="hsl("+hue+" 32% 44%)";c.lineWidth=3;c.beginPath();c.ellipse(125,0,24,W*.64,0,0,TAU);c.fill();c.stroke();for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(120,i*W*.22);c.quadraticCurveTo(143,0,120,-i*W*.22);c.stroke();}}
 if(open>.01&&b.eligible){
  for(let i=0;i<12;i++){const u=((time*.32+i/12)%1+1)%1;c.globalAlpha=open*Math.sin(Math.PI*u)*.66;c.fillStyle="hsl("+hue+" 70% 72%)";c.beginPath();c.ellipse(-65+u*280,Math.sin(i*2.4+u*2)*W*.42,2.4+u*3,1.3,0,0,TAU);c.fill();}
 }
 c.restore();
 if(b.opened&&b.eligible){c.save();c.fillStyle="hsl("+hue+" 50% 78%)";c.font="700 11px system-ui";c.textAlign="center";c.fillText("LABYRINTH",b.x-b.nx*70,b.y-b.ny*70+4);c.restore();}
}
export function drawMawRupture(c,q,time,hue){
 if(!q||q.age>=q.duration)return;const u=clamp(q.age/q.duration),r=q.r*(1+u*7);
 c.save();c.translate(q.x,q.y);c.globalCompositeOperation="lighter";
 for(let i=0;i<3;i++){const k=clamp((u-i*.09)/.91);c.globalAlpha=(1-k)**2*.75;c.strokeStyle=i===0?"#fff1dc":"hsl("+hue+" 70% 70%)";c.lineWidth=8*(1-k)+2;c.beginPath();c.arc(0,0,q.r*(1+k*7),0,TAU);c.stroke();}
 for(let i=0;i<36;i++){const a=i*2.39996,rr=r*(.35+hash(i)*.6);c.globalAlpha=(1-u)*.62;c.strokeStyle="hsl("+hue+" 45% 67%)";c.lineWidth=2+hash(i+2)*3;c.beginPath();c.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);c.lineTo(Math.cos(a)*(rr+18+hash(i)*28),Math.sin(a)*(rr+18+hash(i)*28));c.stroke();}c.restore();
}
export function drawPassage(c,w,h,q,hue){
 const u=clamp(q.age/q.duration),cover=ease((u-.12)/.24)*(1-ease((u-.66)/.34));if(cover<=0)return;
 const R=Math.hypot(w,h)*.75;
 c.save();c.globalAlpha=cover;c.globalCompositeOperation="source-over";
 const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,R);g.addColorStop(0,"#101320");g.addColorStop(.56,"hsl("+hue+" 22% 15%)");g.addColorStop(1,"hsl("+hue+" 18% 32%)");c.fillStyle=g;c.fillRect(0,0,w,h);c.translate(w/2,h/2);
 for(let i=0;i<9;i++){const z=((i/9-u*2.4)%1+1)%1,r=R*(.12+z*z);c.strokeStyle="hsla("+hue+" 24% 50% / "+(.14+.3*z)+")";c.lineWidth=4+z*18;c.beginPath();c.ellipse(0,0,r,r*.67,0,0,TAU);c.stroke();}
 for(let i=0;i<16;i++){const z=((i/16-u*3)%1+1)%1,a=i*2.4,r=R*(.15+z*z);c.fillStyle="hsla("+hue+" 67% 70% / .5)";c.beginPath();c.arc(Math.cos(a)*r,Math.sin(a)*r*.67,1+z*3,0,TAU);c.fill();}c.restore();
}

/* Architect finale: deterministic, bounded visual-only animation. */
export const ARCHITECT_FINALE_SECONDS=4.6,ARCHITECT_BURST_AT=1.30;
export function beginArchitectFinale(e,cam,p,w=800,h=600){
 const r=Math.max(1,e.r||124),body={...e,mass:Math.max(1,e.mass||450),hp:0,vx:0,vy:0,flash:0,arrival:null,special:null,aimT:0};
 const x=e.x,y=e.y,tx=x*.76+p.x*.24,ty=y*.76+p.y*.24,fit=Math.min(w/(Math.abs(x-p.x)*.76*2+r*3.6),h/(Math.abs(y-p.y)*.76*2+r*3.6));
 return {x,y,r,body,age:0,duration:ARCHITECT_FINALE_SECONDS,burst:false,from:{...cam},target:{x:tx,y:ty,zoom:Math.max(.36,Math.min(cam.zoom||1,fit))}};
}
export function architectFinaleVisual(q){
 const a=clamp(q.age,0,q.duration),charge=ease(a/ARCHITECT_BURST_AT),flight=Math.max(0,a-ARCHITECT_BURST_AT),camera=ease(a/.95),fade=ease((a-3.05)/(q.duration-3.05));
 return {charge,flight,fade,bodyAlpha:a<ARCHITECT_BURST_AT?1-charge*.26:0,bodyScale:1-.31*charge,burstGlow:a<ARCHITECT_BURST_AT?.16+.28*charge:Math.exp(-flight*2.8),camera:{x:q.from.x+(q.target.x-q.from.x)*camera,y:q.from.y+(q.target.y-q.from.y)*camera,zoom:q.from.zoom+(q.target.zoom-q.from.zoom)*camera},done:a>=q.duration};
}
export function advanceArchitectFinale(q,dt){
 q.age=Math.min(q.duration,q.age+Math.max(0,dt));const burst=!q.burst&&q.age>=ARCHITECT_BURST_AT;if(burst)q.burst=true;return {...architectFinaleVisual(q),burst};
}
export function architectFinaleShake(q){
 if(!q?.burst)return {x:0,y:0};const a=Math.max(0,q.age-ARCHITECT_BURST_AT),k=10*Math.exp(-a*5.5);
 return {x:Math.sin(a*55)*k,y:Math.sin(a*73)*k*.7};
}
export function drawArchitectFinale(c,q,hue,drawBody){
 const v=architectFinaleVisual(q),r=q.r,a=q.age,ink=(h,l,alpha)=>"hsla("+((h%360+360)%360)+" 78% "+l+"% / "+clamp(alpha)+")";
 c.save();c.translate(q.x,q.y);
 if(v.bodyAlpha>0){c.save();c.scale(v.bodyScale,v.bodyScale);drawBody(c,{...q.body,x:0,y:0,arrivalAlpha:v.bodyAlpha,flash:v.charge*.55});c.restore();}
 c.globalCompositeOperation="lighter";c.lineCap="round";c.lineJoin="round";
 const glow=(x,y,radius,h,alpha)=>{if(radius<=0||alpha<=0)return;const gr=c.createRadialGradient(x,y,0,x,y,radius);gr.addColorStop(0,ink(h,88,alpha));gr.addColorStop(.35,ink(h,66,alpha*.55));gr.addColorStop(1,ink(h,46,0));c.fillStyle=gr;c.beginPath();c.arc(x,y,radius,0,TAU);c.fill();};
 if(a<ARCHITECT_BURST_AT){
  // Three phase organs dim from outside in, feeding a growing central core.
  for(let i=0;i<3;i++){const ang=i*TAU/3+a*.7,dist=r*(.83-.65*v.charge),x=Math.cos(ang)*dist,y=Math.sin(ang)*dist,rr=r*(.20-.10*v.charge);glow(x,y,rr*2.1,hue+36*i,.30+.20*v.charge);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(-y*.32,x*.32,0,0);c.strokeStyle=ink(hue+36*i,86,.20+.48*v.charge);c.lineWidth=2.5;c.stroke();}
  glow(0,0,r*(.48+.5*v.charge),hue+24,.40+.35*v.charge);
  for(let i=0;i<24;i++){const ang=i*TAU/24+a*.32,dist=r*(.42+hash(i+11)*.8)*(1-v.charge*.8);c.beginPath();c.arc(Math.cos(ang)*dist,Math.sin(ang)*dist,1.5+hash(i+48)*2.6,0,TAU);c.fillStyle=ink(hue+i*5,88,.35+.5*v.charge);c.fill();}
 }else{
  const t=v.flight,decay=Math.exp(-t*1.6);
  glow(0,0,r*(1.6+t*2.4),hue+30,.76*Math.exp(-t*3.4));
  // A few broad translucent waves and a fixed number of tissue fragments.
  for(let i=0;i<3;i++){const age=t-i*.17;if(age<=0||age>2.2)continue;const rr=r*.45+age*(260-i*42),alpha=Math.exp(-age*2.3);c.beginPath();c.arc(0,0,rr,0,TAU);c.strokeStyle=ink(hue+22+i*45,84,alpha*.46);c.lineWidth=5+9*alpha;c.stroke();c.strokeStyle=ink(hue+35+i*45,94,alpha*.65);c.lineWidth=1.4;c.stroke();}
  for(let i=0;i<64;i++){const ang=i*TAU/64+(hash(i+82)-.5)*.22,speed=110+hash(i+44)*370,dist=r*.28+speed*(1-Math.exp(-t*1.45))/1.45+t*18,x=Math.cos(ang)*dist,y=Math.sin(ang)*dist,sz=(2+hash(i+16)*8)*Math.max(.12,Math.exp(-t*.65));
   c.save();c.translate(x,y);c.rotate(ang+t*(hash(i+7)-.5)*2);c.beginPath();c.ellipse(0,0,sz*1.8,sz*.60,0,0,TAU);c.fillStyle=ink(hue+i*9,76,Math.min(.78,decay*1.8));c.fill();c.strokeStyle=ink(hue+i*9+26,92,decay*.66);c.lineWidth=1;c.stroke();c.restore();}
 }
 c.restore();
}
export function drawArchitectFinaleFade(c,w,h,q,sx,sy,hue){
 const v=architectFinaleVisual(q);c.save();c.globalCompositeOperation="source-over";
 // Light reaches the chamber without a full-screen white flash.
 if(v.burstGlow>0.006){const rr=Math.max(w,h)*.86,g=c.createRadialGradient(sx,sy,0,sx,sy,rr);g.addColorStop(0,"hsla("+hue+" 76% 77% / "+(.23*v.burstGlow)+")");g.addColorStop(1,"transparent");c.fillStyle=g;c.fillRect(0,0,w,h);}
 if(v.fade>0){c.fillStyle="rgba(0,0,0,"+v.fade+")";c.fillRect(0,0,w,h);}
 c.restore();
}
