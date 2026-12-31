import {generateContinuousMaze,recordResident,openMazeGate,mazeContains,mazePoint,MAZE_CELL,MAZE_ORIGIN} from "./continuous-maze.js";
export const CHANNEL_SECONDS=2.6;
export const SURFACE_CHANNEL={wallX:2600,wallY:1300,nx:1,ny:0,width:118};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v);},finite=(v,d=0)=>Number.isFinite(v)?v:d;
const channelCache=new WeakMap();
export function mazeChannels(lab){
 if(channelCache.has(lab))return channelCache.get(lab);
 const mouths=lab.rooms.filter(r=>r.type==="entrance"||r.type==="heal").map(r=>{
  const edges=r.cells.flatMap(([x,y])=>lab.maze.edgeIndex.get(x+","+y)||[]).filter(e=>{const x=Math.floor(((e.x1+e.x2)/2+e.nx*5-MAZE_ORIGIN)/MAZE_CELL),y=Math.floor(((e.y1+e.y2)/2+e.ny*5-MAZE_ORIGIN)/MAZE_CELL);return !lab.maze.tiles.has(x+","+y);});
  const edge=edges.filter(e=>Math.hypot((e.x1+e.x2)/2-r.center.x,(e.y1+e.y2)/2-r.center.y)>300).sort((a,b)=>a.x1-b.x1||a.y1-b.y1)[0]||edges[0];
  if(!edge)return null;return {id:r.id,wallX:(edge.x1+edge.x2)/2,wallY:(edge.y1+edge.y2)/2,nx:edge.nx,ny:edge.ny,width:118};
 }).filter(Boolean);channelCache.set(lab,mouths);return mouths;
}
export function mazeChannelMap(lab){return mazeChannels(lab).filter(m=>lab.rooms[m.id].visited).map(m=>{const p=channelInside(m,40);return [Math.floor((p.x-MAZE_ORIGIN)/MAZE_CELL),Math.floor((p.y-MAZE_ORIGIN)/MAZE_CELL)];});}
export function channelInside(mouth,offset=150){return {x:mouth.wallX-mouth.nx*offset,y:mouth.wallY-mouth.ny*offset};}
export function channelContact(m,p){
 const dx=p.x-m.wallX,dy=p.y-m.wallY,side=Math.abs(dx*m.ny-dy*m.nx),depth=-(dx*m.nx+dy*m.ny),reach=Math.max(48,(p.r||18)+43);
 return depth>=-15&&depth<=reach&&side<m.width-Math.min(40,p.r||18)&&((p.vx||0)*m.nx+(p.vy||0)*m.ny>7||depth<=Math.max(43,(p.r||18)+12));
}
export function newChannelTravel(mouth,toSurface,p){return {age:0,duration:CHANNEL_SECONDS,source:mouth,toSurface,fromX:p.x,fromY:p.y,swapped:false};}
export function channelProgress(q){const u=clamp(q.age/q.duration);return {u,cover:ease(u/.28)*(1-ease((u-.72)/.28)),swap:!q.swapped&&u>=.5,done:u>=1};}
export function captureMaze(lab,critters,foods,channelId){
 const residents=critters.filter(e=>e.labResident&&e.mass>0&&!e.architect&&e.residentId!=null).map(e=>({id:e.residentId,x:e.x,y:e.y,hp:e.hp,maxHp:e.maxHp,mass:e.mass,r:e.r,face:finite(e.face)}));
 const a=critters.find(e=>e.architect&&e.mass>0);
 return {seed:lab.seed,channelId,defeated:[...lab.defeated],visited:lab.rooms.filter(r=>r.visited).map(r=>r.id),claimed:lab.rooms.filter(r=>r.claimed).map(r=>r.id),tiles:[...lab.visitedTiles],residents,architect:a?{phase:a.labPhase,hp:a.hp,x:a.x,y:a.y,face:finite(a.face)}:null,foods:foods.filter(f=>Number.isFinite(f.x)&&Number.isFinite(f.y)&&Number.isFinite(f.mass)&&f.mass>0).slice(0,2000).map(f=>({x:f.x,y:f.y,mass:f.mass,r:finite(f.r,3),hue:finite(f.hue,.4),vx:finite(f.vx),vy:finite(f.vy),pulse:finite(f.pulse),wob:finite(f.wob),energyScale:finite(f.energyScale,1),ambient:!!f.ambient,born:finite(f.born)}))};
}
export function validateMazeCheckpoint(v,tier=0){
 const healthScale=Math.pow(1.4,Math.min(6,Math.max(0,Number(tier)||0)));
 if(!v||!Number.isInteger(v.seed)||v.seed<0||v.seed>4294967295||!Number.isInteger(v.channelId)||!Array.isArray(v.defeated)||!Array.isArray(v.visited)||!Array.isArray(v.claimed)||!Array.isArray(v.tiles)||!Array.isArray(v.residents)||!Array.isArray(v.foods)||v.foods.length>2000)return null;
 const lab=generateContinuousMaze(v.seed),mouth=mazeChannels(lab).find(q=>q.id===v.channelId);if(!mouth)return null;
 const validIds=(xs,n)=>xs.length<=n&&new Set(xs).size===xs.length&&xs.every(x=>Number.isInteger(x)&&x>=0&&x<n);
 if(!validIds(v.defeated,5)||!validIds(v.visited,20)||!validIds(v.claimed,20)||v.tiles.length>lab.maze.tiles.size||!v.tiles.every(k=>typeof k==="string"&&lab.maze.tiles.has(k)))return null;
 for(const id of v.defeated)recordResident(lab,id);openMazeGate(lab);
 if(v.residents.length!==5-v.defeated.length||!validIds(v.residents.map(q=>q?.id),5)||v.residents.some(q=>v.defeated.includes(q.id)||![q.x,q.y,q.hp,q.maxHp,q.mass,q.r,q.face].every(Number.isFinite)||q.hp<=0||q.hp>q.maxHp||q.maxHp>Math.ceil(200000*healthScale)||q.mass<=0||q.mass>10000||q.r<=0||q.r>250||!mazeContains(lab.maze,q.x,q.y)))return null;
 const a=v.architect;if(!a||!Number.isInteger(a.phase)||a.phase<0||a.phase>2||![a.hp,a.x,a.y,a.face].every(Number.isFinite)||a.hp<=0||a.hp>Math.ceil([240000,320000,440000][a.phase]*healthScale)||(!lab.maze.open&&a.phase!==0))return null;
 if(v.foods.some(f=>!f||![f.x,f.y,f.mass,f.r,f.hue,f.vx,f.vy,f.pulse,f.wob,f.energyScale,f.born].every(Number.isFinite)||f.mass<=0||f.mass>100000||f.r<0||f.r>200))return null;
 return {seed:v.seed,channelId:v.channelId,...(Number.isSafeInteger(v.dnaEntryNodes)&&v.dnaEntryNodes>=0&&v.dnaEntryNodes<=1000000?{dnaEntryNodes:v.dnaEntryNodes}:{}),defeated:[...v.defeated],visited:[...v.visited],claimed:[...v.claimed],tiles:[...new Set(v.tiles)],residents:v.residents.map(q=>({...q})),architect:{...a},foods:v.foods.map(q=>({...q}))};
}
export function restoreMazeProgress(lab,v){
 for(const id of v.defeated)recordResident(lab,id);openMazeGate(lab);
 for(const r of lab.rooms){r.visited=r.id===0||v.visited.includes(r.id);r.claimed=v.claimed.includes(r.id);}
 lab.visitedTiles=new Set(v.tiles.filter(k=>lab.maze.set.has(k)));lab.discovered=lab.rooms.filter(r=>r.visited&&(r.type==="secret"||r.type==="resident"&&r.reward)).length;
}
export function restoreMazeInhabitants(lab,critters,v){
 const out=critters.filter(e=>e.residentId==null||!lab.defeated.has(e.residentId));
 for(const e of out){
  if(e.architect){const a=v.architect;Object.assign(e,lab.maze.open?mazePoint(lab.maze,a.x,a.y,e.r+8):lab.rooms[lab.boss].center,{labPhase:a.phase,maxHp:e.phaseHp[a.phase],hp:a.hp,face:a.face,mechanic:"Architect · Phase "+["I","II","III"][a.phase]});}
  else if(e.residentId!=null){const a=v.residents.find(q=>q.id===e.residentId);if(a)Object.assign(e,{...mazePoint(lab.maze,a.x,a.y,a.r+8),hp:a.hp,maxHp:a.maxHp,mass:a.mass,r:a.r,face:a.face,residentId:a.id});}
 }
 return out;
}
// A recessed passage cut into the wall, with layered muscular tissue.
export function drawChannelMouth(c,m,t,hue,label){
 c.save();c.globalCompositeOperation="source-over";c.translate(m.wallX,m.wallY);c.rotate(Math.atan2(m.ny,m.nx));const w=m.width;
 c.beginPath();c.moveTo(-155,-w*.83);c.bezierCurveTo(-30,-w*.95,95,-w*1.1,230,-w*.77);c.lineTo(230,w*.77);c.bezierCurveTo(95,w*1.1,-30,w*.95,-155,w*.83);c.quadraticCurveTo(-210,0,-155,-w*.83);c.fillStyle="#0d2026";c.fill();c.strokeStyle="hsl("+hue+" 35% 37%)";c.lineWidth=13;c.stroke();
 for(let i=0;i<7;i++){const x=-130+i*55,k=1+.035*Math.sin(t*2-i);c.beginPath();c.ellipse(x,0,14,w*.81*k,0,0,Math.PI*2);c.strokeStyle="hsla("+hue+" 50% 65% / "+(.13+i*.025)+")";c.lineWidth=4;c.stroke();}
 c.restore();const p=channelInside(m,180);c.save();c.fillStyle="#b7e6d5";c.font="600 16px system-ui";c.textAlign="center";c.fillText(label,p.x,p.y+25);c.restore();
}
export function channelFlow(q){const u=channelProgress(q).u;return q.toSurface?-u:u;}
export function drawChannelJourney(c,w,h,q,hue,drawBody){
 const v=channelProgress(q),u=channelFlow(q);if(v.cover<=0)return;
 c.save();c.globalAlpha=v.cover;c.globalCompositeOperation="source-over";c.fillStyle="#08171d";c.fillRect(0,0,w,h);
 c.translate(w*.5,h*.5);const length=Math.hypot(w,h),r=Math.min(w,h)*.28;
 for(const side of [-1,1]){
  c.beginPath();c.moveTo(-length,side*length);
  for(let j=0;j<=40;j++){const x=-length+j*length/20,yy=side*(r+Math.sin(x*.013+u*8)*r*.14);c.lineTo(x,yy);}
  c.lineTo(length,side*length);c.closePath();c.fillStyle="hsl("+hue+" 28% 19%)";c.fill();c.strokeStyle="hsla("+hue+" 47% 64% / .5)";c.lineWidth=5;c.stroke();
  for(let j=0;j<15;j++){const x=(((j/15-u*2)%1+1)%1-.5)*length*2,y=side*(r+Math.sin(x*.013+u*8)*r*.14);c.beginPath();c.ellipse(x,y,16,9,.2,0,Math.PI*2);c.fillStyle="hsla("+hue+" 57% 70% / .35)";c.fill();}
 }
 c.restore();c.save();c.globalAlpha=v.cover;c.translate(w*.5,h*.5);drawBody(c);c.restore();
}
