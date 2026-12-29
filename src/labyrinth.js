import {mazeContains,mazePoint,mazeLine,mazePath,drawMazePath,drawMazeWalls} from "./continuous-maze.js";
// Connected seeded chamber graph; each room is a union of square tiles.
// Rooms use independent local coordinates, so all doors have paired destinations.
const TAU=Math.PI*2;
export const CELL=520,ORIGIN=520,LAB_WORLD=2600;
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
export const LAB_SHAPES=[
 {name:"Square",cells:[[0,0],[1,0],[0,1],[1,1]]},
 {name:"Wide",cells:[[0,1],[1,1],[2,1]]},
 {name:"L-shaped",cells:[[0,0],[0,1],[1,1]]},
 {name:"T-shaped",cells:[[0,0],[1,0],[2,0],[1,1]]},
 {name:"Tall",cells:[[1,0],[1,1],[1,2]]},
 {name:"Cross",cells:[[1,0],[0,1],[1,1],[2,1],[1,2]]}
];
const key=(x,y)=>x+","+y;
export function seededRandom(seed){let n=seed>>>0;return ()=>{n=(n+0x6d2b79f5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
const pick=(arr,rng)=>arr[Math.floor(rng()*arr.length)];
function geometry(room){
 const set=new Set(room.cells.map(v=>key(...v))),edges=[];
 for(const [x,y] of room.cells)for(const [dx,dy] of dirs)if(!set.has(key(x+dx,y+dy))){
  const cx=ORIGIN+(x+.5)*CELL,cy=ORIGIN+(y+.5)*CELL,mx=cx+dx*CELL*.5,my=cy+dy*CELL*.5;
  edges.push({x:mx,y:my,nx:dx,ny:dy,x1:mx-dy*CELL*.5,y1:my+dx*CELL*.5,x2:mx+dy*CELL*.5,y2:my-dx*CELL*.5});
 }
 room.edges=edges;
 const outline=[],first=edges[0];let e=first;
 for(let i=0;i<edges.length;i++){outline.push({x:e.x1,y:e.y1});e=edges.find(q=>q.x1===e.x2&&q.y1===e.y2);if(!e||e===first)break;}
 const corners=outline.filter((p,i)=>{const a=outline[(i+outline.length-1)%outline.length],b=outline[(i+1)%outline.length];return (p.x-a.x)*(b.y-p.y)!==(p.y-a.y)*(b.x-p.x);});
 room.outline=corners;const rounded=[];
 for(let i=0;i<corners.length;i++){const p=corners[i],a=corners[(i+corners.length-1)%corners.length],b=corners[(i+1)%corners.length],d1=Math.hypot(a.x-p.x,a.y-p.y),d2=Math.hypot(b.x-p.x,b.y-p.y),radius=Math.min(72,d1*.25,d2*.25),u={x:p.x+(a.x-p.x)/d1*radius,y:p.y+(a.y-p.y)/d1*radius},v={x:p.x+(b.x-p.x)/d2*radius,y:p.y+(b.y-p.y)/d2*radius};
 for(let j=0;j<=6;j++){const t=j/6,k=1-t;rounded.push({x:k*k*u.x+2*k*t*p.x+t*t*v.x,y:k*k*u.y+2*k*t*p.y+t*t*v.y});}}
 room.rounded=rounded;room.boundary=rounded.map((p,i)=>{const q=rounded[(i+1)%rounded.length];return {x1:p.x,y1:p.y,x2:q.x,y2:q.y};});
 const center=room.cells.find(([x,y])=>x===1&&y===1)||room.cells[0];room.center={x:ORIGIN+(center[0]+.5)*CELL,y:ORIGIN+(center[1]+.5)*CELL};return room;
}
function assignDoors(room,rng){
 const used=new Set();
 for(const link of room.links){
  const choices=room.edges.filter(e=>!used.has(e));
  const dir=link.dir,aligned=choices.filter(e=>e.nx===dir[0]&&e.ny===dir[1]);
  const edge=pick(aligned.length?aligned:choices,rng);used.add(edge);
  Object.assign(link,{x:edge.x-edge.nx*54,y:edge.y-edge.ny*54,nx:edge.nx,ny:edge.ny,edgeX:edge.x,edgeY:edge.y,r:44});
 }
}
export function generateLabyrinth(seed=Date.now()){
 const rng=seededRandom(seed),rooms=[],grid=new Map(),variety=[...LAB_SHAPES];
 for(let i=variety.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[variety[i],variety[j]]=[variety[j],variety[i]];}
 function make(x,y,type,depth){
  const shape=type==="boss"?LAB_SHAPES[0]:type==="entrance"?LAB_SHAPES[0]:variety.length?variety.pop():pick(LAB_SHAPES,rng);
  const room=geometry({id:rooms.length,x,y,type,depth,shape:shape.name,cells:shape.cells.map(c=>c.slice()),links:[],visited:false,cleared:type==="entrance",revealed:type!=="secret",claimed:false,food:[],theme:Math.floor(rng()*3),seed:Math.floor(rng()*0xffffffff)});
  rooms.push(room);grid.set(key(x,y),room);return room;
 }
 function connect(a,b,secret=false){const dx=b.x-a.x,dy=b.y-a.y;a.links.push({to:b.id,dir:[dx,dy],secret,revealed:!secret});b.links.push({to:a.id,dir:[-dx,-dy],secret,revealed:!secret});}
 const start=make(0,0,"entrance",0);
 // A winding monotonic spine guarantees eleven passages to the boss, never
 // shortening the route because of a random walk dead end. Rotate per seed.
 let last=start;
 const forward=pick(dirs,rng),cross=[-forward[1],forward[0]];
 for(let i=1;i<=11;i++){
  const side=rng()<.5?1:-1,d=i%2===0||rng()<.30?forward:[cross[0]*side,cross[1]*side];
  const room=make(last.x+d[0],last.y+d[1],i===11?"boss":"combat",last.depth+1);
  connect(last,room,i===11);last=room;
 }
 const boss=last;
 // Branches are optional, and the final passage is hidden behind a membrane.
 const branchTypes=["combat","combat","combat","combat","combat","heal","heal","secret","secret","secret"];
 let secretNo=0;
 for(const type of branchTypes){
  const slots=[];for(const room of rooms)if((room.type==="combat"||room.type==="entrance")&&room.depth<10)for(const d of dirs)if(!grid.has(key(room.x+d[0],room.y+d[1])))slots.push({room,d});
  const deep=slots.filter(q=>q.room.depth>=3&&q.room.depth<boss.depth-1),slot=pick(type==="secret"&&deep.length?deep:slots,rng);
  if(!slot)break;const {room,d}=slot,n=make(room.x+d[0],room.y+d[1],type,room.depth+1);connect(room,n,type==="secret");
  if(type==="secret")n.reward=["prism","gravity","cache"][secretNo++];
 }
 for(const room of rooms)assignDoors(room,rng);
 return {seed:seed>>>0,rooms,current:0,boss:boss.id,cleared:0,discovered:0,transition:0,finished:false};
}
export function roomContains(room,x,y,margin=0){
 if(room.continuous)return mazeContains(room,x,y,margin);
 const edges=room.boundary||room.edges;let inside=false;
 for(const e of edges){const {x1,y1,x2,y2}=e,dx=x2-x1,dy=y2-y1;if((y1>y)!==(y2>y)&&x<x1+(y-y1)*dx/dy)inside=!inside;
 if(margin>0){const u=Math.max(0,Math.min(1,((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(x-x1-u*dx,y-y1-u*dy)<margin-1e-6)return false;}}
 return inside;
}
export function roomPoint(room,x,y,margin=0){
 if(room.continuous)return mazePoint(room,x,y,margin);
 if(roomContains(room,x,y,margin))return {x,y};
 // Nearest interior cell candidate, plus projections on shared seams.
 let best=room.center,dist=Infinity;
 const consider=(xx,yy)=>{const d=(x-xx)**2+(y-yy)**2;if(d<dist&&roomContains(room,xx,yy,margin)){dist=d;best={x:xx,y:yy};}};
 const pad=Math.min(CELL*.49,margin+.01);
 const edges=room.boundary||room.edges,nearest=edges.map(e=>{const dx=e.x2-e.x1,dy=e.y2-e.y1,d=Math.hypot(dx,dy)||1,u=Math.max(0,Math.min(1,((x-e.x1)*dx+(y-e.y1)*dy)/(d*d))),xx=e.x1+u*dx,yy=e.y1+u*dy;return {xx,yy,dx,dy,d,dist:(x-xx)**2+(y-yy)**2};}).sort((a,b)=>a.dist-b.dist).slice(0,6);
 for(const e of nearest)for(const s of [-1,1])consider(e.xx+s*(-e.dy/e.d)*(pad+.1),e.yy+s*(e.dx/e.d)*(pad+.1));
 for(const [i,j] of room.cells){
  const x0=ORIGIN+i*CELL,y0=ORIGIN+j*CELL,has=(a,b)=>room.cells.some(([u,v])=>u===a&&v===b);
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const loX=x0+(has(i-1,j)?0:pad),hiX=x0+CELL-(has(i+1,j)?.01:pad);
  const loY=y0+(has(i,j-1)?0:pad),hiY=y0+CELL-(has(i,j+1)?.01:pad);
  consider(clamp(x,loX,hiX),clamp(y,loY,hiY));
  consider(clamp(x,x0+pad,x0+CELL-pad),clamp(y,y0+pad,y0+CELL-pad));
  consider(x0+CELL*.5,y0+CELL*.5);
 }
 return best;
}
export function constrainRoom(room,e,margin=0,bounce=0){
 const q=roomPoint(room,e.x,e.y,margin),dx=e.x-q.x,dy=e.y-q.y,d=Math.hypot(dx,dy);if(d<1e-7)return false;
 e.x=q.x;e.y=q.y;const nx=dx/d,ny=dy/d,v=(e.vx||0)*nx+(e.vy||0)*ny;
 if(v>0){e.vx=(e.vx||0)-(1+bounce)*v*nx;e.vy=(e.vy||0)-(1+bounce)*v*ny;}return true;
}
// Continuous segment test through the union of cells, including concave walls.
export function roomLineClear(room,x1,y1,x2,y2,margin=0){
 if(room.continuous)return mazeLine(room,x1,y1,x2,y2,margin);
 const n=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)/18));for(let i=0;i<=n;i++){const u=i/n;if(!roomContains(room,x1+(x2-x1)*u,y1+(y2-y1)*u,margin))return false;}return true;
}
export function roomPathTarget(room,x,y,tx,ty,margin=35){
 if(room.continuous)return mazePath(room,x,y,tx,ty,margin);
 if(roomLineClear(room,x,y,tx,ty,margin))return {x:tx,y:ty};
 const cell=(a,b)=>[Math.floor((a-ORIGIN)/CELL),Math.floor((b-ORIGIN)/CELL)],start=cell(x,y),end=cell(tx,ty),queue=[{c:start,path:[]}],seen=new Set([key(...start)]);
 while(queue.length){const q=queue.shift();if(key(...q.c)===key(...end)){const next=q.path[0];if(!next)return {x:tx,y:ty};const target={x:ORIGIN+(next[0]+.5)*CELL,y:ORIGIN+(next[1]+.5)*CELL};if(roomLineClear(room,x,y,target.x,target.y,margin))return target;return {x:ORIGIN+(start[0]+.5)*CELL,y:ORIGIN+(start[1]+.5)*CELL};}
  for(const [dx,dy] of dirs){const n=[q.c[0]+dx,q.c[1]+dy],k=key(...n);if(!seen.has(k)&&room.cells.some(c=>key(...c)===k)){seen.add(k);queue.push({c:n,path:[...q.path,n]});}}
 }
 return room.center;
}
export function roomRayEnd(room,x,y,tx,ty,margin=0){const n=Math.max(1,Math.ceil(Math.hypot(tx-x,ty-y)/8));let last=0;if(!roomContains(room,x,y,margin))return {...roomPoint(room,x,y,margin),wall:true};for(let i=1;i<=n;i++){const u=i/n;if(!roomContains(room,x+(tx-x)*u,y+(ty-y)*u,margin)){let lo=last,hi=u;for(let k=0;k<12;k++){const mid=(lo+hi)/2;if(roomContains(room,x+(tx-x)*mid,y+(ty-y)*mid,margin))lo=mid;else hi=mid;}return {x:x+(tx-x)*lo,y:y+(ty-y)*lo,wall:true};}last=u;}return {x:tx,y:ty,wall:false};}
export function randomRoomPoint(room,rng=Math.random,margin=100){const [x,y]=pick(room.cells,rng);return {x:ORIGIN+x*CELL+margin+rng()*(CELL-2*margin),y:ORIGIN+y*CELL+margin+rng()*(CELL-2*margin)};}
export function revealPassage(lab,room,link){
 if(!link.secret||link.revealed)return false;link.revealed=true;const other=lab.rooms[link.to];other.revealed=true;const back=other.links.find(l=>l.to===room.id);if(back)back.revealed=true;lab.discovered++;return true;
}
export function drawRoomPath(ctx,room){if(room.continuous){drawMazePath(ctx,room);return;}ctx.beginPath();const p=room.rounded;ctx.moveTo(p[0].x,p[0].y);for(const q of p.slice(1))ctx.lineTo(q.x,q.y);ctx.closePath();}
export function drawOrganicPortal(ctx,x,y,r,t,hue,open,label="",chan=0,angle=0,theme){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);const rr=r*(1+.035*Math.sin(t*3));
 const grad=ctx.createRadialGradient(0,0,2,0,0,rr*1.3);grad.addColorStop(0,open?"#071326":"#21111e");grad.addColorStop(.58,"hsla("+hue+" 55% 23% / .85)");grad.addColorStop(.86,"hsla("+hue+" 65% 42% / .54)");grad.addColorStop(1,"transparent");
 ctx.fillStyle=grad;ctx.beginPath();ctx.arc(0,0,rr*1.3,0,TAU);ctx.fill();
 for(let j=0;j<11;j++){ctx.save();ctx.rotate(j*TAU/11+t*.08);ctx.fillStyle="hsla("+hue+" 64% 44% / .46)";ctx.strokeStyle="hsla("+hue+" 73% 70% / .48)";ctx.lineWidth=1.2;ctx.beginPath();if(theme==="metal"){ctx.moveTo(rr*.55,-rr*.17);ctx.lineTo(rr*1.07,-rr*.20);ctx.lineTo(rr*1.19,0);ctx.lineTo(rr*1.03,rr*.20);ctx.lineTo(rr*.55,rr*.15);ctx.closePath();}else if(theme==="jazz")ctx.ellipse(rr*.83,0,rr*.29,rr*.13,.26,0,TAU);else if(theme==="alternative"){ctx.moveTo(rr*.54,0);ctx.bezierCurveTo(rr*.68,-rr*.24,rr*1.20,-rr*.23,rr*1.12,0);ctx.bezierCurveTo(rr*.98,rr*.16,rr*.64,rr*.17,rr*.54,0);ctx.closePath();}else if(theme==="industrial"){ctx.rect(rr*.61,-rr*.13,rr*.48,rr*.26);}else ctx.ellipse(rr*.83,0,rr*.32,rr*.19,0,0,TAU);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(rr*.57,0);ctx.quadraticCurveTo(rr*.80,rr*.12,rr*1.10,0);ctx.stroke();ctx.restore();}
 ctx.beginPath();ctx.ellipse(0,0,rr*.57,rr*.50,0,0,TAU);ctx.fillStyle=open?"#030a18":"#55253b";ctx.fill();ctx.strokeStyle="hsla("+hue+" 78% 72% / .65)";ctx.lineWidth=2;ctx.stroke();
 if(open){for(let j=0;j<3;j++){ctx.beginPath();ctx.ellipse(0,0,rr*(.16+j*.13),rr*(.11+j*.12),t*.45+j,0,TAU);ctx.strokeStyle="hsla("+hue+" 76% 72% / .22)";ctx.stroke();}}else for(let j=-2;j<=2;j++){ctx.beginPath();ctx.moveTo(-rr*.46,j*rr*.18);ctx.quadraticCurveTo(0,-j*rr*.12,rr*.46,j*rr*.18);ctx.lineWidth=rr*.13;ctx.strokeStyle="hsla("+hue+" 55% 49% / .8)";ctx.stroke();}
 if(chan>0){ctx.beginPath();ctx.arc(0,0,rr*.63,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,chan));ctx.strokeStyle="#d9ffe8";ctx.lineWidth=3;ctx.stroke();}ctx.restore();
 if(label){ctx.save();ctx.font="700 12px system-ui";ctx.textAlign="center";ctx.lineWidth=3;ctx.strokeStyle="#07101b";ctx.fillStyle=open?"#d3ffe9":"#e4a2b5";ctx.strokeText(label,x,y+r+17);ctx.fillText(label,x,y+r+17);ctx.restore();}
}
export function drawRoomWalls(ctx,room,beat,cam,w,h,t=0,theme){
 if(room.continuous){const hue=({metal:350,jazz:178,alternative:121,industrial:174,primordial:88,neoclassical:272,spectral:190,chiptune:265,dub:165,funk:320,flamenco:28})[theme]??287;drawMazeWalls(ctx,room,beat,cam,w,h,t,hue);return;}
 ctx.save();const hue=(theme==="metal"?[350,22,215]:theme==="jazz"?[44,178,222]:theme==="alternative"?[278,121,32]:theme==="industrial"?[42,174,208]:theme==="primordial"?[46,88,28]:theme==="neoclassical"?[272,43,230]:theme==="spectral"?[190,280,315]:theme==="chiptune"?[265,150,310]:theme==="dub"?[165,193,48]:theme==="funk"?[35,320,84]:theme==="flamenco"?[12,28,350]:[287,170,32])[room.theme];ctx.globalCompositeOperation="source-over";
 ctx.beginPath();ctx.rect(cam.x-w*.5-130,cam.y-h*.5-130,w+260,h+260);const p=room.rounded;ctx.moveTo(p[0].x,p[0].y);for(const q of p.slice(1))ctx.lineTo(q.x,q.y);ctx.closePath();ctx.fillStyle=theme==="metal"?"#10090b":theme==="jazz"?"#0b1720":theme==="alternative"?"#15131e":theme==="industrial"?"#111719":theme==="primordial"?"#13170d":theme==="neoclassical"?"#160f24":theme==="spectral"?"#0d142b":theme==="chiptune"?"#110d2a":theme==="dub"?"#071b22":theme==="funk"?"#190f25":theme==="flamenco"?"#1c090d":"#090715";ctx.fill("evenodd");
 drawRoomPath(ctx,room);ctx.lineJoin="round";ctx.strokeStyle="hsla("+hue+" 36% 12% / .96)";ctx.lineWidth=64;ctx.stroke();ctx.strokeStyle="hsla("+hue+" 48% 23% / .82)";ctx.lineWidth=30;ctx.stroke();ctx.strokeStyle="hsla("+hue+" 50% "+(32+beat*4)+"% / .52)";ctx.lineWidth=10;ctx.stroke();
 for(let i=0;i<room.boundary.length;i++){const e=room.boundary[i],dx=e.x2-e.x1,dy=e.y2-e.y1,len=Math.hypot(dx,dy);if(len<10)continue;const n=Math.max(1,Math.ceil(len/32));for(let j=0;j<n;j++){const u=(j+.5)/n,x=e.x1+dx*u,y=e.y1+dy*u;if(Math.abs(x-cam.x)>w*.5+90||Math.abs(y-cam.y)>h*.5+90)continue;const seed=Math.sin(room.seed+i*31+j*17);ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));ctx.fillStyle="hsla("+hue+" 46% "+(23+seed*7+beat*2)+"% / .72)";ctx.strokeStyle="hsla("+hue+" 58% 58% / .22)";ctx.lineWidth=1;ctx.beginPath();if(theme==="metal"){ctx.moveTo(-17,-22);ctx.lineTo(-11,5);ctx.lineTo(4,14+seed*7);ctx.lineTo(18,-11);ctx.lineTo(10,-34);ctx.closePath();}else ctx.ellipse(0,-11,16+seed*5,22+seed*7,seed*.7,0,TAU);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(-13,-19);ctx.quadraticCurveTo(0,seed*12,13,-16);ctx.stroke();ctx.fillStyle="hsla("+(hue+24)+" 62% 64% / .25)";ctx.beginPath();ctx.ellipse(seed*9,-12,4,7,seed,0,TAU);ctx.fill();ctx.restore();}}
 for(const link of room.links){if(link.secret&&!link.revealed){ctx.save();ctx.translate(link.edgeX,link.edgeY);ctx.rotate(Math.atan2(link.ny,link.nx));ctx.beginPath();ctx.ellipse(0,0,24,43,0,0,TAU);ctx.fillStyle="hsla("+hue+" 40% 25% / .8)";ctx.fill();ctx.strokeStyle="hsla("+hue+" 60% 64% / .35)";ctx.lineWidth=2;ctx.stroke();for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(0,i*13);ctx.quadraticCurveTo(-15,i*15+4,-24,i*16);ctx.stroke();}ctx.restore();continue;}
 drawOrganicPortal(ctx,link.x,link.y,44,t,room.cleared?(theme==="metal"?38:theme==="jazz"?44:theme==="alternative"?105:theme==="industrial"?43:theme==="primordial"?48:theme==="neoclassical"?44:theme==="spectral"?192:theme==="chiptune"?152:theme==="dub"?165:theme==="funk"?78:theme==="flamenco"?28:160):340,room.cleared,room.cleared?"PASSAGE":"SEALED",0,Math.atan2(link.ny,link.nx),theme);}ctx.restore();
}
export function labyrinthMap(lab){
 const room=lab.rooms[lab.current],visible=lab.rooms.filter(q=>q.visited||room.links.some(l=>l.to===q.id&&l.revealed&&(q.type!=="boss"||room.links.some(l=>l.to===q.id&&l.revealed))));
 return {rooms:visible.map(q=>({id:q.id,x:q.x,y:q.y,shape:q.shape,cells:q.cells.map(c=>c.slice()),exits:q.links.filter(l=>l.revealed).map(l=>({to:l.to,nx:l.nx,ny:l.ny,x:(l.edgeX-ORIGIN)/CELL,y:(l.edgeY-ORIGIN)/CELL})),visited:q.visited,cleared:q.cleared,type:q.visited?q.type:"unknown"})),links:visible.flatMap(q=>q.links.filter(l=>l.revealed&&l.to>q.id&&visible.some(v=>v.id===l.to)).map(l=>[q.id,l.to])),current:lab.current};
}
