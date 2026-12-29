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
