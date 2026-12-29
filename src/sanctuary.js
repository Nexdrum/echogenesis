// Sanctuary geometry is shared by rendering, collision, touch and camera.
export const SURFACE_WORLD=2600;
const TAU=Math.PI*2,C=SURFACE_WORLD/2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const make=(id,name,x,y,rx,ry,hue,entry,plateY=0)=>({id,name,x,y,rx,ry,w:rx*2,h:ry*2,hue,entry,plate:{x,y:y+plateY,r:34}});
export const SANCTUARY_ROOMS=[
 make("music","MUSICAL SANCTUARY",1300,530,300,275,172,Math.PI/2,207),
 make("evolution","EVOLUTION",550,1020,280,260,105,0,198),
 make("archive","ARCHIVE",2050,1020,265,255,270,Math.PI,193),
 make("options","NEURAL OPTIONS",650,1710,250,235,192,-.65,174),
 make("organisms","ORGANISMS",1950,1710,250,220,320,-2.5,0),
 make("hatchery","HATCHERY",1300,1280,235,200,302,Math.PI/2,0)
];
export const MUSIC_ROOM=SANCTUARY_ROOMS[0],ORGANISM_ROOM=SANCTUARY_ROOMS[4];
export const SANCTUARY_START={x:C,y:1540};
const outline=(r,a)=>{const k=1+.026*Math.sin(a*5+r.hue)+.018*Math.cos(a*9-r.hue);return {x:r.x+Math.cos(a)*r.rx*k,y:r.y+Math.sin(a)*r.ry*k};};
const edges=new Map(SANCTUARY_ROOMS.map(r=>[r.id,Array.from({length:96},(_,i)=>{const a=r.entry+.32+(TAU-.64)*i/96,b=r.entry+.32+(TAU-.64)*(i+1)/96;return [outline(r,a),outline(r,b)];})]));
export function activeSanctuaryRoom(p,previous=null){
 if(!p)return null;
 return SANCTUARY_ROOMS.find(r=>Math.hypot(p.x-r.plate.x,p.y-r.plate.y)<=r.plate.r+(previous===r.id?10:0))||null;
}
export function sanctuaryCamera(room,w,h){
 const pad=60,zoom=Math.min(1.22,w/(room.w+pad*2),h/(room.h+pad*2));
 return {x:room.x,y:room.y,zoom:Math.max(.05,zoom)};
}
// Conservative interior of the irregular membrane, including wall clearance.
export function chamberSafeHalfWidth(r,y,halfHeight=0){
 const rx=r.rx*.956-15,ry=r.ry*.956-15,dy=Math.abs(y-r.y)+halfHeight;
 return rx*Math.sqrt(Math.max(0,1-(dy/ry)**2));
}
export function chamberSafeContains(r,x,y,w=0,h=0){
 return Math.abs(x-r.x)+w/2<=chamberSafeHalfWidth(r,y,h/2)+1e-6;
}
export function sanctuaryRoomContains(r,x,y,extra=0){return ((x-r.x)/(r.rx+extra))**2+((y-r.y)/(r.ry+extra))**2<=1;}
export function constrainChamberWalls(p,prevX,prevY){
 const m=Math.min(36,(p.r||18)+9);
 for(const r of SANCTUARY_ROOMS){
  if(Math.abs(p.x-r.x)>r.rx+m+25||Math.abs(p.y-r.y)>r.ry+m+25)continue;
  for(let pass=0;pass<2;pass++)for(const [a,b] of edges.get(r.id)){
   const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy,u=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/l,0,1),x=a.x+dx*u,y=a.y+dy*u;
   const ox=p.x-x,oy=p.y-y,d=Math.hypot(ox,oy);if(d>=m)continue;
   // Preserve the side of the wall occupied before this movement step.
   const old=(prevX-x)*(-dy)+(prevY-y)*dx,side=old>=0?1:-1,n=Math.sqrt(l),nx=-dy/n*side,ny=dx/n*side;
   p.x=x+nx*(m+.15);p.y=y+ny*(m+.15);
   const vn=(p.vx||0)*nx+(p.vy||0)*ny;if(vn<0){p.vx-=vn*nx;p.vy-=vn*ny;}
  }
 }
}
export function chamberControls(room){
 if(!room)return [];
 const names=room.id==="options"?[["options","Settings"],["debug","Debug arena"]]:room.id==="archive"?[["archive","Permanent evolution"]]:[];
 return names.map(([id,name],i)=>({id,name,x:room.x+(i-(names.length-1)/2)*150,y:room.y-28,w:142,h:52}));
}
export function chamberControlAt(room,x,y){return chamberControls(room).find(q=>Math.abs(x-q.x)<q.w/2&&Math.abs(y-q.y)<q.h/2)||null;}
export function drawSanctuaryChambers(c,active,lights,t,hue,cam,w,height,embedded=false){
 c.save();c.globalCompositeOperation="source-over";
 for(const r of SANCTUARY_ROOMS){
  if(cam&&(Math.abs(r.x-cam.x)>w*.5+r.rx+55||Math.abs(r.y-cam.y)>height*.5+r.ry+55))continue;
  const light=lights?.[r.id]||0,h=(hue+(r.hue-172)*.65+360)%360,ink=(l,a)=>"hsla("+h+" 45% "+l+"% / "+a+")";
  const pulseAt=a=>1+.012*Math.sin(t*1.8+a*3+r.hue)+.008*Math.sin(t*2.7-a*5);const livingOutline=a=>{const p=outline(r,a),k=pulseAt(a);return {x:r.x+(p.x-r.x)*k,y:r.y+(p.y-r.y)*k};};
  const path=()=>{c.beginPath();for(let i=0;i<=96;i++){const p=livingOutline(i*TAU/96);if(i===0)c.moveTo(p.x,p.y);else c.lineTo(p.x,p.y);}c.closePath();};
  const gradient=c.createRadialGradient(r.x,r.y,12,r.x,r.y,Math.max(r.rx,r.ry));gradient.addColorStop(0,ink(13+light*12,.93));gradient.addColorStop(1,ink(8+light*5,.97));path();c.fillStyle=gradient;c.fill();
  const wall=()=>{c.beginPath();for(let i=0;i<=96;i++){const p=livingOutline(r.entry+.32+(TAU-.64)*i/96);if(i===0)c.moveTo(p.x,p.y);else c.lineTo(p.x,p.y);}};
  c.lineCap="round";c.lineJoin="round";wall();c.strokeStyle=ink(24+light*10,.86);c.lineWidth=24;c.stroke();c.strokeStyle=ink(47+light*18,.52);c.lineWidth=9;c.stroke();c.strokeStyle=ink(74,.16+light*.58);c.lineWidth=2;c.stroke();
  // Lobed membrane cells and branching vascular fibers illuminate from the pad.
  for(let i=0;i<32;i++){
   const a=i*TAU/32;if(Math.abs(angleDiff(a,r.entry))<.38)continue;
   const q=livingOutline(a),x=r.x+(q.x-r.x)*.84,y=r.y+(q.y-r.y)*.84,pulse=.80+.20*Math.sin(t*1.8+i*.55);
   c.strokeStyle=ink(68,.09+light*.32*pulse);c.lineWidth=1.7;c.beginPath();c.moveTo(q.x,q.y);c.quadraticCurveTo(x+Math.sin(a)*15,y-Math.cos(a)*15,x,y);c.lineTo(x+(r.x-x)*.16,y+(r.y-y)*.16);c.stroke();const flow=(.5+.5*Math.sin(t*2.4-i*.52)),f=.12+.75*flow;c.fillStyle=ink(78,(.12+light*.48)*flow);c.beginPath();c.ellipse(q.x+(x-q.x)*f,q.y+(y-q.y)*f,2.2,2.2,0,0,TAU);c.fill();
   c.fillStyle=ink(43+light*20,.14+light*.25);c.strokeStyle=ink(73,.16+light*.43);c.beginPath();c.ellipse(q.x,q.y,(12+3*Math.sin(i*2.2))*(.88+.18*pulse),(7+2*Math.cos(i))*(.88+.24*pulse),a+Math.PI/2,0,TAU);c.fill();c.stroke();
  }
  const p=r.plate;c.save();path();c.clip();const glow=c.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*1.8);glow.addColorStop(0,ink(73,.12+light*.45));glow.addColorStop(1,ink(40,0));c.fillStyle=glow;c.beginPath();c.arc(p.x,p.y,p.r*1.8,0,TAU);c.fill();
  c.strokeStyle=ink(78,.37+light*.55);c.fillStyle=ink(48,.12+light*.23);c.lineWidth=2;c.beginPath();c.ellipse(p.x,p.y,p.r,p.r*.88,0,0,TAU);c.fill();c.stroke();
  for(let j=0;j<8;j++){const a=j*TAU/8,k=.86+.14*Math.sin(t*2.6-j*.5);c.beginPath();c.ellipse(p.x+Math.cos(a)*p.r*.65,p.y+Math.sin(a)*p.r*.56,6*k,10*k,a,0,TAU);c.stroke();}
  c.restore();
  c.fillStyle=ink(85,.62+light*.38);c.font="600 21px system-ui";c.textAlign="center";c.textBaseline="middle";const titleY=r.y-r.ry+48;c.fillText(r.name,r.x,titleY,chamberSafeHalfWidth(r,titleY,12)*2);
  if(active!==r.id){c.fillStyle=ink(12,.88);c.beginPath();c.ellipse(p.x,p.y,p.r*.68,p.r*.44,0,0,TAU);c.fill();c.fillStyle=ink(92,.9);c.font="600 11px system-ui";c.fillText("Swim here",p.x,p.y,p.r*1.23);}
  c.textBaseline="alphabetic";
  if(r.id==="hatchery"){for(let j=0;j<10;j++){const a=j*TAU/10,x=r.x+Math.cos(a)*83,y=r.y+Math.sin(a)*70;c.fillStyle=ink(64,.10+light*.14);c.strokeStyle=ink(76,.18+light*.3);c.beginPath();c.ellipse(x,y,15,8,a,0,TAU);c.fill();c.stroke();}}
  if(r.id==="evolution"&&!embedded){for(let i=0;i<5;i++){const x=r.x+(i-2)*63,y=r.y-35+Math.sin(i)*12;c.fillStyle=ink(65,.13+light*.2);c.strokeStyle=ink(76,.34+light*.4);c.beginPath();c.ellipse(x,y,23,36,i*.19-.4,0,TAU);c.fill();c.stroke();c.beginPath();c.ellipse(x,y,9,17,0,0,TAU);c.stroke();}c.fillStyle=ink(82,.65);c.font="500 14px system-ui";c.fillText("Mutation tissue",r.x,r.y+19);}
  for(const q of embedded?[]:chamberControls(r)){c.fillStyle=ink(34,.25+light*.52);c.strokeStyle=ink(73,.25+light*.6);c.beginPath();c.ellipse(q.x,q.y,q.w/2,q.h/2,0,0,TAU);c.fill();c.stroke();c.fillStyle=ink(90,.25+light*.75);c.font="600 16px system-ui";c.fillText(q.name,q.x,q.y+5);}
 }
 c.restore();
}
