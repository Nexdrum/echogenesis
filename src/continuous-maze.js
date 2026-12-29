// One continuous tile-union maze. Regions are landmarks, never separate worlds.
export const MAZE_CELL=520,MAZE_ORIGIN=520,MAZE_WORLD=9360;
const D=[[1,0],[-1,0],[0,1],[0,-1]],key=(x,y)=>x+","+y,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
const center=(x,y)=>({x:MAZE_ORIGIN+(x+.5)*MAZE_CELL,y:MAZE_ORIGIN+(y+.5)*MAZE_CELL});
const tile=(x,y)=>[Math.floor((x-MAZE_ORIGIN)/MAZE_CELL),Math.floor((y-MAZE_ORIGIN)/MAZE_CELL)];
function rngOf(seed){let n=seed>>>0;return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
function rebuild(m){
 m.cells=[...m.tiles.values()].filter(q=>m.open||!q.gate).map(q=>[q.x,q.y]);m.set=new Set(m.cells.map(q=>key(...q)));m.edges=[];m.edgeIndex=new Map();m.nav=null;m.wallContours=null;
 for(const [x,y] of m.cells)for(const [dx,dy] of D)if(!m.set.has(key(x+dx,y+dy))){
  const p=center(x,y),mx=p.x+dx*MAZE_CELL/2,my=p.y+dy*MAZE_CELL/2,e={x1:mx-dy*MAZE_CELL/2,y1:my+dx*MAZE_CELL/2,x2:mx+dy*MAZE_CELL/2,y2:my-dx*MAZE_CELL/2,nx:dx,ny:dy};
  m.edges.push(e);const k=key(x,y);if(!m.edgeIndex.has(k))m.edgeIndex.set(k,[]);m.edgeIndex.get(k).push(e);
 }m.boundary=m.edges;
}
export function generateContinuousMaze(seed=Date.now()){
 const rng=rngOf(seed),regions=[],grid=new Map(),tiles=new Map(),links=[];
 const add=(x,y,region,gate=false)=>tiles.set(key(x,y),{x,y,region,gate});
 const make=(x,y,depth)=>{const r={id:regions.length,x,y,depth,center:{x:MAZE_ORIGIN+(x*3+1)*MAZE_CELL,y:MAZE_ORIGIN+(y*3+1)*MAZE_CELL},cells:[],links:[],visited:false,cleared:false,claimed:false,type:"combat",theme:Math.floor(rng()*3)};regions.push(r);grid.set(key(x,y),r);for(let j=0;j<2;j++)for(let i=0;i<2;i++){const q=[x*3+i,y*3+j];r.cells.push(q);add(...q,r.id);}return r;};
 const start=make(0,0,0),stack=[start];
 while(stack.length){const r=stack[stack.length-1],options=D.map(([dx,dy])=>[r.x+dx,r.y+dy]).filter(([x,y])=>x>=0&&x<5&&y>=0&&y<4&&!grid.has(key(x,y)));if(!options.length){stack.pop();continue;}const [x,y]=options[Math.floor(rng()*options.length)],n=make(x,y,r.depth+1);r.links.push(n.id);n.links.push(r.id);links.push([r.id,n.id]);stack.push(n);}
 const boss=regions.filter(r=>r.links.length===1&&r!==start).sort((a,b)=>b.depth-a.depth)[0];boss.type="boss";start.type="entrance";start.visited=true;start.cleared=true;
 let gate=null;
 for(const [a,b] of links){const r=regions[a],q=regions[b],dx=q.x-r.x,dy=q.y-r.y;const x=dx?Math.min(r.x,q.x)*3+2:r.x*3+Math.floor(rng()*2),y=dy?Math.min(r.y,q.y)*3+2:r.y*3+Math.floor(rng()*2),locked=r===boss||q===boss;add(x,y,r===boss?q.id:r.id,locked);if(locked)gate={...center(x,y),xTile:x,yTile:y,nx:dx,ny:dy};}
 const candidates=regions.filter(r=>r!==start&&r!==boss).sort((a,b)=>a.depth-b.depth);
 const residents=[];for(let i=0;i<5;i++){const r=candidates.splice(Math.floor((i+.5)*candidates.length/(5-i)),1)[0]||candidates.pop();r.type="resident";r.resident=i;residents.push({id:i,region:r.id,kind:["prism","gravity","pressuretank","sporebastion","broodmass"][i],...r.center});if(i<2)r.reward=residents[i].kind;}
 const spare=regions.filter(r=>r.type==="combat");for(let i=0;i<3;i++){const r=spare.splice(Math.floor(rng()*spare.length),1)[0];r.type=i<2?"heal":"secret";if(i===2)r.reward="cache";}
 const maze={continuous:true,seed:seed>>>0,tiles,gate,open:false,center:start.center,theme:0,depth:6,links:[],regions,world:MAZE_WORLD};rebuild(maze);
 return {continuous:true,seed:seed>>>0,maze,rooms:regions,current:0,boss:boss.id,residents,defeated:new Set(),visitedTiles:new Set(),cleared:0,discovered:0,finished:false,spawnClock:0,transition:0};
}
export function openMazeGate(lab){if(lab.maze.open||lab.defeated.size<lab.residents.length)return false;lab.maze.open=true;rebuild(lab.maze);return true;}
export function recordResident(lab,id){if(!lab.residents.some(r=>r.id===id)||lab.defeated.has(id))return false;lab.defeated.add(id);lab.cleared=lab.defeated.size;lab.maze.remainingSeals=lab.residents.length-lab.defeated.size;const r=lab.rooms[lab.residents.find(r=>r.id===id).region];r.cleared=true;return true;}
export function mazeContains(m,x,y,margin=0){
 const [i,j]=tile(x,y);if(!m.set.has(key(i,j)))return false;if(margin<=0)return true;
 for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(const e of m.edgeIndex.get(key(a,b))||[]){const dx=e.x2-e.x1,dy=e.y2-e.y1,u=clamp(((x-e.x1)*dx+(y-e.y1)*dy)/(dx*dx+dy*dy),0,1);if((x-e.x1-u*dx)**2+(y-e.y1-u*dy)**2<(margin-1e-6)**2)return false;}return true;
}
export function mazePoint(m,x,y,margin=0){
 if(mazeContains(m,x,y,margin))return {x,y};
 const [i,j]=tile(x,y),pad=Math.min(MAZE_CELL*.49,margin+.1);let best=m.center,dist=Infinity;
 const test=(xx,yy)=>{const d=(x-xx)**2+(y-yy)**2;if(d<dist&&mazeContains(m,xx,yy,margin)){best={x:xx,y:yy};dist=d;}};
 for(let ring=0;ring<18;ring++){for(let a=i-ring;a<=i+ring;a++)for(let b=j-ring;b<=j+ring;b++){if(Math.max(Math.abs(a-i),Math.abs(b-j))!==ring||!m.set.has(key(a,b)))continue;const x0=MAZE_ORIGIN+a*MAZE_CELL,y0=MAZE_ORIGIN+b*MAZE_CELL;
  test(clamp(x,x0+(m.set.has(key(a-1,b))?0:pad),x0+MAZE_CELL-(m.set.has(key(a+1,b))?.01:pad)),clamp(y,y0+(m.set.has(key(a,b-1))?0:pad),y0+MAZE_CELL-(m.set.has(key(a,b+1))?.01:pad)));
  test(clamp(x,x0+pad,x0+MAZE_CELL-pad),clamp(y,y0+pad,y0+MAZE_CELL-pad));}if(dist<Infinity&&ring>=1)break;}return best;
}
export function mazeLine(m,x,y,xx,yy,margin=0){const n=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)/24));for(let i=0;i<=n;i++){const u=i/n;if(!mazeContains(m,x+(xx-x)*u,y+(yy-y)*u,margin))return false;}return true;}
export function mazePath(m,x,y,tx,ty,margin=35){
 if(mazeLine(m,x,y,tx,ty,margin))return {x:tx,y:ty};
 const start=tile(x,y),end=tile(tx,ty),ek=key(...end),sk=key(...start);
 if(m.nav?.target!==ek){const next=new Map(),q=[end];next.set(ek,null);for(let i=0;i<q.length;i++){const [a,b]=q[i];for(const [dx,dy] of D){const v=[a+dx,b+dy],k=key(...v);if(m.set.has(k)&&!next.has(k)){next.set(k,[a,b]);q.push(v);}}}m.nav={target:ek,next};}
 const v=m.nav.next.get(sk),p=v?center(...v):center(...start);return mazeLine(m,x,y,p.x,p.y,margin)?p:center(...start);
}
export function localMazeRegion(lab,p){const k=lab.maze.tiles.get(key(...tile(p.x,p.y)));return lab.rooms[k?.region??lab.current]||lab.rooms[0];}
export function exploreMaze(lab,p){const r=localMazeRegion(lab,p);lab.current=r.id;if(!r.visited){r.visited=true;if(r.type==="secret"||r.type==="resident"&&r.reward)lab.discovered++;}const [x,y]=tile(p.x,p.y);for(let a=x-1;a<=x+1;a++)for(let b=y-1;b<=y+1;b++)if(lab.maze.set.has(key(a,b))&&mazeLine(lab.maze,p.x,p.y,...Object.values(center(a,b))))lab.visitedTiles.add(key(a,b));return r;}
export function mazeMap(lab,p){return {continuous:true,rooms:[],tiles:[...lab.visitedTiles].map(k=>k.split(",").map(Number)),player:tile(p.x,p.y),residents:lab.residents.filter(r=>lab.rooms[r.region].visited&&!lab.defeated.has(r.id)).map(r=>tile(r.x,r.y)),gate:lab.maze.gate?tile(lab.maze.gate.x,lab.maze.gate.y):null,open:lab.maze.open};}
export function drawMazePath(c,m){c.beginPath();for(const [x,y] of m.cells)c.rect(MAZE_ORIGIN+x*MAZE_CELL,MAZE_ORIGIN+y*MAZE_CELL,MAZE_CELL,MAZE_CELL);}
// Continuous contours avoid overlapping caps and seams between adjacent tiles.
export function mazeWallContours(m){
 if(m.wallContours)return m.wallContours;
 const starts=new Map(),used=new Set(),out=[],key=(x,y)=>x+","+y;
 for(const e of m.edges){const k=key(e.x1,e.y1),list=starts.get(k)||[];list.push(e);starts.set(k,list);}
 for(const edge of m.edges){if(used.has(edge))continue;const path=[{x:edge.x1,y:edge.y1}];let e=edge;while(e&&!used.has(e)){used.add(e);path.push({x:e.x2,y:e.y2});const candidates=(starts.get(key(e.x2,e.y2))||[]).filter(q=>!used.has(q));e=candidates.find(q=>q.nx===e.nx&&q.ny===e.ny)||candidates[0];}out.push(path);}
 return m.wallContours=out;
}
export function drawMazeWalls(c,m,beat,cam,w,h,t,hue){
 c.save();c.globalCompositeOperation="source-over";c.lineCap="round";c.lineJoin="round";
 const visible=(x,y,pad=MAZE_CELL)=>Math.abs(x-cam.x)<=w*.5+pad&&Math.abs(y-cam.y)<=h*.5+pad;
 // Batched, joined membrane strokes. Offscreen edges are omitted with generous padding.
 const trace=()=>{c.beginPath();for(const points of mazeWallContours(m)){let drawing=false;for(let j=1;j<points.length;j++){const a=points[j-1],b=points[j];if(!visible((a.x+b.x)*.5,(a.y+b.y)*.5)){drawing=false;continue;}if(!drawing)c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);drawing=true;}}};
 trace();c.strokeStyle="#090f16";c.lineWidth=64;c.stroke();c.strokeStyle="hsl("+hue+" 24% 14%)";c.lineWidth=37;c.stroke();c.strokeStyle="hsla("+hue+" 35% 32% / .60)";c.lineWidth=7;c.stroke();
 // Low-profile membrane lobes and sparse bioluminescent capillaries.
 for(const e of m.edges){const x=(e.x1+e.x2)*.5,y=(e.y1+e.y2)*.5;if(!visible(x,y))continue;
  for(let j=0;j<8;j++){const u=(j+.5)/8,xx=e.x1+(e.x2-e.x1)*u,yy=e.y1+(e.y2-e.y1)*u;if(!visible(xx,yy,70))continue;
   const wave=Math.sin(j*2.1+x*.017+y*.021),a=Math.atan2(e.y2-e.y1,e.x2-e.x1);
   c.fillStyle="hsl("+hue+" 23% "+(17+wave*3)+"%)";c.beginPath();c.ellipse(xx+e.nx*12,yy+e.ny*12,22+wave*3,9,a,0,TAU);c.fill();
   if(j%2===0){c.strokeStyle="hsla("+(hue+40)+" 65% 66% / "+(.24+.18*beat)+")";c.lineWidth=1.5;c.beginPath();c.moveTo(xx-e.nx*11,yy-e.ny*11);c.quadraticCurveTo(xx-e.nx*22+Math.cos(a)*8,yy-e.ny*22+Math.sin(a)*8,xx-e.nx*25,yy-e.ny*25);c.stroke();c.fillStyle="hsla("+(hue+40)+" 75% 76% / .68)";c.beginPath();c.arc(xx-e.nx*25,yy-e.ny*25,2.6,0,TAU);c.fill();}
  }
 }
 const g=m.gate;if(g&&!m.open&&visible(g.x,g.y,MAZE_CELL)){c.save();c.translate(g.x,g.y);c.rotate(Math.atan2(g.ny,g.nx));c.fillStyle="#1b1221";c.strokeStyle="#785b80";c.lineWidth=4;c.beginPath();c.ellipse(0,0,224,228,0,0,TAU);c.fill();c.stroke();for(let j=-4;j<=4;j++){c.beginPath();c.moveTo(-163,j*44);c.quadraticCurveTo(0,-j*18,163,j*44);c.stroke();}
  const remaining=m.remainingSeals??5;
  for(let j=0;j<5;j++){const y=(j-2)*66,live=j<remaining,glow=.73+.17*Math.sin(t*2+j);c.beginPath();c.ellipse(0,y,19,23,0,0,TAU);c.fillStyle=live?"hsla(283 72% 64% / "+glow+")":"rgba(12,16,24,.8)";c.fill();c.strokeStyle=live?"#d9b2f2":"#554362";c.lineWidth=2;c.stroke();}
  c.restore();}
 c.restore();
}
