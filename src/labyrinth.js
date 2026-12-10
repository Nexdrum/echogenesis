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
 room.edges=edges;const center=room.cells.find(([x,y])=>x===1&&y===1)||room.cells[0];room.center={x:ORIGIN+(center[0]+.5)*CELL,y:ORIGIN+(center[1]+.5)*CELL};return room;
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
 const tx=Math.floor((x-ORIGIN)/CELL),ty=Math.floor((y-ORIGIN)/CELL);
 if(!room.cells.some(([i,j])=>i===tx&&j===ty))return false;
 for(const e of room.edges){const dx=e.x2-e.x1,dy=e.y2-e.y1,u=Math.max(0,Math.min(1,((x-e.x1)*dx+(y-e.y1)*dy)/(dx*dx+dy*dy)));if(Math.hypot(x-e.x1-u*dx,y-e.y1-u*dy)<margin-1e-6)return false;}
 return true;
}
export function roomPoint(room,x,y,margin=0){
 if(roomContains(room,x,y,margin))return {x,y};
 // Nearest interior cell candidate, plus projections on shared seams.
 let best=room.center,dist=Infinity;
 const consider=(xx,yy)=>{const d=(x-xx)**2+(y-yy)**2;if(d<dist&&roomContains(room,xx,yy,margin)){dist=d;best={x:xx,y:yy};}};
 const pad=Math.min(CELL*.49,margin+.01);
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
 const n=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)/18));for(let i=0;i<=n;i++){const u=i/n;if(!roomContains(room,x1+(x2-x1)*u,y1+(y2-y1)*u,margin))return false;}return true;
}
export function roomPathTarget(room,x,y,tx,ty,margin=35){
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
export function drawRoomPath(ctx,room){ctx.beginPath();for(const [x,y] of room.cells)ctx.rect(ORIGIN+x*CELL,ORIGIN+y*CELL,CELL,CELL);}
export function drawRoomWalls(ctx,room,beat,cam,w,h){
 ctx.save();const hue=[287,170,32][room.theme];ctx.globalCompositeOperation="source-over";
 for(const e of room.edges){if(Math.abs(e.x-cam.x)>w*.5+CELL||Math.abs(e.y-cam.y)>h*.5+CELL)continue;
  ctx.save();ctx.translate(e.x,e.y);ctx.rotate(Math.atan2(e.ny,e.nx)+Math.PI*.5);
  const grad=ctx.createLinearGradient(0,0,0,-90);grad.addColorStop(0,"hsla("+hue+" 48% 30% / .94)");grad.addColorStop(.4,"hsla("+hue+" 46% 15% / 1)");grad.addColorStop(1,"#070611");
  ctx.fillStyle=grad;ctx.fillRect(-CELL*.5-2,-90,CELL+4,90);
  for(let j=0;j<13;j++){const x=(j-6)*40,seed=Math.sin(j*17+room.seed);ctx.beginPath();ctx.moveTo(x-23,0);ctx.quadraticCurveTo(x,-25-12*seed,x+22,0);ctx.quadraticCurveTo(x+15,-54,x-23,-24);ctx.closePath();ctx.fillStyle="hsla("+hue+" 45% "+(20+seed*5+beat*3)+"% / .75)";ctx.fill();ctx.strokeStyle="hsla("+hue+" 55% 60% / .2)";ctx.lineWidth=1;ctx.stroke();}
  ctx.restore();
 }
 for(const l of room.links){const hidden=l.secret&&!l.revealed;ctx.save();ctx.translate(l.edgeX,l.edgeY);ctx.rotate(Math.atan2(l.ny,l.nx)+Math.PI*.5);
  ctx.beginPath();ctx.ellipse(0,-15,45,30,0,0,TAU);ctx.fillStyle=hidden?"#241b30":room.cleared?"#113f3d":"#4a1733";ctx.fill();ctx.strokeStyle=hidden?"#73587c":room.cleared?"#79e8c9":"#f07b91";ctx.lineWidth=hidden?1:3;ctx.stroke();
  for(let j=-2;j<=2;j++){ctx.beginPath();ctx.moveTo(j*16,-39);ctx.quadraticCurveTo(j*20+8,-14,j*16,8);ctx.strokeStyle=hidden?"#a078a94d":room.cleared?"#75d9c85c":"#ff6b8180";ctx.lineWidth=room.cleared&&!hidden?2:6;ctx.stroke();}
  ctx.restore();
  if(!hidden){ctx.beginPath();ctx.arc(l.x,l.y,room.cleared?20:12,0,TAU);ctx.strokeStyle=room.cleared?"#a6ffe1":"#ff8097";ctx.lineWidth=2;ctx.stroke();ctx.fillStyle=ctx.strokeStyle;ctx.font="700 10px system-ui";ctx.textAlign="center";ctx.fillText(room.cleared?"PASSAGE":"SEALED",l.x,l.y+33);}
 }
 ctx.restore();
}
export function labyrinthMap(lab){
 const room=lab.rooms[lab.current],visible=lab.rooms.filter(q=>q.visited||room.links.some(l=>l.to===q.id&&l.revealed&&(q.type!=="boss"||room.links.some(l=>l.to===q.id&&l.revealed))));
 return {rooms:visible.map(q=>({id:q.id,x:q.x,y:q.y,shape:q.shape,visited:q.visited,cleared:q.cleared,type:q.visited?q.type:"unknown"})),links:visible.flatMap(q=>q.links.filter(l=>l.revealed&&l.to>q.id&&visible.some(v=>v.id===l.to)).map(l=>[q.id,l.to])),current:lab.current};
}
