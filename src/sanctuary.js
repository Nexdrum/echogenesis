// Sanctuary geometry is shared by rendering, collision, touch and camera.
export const SURFACE_WORLD=2600;
const TAU=Math.PI*2,C=SURFACE_WORLD/2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const make=(id,name,x,y,rx,ry,hue,entry,plateY=0)=>({id,name,x,y,rx,ry,w:rx*2,h:ry*2,hue,entry,plate:{x,y:y+plateY,r:34}});
export const SANCTUARY_ROOMS=[
 make("music","MUSICAL SANCTUARY",1290,1025,300,275,172,Math.PI/2,207),
 make("evolution","EVOLUTION",695,1575,280,260,105,0,198),
 make("archive","ARCHIVE",1940,1565,265,255,270,Math.PI,193),
 make("options","NEURAL OPTIONS",560,955,250,235,192,-.65,174),
 make("organisms","ORGANISMS",2065,955,250,220,320,-2.5,0),
 make("hatchery","HATCHERY",1300,265,235,200,302,Math.PI/2,0)
];
export const MUSIC_ROOM=SANCTUARY_ROOMS[0],ORGANISM_ROOM=SANCTUARY_ROOMS[4];
export const SANCTUARY_START={x:1295,y:1600};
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
// The garden is purely visual: no food, enemies, hitboxes or touch targets.
// Paths and plants are precomputed once and use only lightweight Canvas paths.
const gardenMouth=(r,d=55)=>({x:r.x+Math.cos(r.entry)*(r.rx+d),y:r.y+Math.sin(r.entry)*(r.ry+d)});
const point=(x,y)=>({x,y}),byId=id=>SANCTUARY_ROOMS.find(r=>r.id===id);
const upper=point(1300,625),home=SANCTUARY_START;
export const SANCTUARY_VASCULATURE=[
 {points:[home,gardenMouth(byId("music"))],major:true},
 {points:[home,gardenMouth(byId("evolution"))],major:true},
 {points:[home,gardenMouth(byId("archive"))],major:true},
 {points:[home,point(1300,2050)],major:true},
 {points:[gardenMouth(byId("hatchery")),upper],major:false},
 {points:[upper,point(1000,645),gardenMouth(byId("options"))],major:false},
 {points:[upper,point(1640,645),gardenMouth(byId("organisms"))],major:false}
];
const segmentDistance=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);};
export function gardenSiteClear(p,extent=48){
 if(Math.hypot(p.x-C,p.y-C)>C-extent-25||Math.hypot(p.x-home.x,p.y-home.y)<extent+110||Math.hypot(p.x-C,p.y-2220)<extent+165)return false;
 // Keep the conditional Labyrinth channel and its approach free as well.
 if(p.x>2330-extent&&Math.abs(p.y-1300)<160+extent)return false;
 for(const r of SANCTUARY_ROOMS){
  if(sanctuaryRoomContains(r,p.x,p.y,extent+35))return false;
  if(segmentDistance(p,outline(r,r.entry),gardenMouth(r,160))<extent+65)return false;
 }
 return !SANCTUARY_VASCULATURE.some(v=>v.points.slice(1).some((b,i)=>segmentDistance(p,v.points[i],b)<extent+(v.major?68:44)));
}
function buildSanctuaryGarden(){
 let seed=381079;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),out=[];
 const add=(x,y,region,kind,size)=>{const q={x,y,region,kind,size,phase:rnd()*TAU,angle:rnd()*TAU,tone:rnd()};if(gardenSiteClear(q,size+12)&&!out.some(p=>Math.hypot(p.x-x,p.y-y)<Math.max(35,(p.size+size)*.67)))out.push(q);};
 for(const r of SANCTUARY_ROOMS)for(let i=0;i<30;i++){
  const a=i*TAU/30+(rnd()-.5)*.12,offset=72+rnd()*58,size=22+rnd()*27;
  add(r.x+Math.cos(a)*(r.rx+offset),r.y+Math.sin(a)*(r.ry+offset),r.id,i%3===0?"bloom":i%3===1?"frond":"coral",size);
 }
 for(let i=0;i<72;i++){const a=i*TAU/72,rad=1055+rnd()*120;add(C+Math.cos(a)*rad,C+Math.sin(a)*rad,"rim",i%3===0?"bloom":"frond",22+rnd()*28);}
 for(let i=0;i<160&&out.length<145;i++){const a=rnd()*TAU,rad=Math.sqrt(rnd())*1110;add(C+Math.cos(a)*rad,C+Math.sin(a)*rad,"water",i%3===0?"coral":"bloom",18+rnd()*21);}
 return out;
}
export const SANCTUARY_GARDEN=buildSanctuaryGarden();
const gardenSwimmers=SANCTUARY_GARDEN.filter((_,i)=>i%5===0).slice(0,26);
const gardenWarmHue=(h,target,amount)=>((h+angleDiff(target*Math.PI/180,h*Math.PI/180)*180/Math.PI*amount)%360+360)%360;
export function drawSanctuaryGarden(c,time,hue,cam,w,height){
 const view=cam||{x:C,y:C},width=w||SURFACE_WORLD,h=height||SURFACE_WORLD;
 const visible=(x,y,pad=0)=>Math.abs(x-view.x)<=width/2+pad&&Math.abs(y-view.y)<=h/2+pad;
 const warm=gardenWarmHue(hue,44,.7),green=gardenWarmHue(hue,105,.58),pink=gardenWarmHue(hue,350,.46);
 const ink=(hh,l,a)=>"hsla("+hh+" 53% "+l+"% / "+a+")";
 const glow=(x,y,r,hh,alpha)=>{if(!visible(x,y,r))return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,ink(hh,62,alpha));g.addColorStop(.48,ink(hh,47,alpha*.55));g.addColorStop(1,ink(hh,40,0));c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);};
 const oval=(x,y,rx,ry,a,fill)=>{c.beginPath();c.ellipse(x,y,rx,ry,a,0,TAU);c.fillStyle=fill;c.fill();};
 c.save();c.globalCompositeOperation="source-over";c.lineCap="round";c.lineJoin="round";
 // Warm light is layered over the active theme, not a replacement palette.
 c.fillStyle=ink(warm,50,.085);c.fillRect(view.x-width/2,view.y-h/2,width,h);
 glow(C,1500,690,warm,.18);glow(1300,340,430,warm,.24);glow(1300,2150,340,warm,.105);
 for(const r of SANCTUARY_ROOMS)glow(r.x,r.y,Math.max(r.rx,r.ry)+115,r.id==="hatchery"?warm:gardenWarmHue(hue,r.hue,.32),.15);
 // Subtle branching vessels, visually beneath all chamber controls.
 for(const v of SANCTUARY_VASCULATURE){
  const p=v.points;
  if(!p.some((q,i)=>visible(q.x,q.y,480)||i&&visible((q.x+p[i-1].x)/2,(q.y+p[i-1].y)/2,480)))continue;
  const trace=()=>{c.beginPath();c.moveTo(p[0].x,p[0].y);for(let i=1;i<p.length;i++)c.lineTo(p[i].x,p[i].y);};
  trace();c.strokeStyle=ink(green,24,v.major?.32:.17);c.lineWidth=v.major?23:13;c.stroke();
  c.strokeStyle=ink(warm,57,v.major?.26:.13);c.lineWidth=v.major?3.5:2;c.stroke();
  for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),count=Math.max(1,Math.round(len/76));
   for(let j=0;j<count;j++){const u=(j+.5)/count,x=a.x+dx*u,y=a.y+dy*u;if(!visible(x,y,28))continue;const pulse=.5+.5*Math.sin(time*2.1-j*.85-i);oval(x,y,3.7,2.6,Math.atan2(dy,dx),ink(warm,78,.14+pulse*(v.major?.27:.13)));}}
 }
 // Small living colonies hug the chamber exteriors and well rim.
 for(const p of SANCTUARY_GARDEN){
  if(!visible(p.x,p.y,p.size+20))continue;
  const hh=p.region==="hatchery"?warm:p.kind==="frond"?green:p.kind==="coral"?gardenWarmHue(hue,28,.55):p.tone<.5?warm:pink;
  const breathe=.5+.5*Math.sin(time*1.7+p.phase),size=p.size;
  oval(p.x,p.y,size*.62,size*.43,p.angle,ink(hh,20,.29));
  c.save();c.translate(p.x,p.y);c.rotate(p.angle);
  if(p.kind==="frond"){
   for(let i=-2;i<=2;i++){const d=i*.31,sway=Math.sin(time*1.45+p.phase+i*.5)*size*.14,endX=d*size+sway,endY=-size*(.87-.10*Math.abs(i));
    c.beginPath();c.moveTo(0,size*.23);c.quadraticCurveTo(d*size*.38,-size*.38,endX,endY);c.quadraticCurveTo(d*size*.7+size*.18,-size*.16,0,size*.23);c.closePath();c.fillStyle=ink(hh,55,.13+breathe*.06);c.fill();c.strokeStyle=ink(hh,76,.25);c.lineWidth=1.3;c.stroke();
    oval(endX,endY,2.6,4,d,ink(warm,79,.30+breathe*.18));}
  }else if(p.kind==="coral"){
   for(let i=0;i<5;i++){const a=-Math.PI/2+(i-2)*.44,xx=Math.cos(a)*size*.91,yy=Math.sin(a)*size*.91,sway=Math.sin(time*1.2+p.phase+i)*size*.065;
    c.beginPath();c.moveTo(0,5);c.quadraticCurveTo(xx*.3,yy*.54,xx+sway,yy);c.strokeStyle=ink(hh,54,.45);c.lineWidth=3.1;c.stroke();oval(xx+sway,yy,4.2,3.1,a,ink(warm,80,.38+breathe*.22));
    c.beginPath();c.moveTo(xx*.43,yy*.52);c.lineTo(xx*.65+7,yy*.75);c.strokeStyle=ink(hh,71,.29);c.lineWidth=1.5;c.stroke();}
  }else{
   for(let i=0;i<6;i++){const a=i*TAU/6+Math.sin(time*.8+p.phase)*.06,reach=size*(.44+.055*breathe);oval(Math.cos(a)*reach,Math.sin(a)*reach,size*.42,size*.17,a,ink(hh,64,.22+breathe*.10));}
   oval(0,0,size*.20,size*.18,0,ink(warm,82,.52+breathe*.19));
   oval(0,0,size*.085,size*.085,0,ink(warm,94,.7));
  }
  c.restore();
 }
 // Harmless, decorative little swimmers circle gardens; no gameplay simulation.
 for(const p of gardenSwimmers){
  const a=time*.44+p.phase,x=p.x+Math.cos(a)*34,y=p.y+Math.sin(a)*22;
  if(!visible(x,y,20))continue;
  const heading=Math.atan2(Math.cos(a)*22,-Math.sin(a)*34),hh=gardenWarmHue(hue,72,.6);
  c.save();c.translate(x,y);c.rotate(heading);oval(0,0,8,4,0,ink(hh,72,.42));c.beginPath();c.moveTo(-4,0);c.quadraticCurveTo(-12,Math.sin(time*6+p.phase)*5,-15,0);c.strokeStyle=ink(hh,78,.33);c.lineWidth=1.6;c.stroke();oval(4,0,1.5,1.5,0,ink(warm,90,.7));c.restore();
  // Floating spores stay local to their colony and fade instead of blinking.
  const phase=(time*.16+p.tone)%1,xx=p.x+Math.sin(phase*TAU+p.phase)*19,yy=p.y-12-phase*42;
  oval(xx,yy,2.2,2.2,0,ink(warm,86,Math.sin(phase*Math.PI)*.35));
 }
 c.restore();
}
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
