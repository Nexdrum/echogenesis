import test from "node:test";import assert from "node:assert/strict";
import {generateContinuousMaze,mazeContains,mazeLine,mazePath,mazePoint,recordResident,openMazeGate,exploreMaze,mazeMap,drawMazePath,drawMazeWalls,mazeWallContours,MAZE_CELL,MAZE_ORIGIN} from "../src/continuous-maze.js";
const k=(x,y)=>x+","+y;
function reachable(m){const [a,b]=[Math.floor((m.center.x-MAZE_ORIGIN)/MAZE_CELL),Math.floor((m.center.y-MAZE_ORIGIN)/MAZE_CELL)],q=[[a,b]],seen=new Set([k(a,b)]);for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=x+dx,v=y+dy,z=k(u,v);if(m.set.has(z)&&!seen.has(z)){seen.add(z);q.push([u,v]);}}}return seen;}
test("100 seeded mazes have connected public space and an isolated final lair",()=>{
 for(let seed=0;seed<100;seed++){const l=generateContinuousMaze(seed),m=l.maze,b=l.rooms[l.boss],seen=reachable(m);assert.equal(l.rooms.length,20);assert.equal(l.residents.length,5);assert.equal(seen.size,m.cells.length-4);assert.ok(!seen.has(k(...b.cells[0])));for(const r of l.residents){assert.ok(mazeContains(m,r.x,r.y,100));assert.ok(seen.has(k(...l.rooms[r.region].cells[0])));}
 const gate=m.gate;assert.equal(mazeContains(m,gate.x,gate.y),false);for(const r of l.residents.slice(0,4)){assert.equal(recordResident(l,r.id),true);assert.equal(recordResident(l,r.id),false);assert.equal(openMazeGate(l),false);}recordResident(l,l.residents[4].id);assert.equal(openMazeGate(l),true);assert.equal(openMazeGate(l),false);assert.equal(reachable(m).size,m.cells.length);assert.ok(mazeContains(m,gate.x,gate.y,100));}
});
test("physical passages use shared coordinates and navigation stays inside walls",()=>{
 const l=generateContinuousMaze(17),m=l.maze,p={...m.center};exploreMaze(l,p);const before=mazeMap(l,p);assert.ok(before.tiles.length>0&&before.tiles.length<m.cells.length);const r=l.residents[0],q=mazePath(m,p.x,p.y,r.x,r.y,40);assert.ok(mazeContains(m,q.x,q.y,40));assert.ok(mazeLine(m,p.x,p.y,q.x,q.y,40));const fixed=mazePoint(m,-100,-100,80);assert.ok(mazeContains(m,fixed.x,fixed.y,80));
});
test("maze clip and visible walls draw finite geometry",()=>{
 const l=generateContinuousMaze(8);let d=0,ops=0;const c=new Proxy({save(){d++},restore(){d--}},{get(o,k){return k in o?o[k]:(...args)=>{ops++;assert.ok(args.filter(x=>typeof x==="number").every(Number.isFinite));};}});drawMazePath(c,l.maze);drawMazeWalls(c,l.maze,.2,l.maze.center,600,800,1,170);assert.equal(d,0);assert.ok(ops>0&&ops<5000);
});
test("continuous wall contours cover every edge, and living seals count remaining residents",()=>{for(let seed=0;seed<100;seed++){const l=generateContinuousMaze(seed),m=l.maze;const check=()=>{const p=mazeWallContours(m);assert.equal(p.reduce((n,q)=>n+q.length-1,0),m.edges.length);assert.ok(p.every(q=>q[0].x===q.at(-1).x&&q[0].y===q.at(-1).y));};check();for(let j=0;j<5;j++){recordResident(l,l.residents[j].id);assert.equal(m.remainingSeals,4-j);}assert.ok(openMazeGate(l));check();}});
