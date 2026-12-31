import test from "node:test";
import assert from "node:assert/strict";
import {instrumentMutationAnatomy,INSTRUMENT_TISSUES,TRAIT_ANATOMY,livingTissueAlpha,drawOrganism,drawCornuApertures} from "../src/biology.js";
import {newArcoState,arcoGeometry,drawArcoPlayer} from "../src/arco.js";
import {polyPlayerGeometry,drawPolyPlayer} from "../src/polyrhythm.js";
import {newVoxState,voxFinGeometry,drawVoxPlayer,voxJawGeometry} from "../src/vox.js";
import {THEMES} from "../src/themes.js";
const muts=(ids,n,superForm=false)=>ids.flatMap(id=>[...Array.from({length:n},()=>({id})),...(superForm?[{id,super:true}]:[])]);
const player=m=>({x:0,y:0,r:20,face:0,forms:[],muts:m,vox:newVoxState()});
test("all passive adaptations have incremental anatomical growth and super maturation",()=>{
 const ids=Object.values(INSTRUMENT_TISSUES).flat();assert.deepEqual([...ids].sort(),Object.keys(TRAIT_ANATOMY).sort());
 for(const [system,list] of Object.entries(INSTRUMENT_TISSUES))for(const id of list){
  let last=0;for(let n=1;n<=10;n++){const q=instrumentMutationAnatomy(player(muts([id],n)))[system];assert.ok(q.growth>last&&q.growth<1);last=q.growth;}
  const q=instrumentMutationAnatomy(player(muts([id],10,true)))[system];assert.ok(q.super&&q.growth>last);
 }
});
test("new anatomy preserves string anchors, bilateral fins and six radial flagella",()=>{
 const base=player([]),up=player(muts(["fins","membrane","damage"],10,true)),s=newArcoState(),a=arcoGeometry(s,0,base),b=arcoGeometry(s,0,up);
 assert.deepEqual(a.strings,b.strings);assert.equal(a.bowHalf,b.bowHalf);assert.ok(b.wings[1][12].x>a.wings[1][12].x);
 const p=polyPlayerGeometry(base),q=polyPlayerGeometry(up);assert.equal(q.flagella.length,6);assert.ok(Math.hypot(q.flagella[0].at(-1).x,q.flagella[0].at(-1).y)>Math.hypot(p.flagella[0].at(-1).x,p.flagella[0].at(-1).y));
 assert.ok(voxFinGeometry(up,1).span>voxFinGeometry(base,1).span);assert.equal(voxFinGeometry(up,1).span,voxFinGeometry(up,-1).span);
});
test("new tissue is visibly drawn from level one to super in every theme",()=>{
 const ids=Object.keys(TRAIT_ANATOMY),st={count:1,damage:56,reach:650,propagation:1},s=newArcoState();
 function render(role,p,theme){const calls=[],c={createRadialGradient(){return {addColorStop(){}};},createLinearGradient(){return {addColorStop(){}};}};for(const k of ["save","restore","translate","rotate","scale","beginPath","closePath","moveTo","lineTo","quadraticCurveTo","bezierCurveTo","arc","ellipse","fill","stroke"]){c[k]=(...a)=>{assert.ok(a.every(Number.isFinite));if(k==="arc"||k==="ellipse")assert.ok(a[2]>=0);calls.push([k,...a,c.lineWidth,c.fillStyle,c.strokeStyle]);};}if(role==="arco")drawArcoPlayer(c,p,s,st,1,theme);else if(role==="vox")drawVoxPlayer(c,p,st,1,theme);else drawPolyPlayer(c,p,st,1,1,.5,theme);return JSON.stringify(calls);}
 for(const t of THEMES)for(const role of ["arco","vox","polyrhythm"]){const fresh=render(role,player([]),t.id),early=render(role,player(muts(ids,1)),t.id),full=render(role,player(muts(ids,10,true)),t.id);assert.notEqual(fresh,early);assert.notEqual(early,full);}
 for(const role of ["arco","vox","polyrhythm"])for(const id of ids){
  const fresh=render(role,player([]),"original"),early=render(role,player(muts([id],1)),"original"),late=render(role,player(muts([id],10)),"original"),superForm=render(role,player(muts([id],10,true)),"original");
  assert.notEqual(fresh,early,role+" "+id+" level one");assert.notEqual(early,late,role+" "+id+" level ten");assert.notEqual(late,superForm,role+" "+id+" super");
 }
});

test("Cornu-like tissue alpha retains faint layers and softens formerly opaque fills",()=>{for(const a of [0,.1,.25,.36,.42])assert.equal(livingTissueAlpha(a),a);assert.ok(livingTissueAlpha(1)<.57);assert.ok(livingTissueAlpha(.86)<.54);});
test("Vox jaw material coordinates track both actual mouth walls at every opening",()=>{
 for(let j=0;j<=20;j++){const jaw=voxJawGeometry(j/20);for(let i=0;i<=80;i++){const x=-.48+1.58*i/80,q=jaw.section(x);assert.ok(q.outer>=q.inner&&q.inner>=0);
 for(const u of [0,.2,.5,.8,1]){const a=jaw.point(x,u),b=jaw.point(x,u,-1);assert.ok(a[1]>=q.inner-1e-9&&a[1]<=q.outer+1e-9);assert.equal(a[0],b[0]);assert.equal(a[1],-b[1]);}}
 assert.ok(Math.abs(jaw.point(1.1,.5)[1]-jaw.wide)<1e-9);}
 assert.ok(voxJawGeometry(1).point(.8,.5)[1]>voxJawGeometry(0).point(.8,.5)[1]);
});
test("fully evolved Vox renders finite tissue through every mouth pose and fin stroke",()=>{
 const p=player(muts(Object.keys(TRAIT_ANATOMY),10,true));p.forms=["carapace","colonial","serpentine","medusoid","raptorial"];p.vox.finDrive=1;
 const c={createLinearGradient(){return {addColorStop(){}};}};for(const k of ["save","restore","translate","rotate","scale","beginPath","closePath","moveTo","lineTo","quadraticCurveTo","bezierCurveTo","arc","ellipse","fill","stroke"])c[k]=(...v)=>assert.ok(v.every(Number.isFinite));
 for(const t of THEMES)for(let i=0;i<=10;i++){p.vox.jaw=i/10;p.vox.finPhase=i*.6;drawVoxPlayer(c,p,{count:9,damage:158,reach:400},i*.1,t.id);}
});

test("Apex forms add actual theme-sensitive anatomy to all four organisms without changing attack geometry",()=>{
 const st={count:1,damage:56,reach:650,propagation:1},s=newArcoState();
 const render=(role,theme,apex)=>{const p={...player([]),kind:"player",weaponId:role,apexSkin:apex,stage:1,mass:28,trail:[],synergies:[],vx:0,vy:0},calls=[];let depth=0;
 const arity={ellipse:7,arc:5,moveTo:2,lineTo:2,quadraticCurveTo:4,bezierCurveTo:6,translate:2,rotate:1,scale:2,rect:4,strokeRect:4,fillRect:4};
 const c=new Proxy({save(){depth++},restore(){depth--},createRadialGradient(){return {addColorStop(){}}},createLinearGradient(){return {addColorStop(){}}}},{get(o,k){return k in o?o[k]:(...args)=>{assert.ok(args.filter(x=>typeof x==="number").every(Number.isFinite));if(arity[k])assert.ok(args.length>=arity[k],role+" "+theme+" "+k+" requires "+arity[k]+" arguments");if(k==="ellipse")assert.ok(args[2]>=0&&args[3]>=0);if(k==="arc")assert.ok(args[2]>=0);calls.push([k,...args,o.strokeStyle,o.fillStyle]);}}});
 if(role==="cornu"){drawOrganism(c,p,1,.3,theme);drawCornuApertures(c,p,1,.3,1,theme);}else if(role==="arco")drawArcoPlayer(c,p,s,st,1,theme);else if(role==="vox")drawVoxPlayer(c,p,st,1,theme);else drawPolyPlayer(c,p,st,1,1,.3,theme);
 assert.equal(depth,0);return calls.length;
 };for(const t of THEMES)for(const role of ["cornu","arco","polyrhythm","vox"])assert.ok(render(role,t.visual,true)>render(role,t.visual,false));
});

test("Apex Arco has a distinct swept wing silhouette but identical bow, strings and rope attachments",()=>{
 const s=newArcoState(),p=player([]),base=arcoGeometry(s,0,p),apex=arcoGeometry(s,0,{...p,apexSkin:true});
 assert.ok(apex.rear>base.rear);assert.ok(Math.max(...apex.wings[1].map(q=>q.x))>Math.max(...base.wings[1].map(q=>q.x)));
 assert.deepEqual(apex.strings,base.strings);assert.deepEqual(apex.stringRibs,base.stringRibs);assert.equal(apex.bowHalf,base.bowHalf);assert.deepEqual(apex.tails,base.tails);
});

test("all organisms preserve body colors under inherited additive blending, in normal and Apex forms",()=>{
 const st={count:1,damage:56,reach:650,propagation:1},s=newArcoState();
 for(const theme of THEMES)for(const role of ["cornu","polyrhythm","arco","vox"])for(const apex of [false,true]){
  const p={...player([]),kind:"player",weaponId:role,apexSkin:apex,stage:1,mass:28,trail:[],synergies:[],vx:0,vy:0},stack=[],modes=[];
  const c=new Proxy({globalCompositeOperation:"lighter",globalAlpha:1,save(){stack.push([this.globalCompositeOperation,this.globalAlpha]);},restore(){[this.globalCompositeOperation,this.globalAlpha]=stack.pop();},fill(){modes.push(this.globalCompositeOperation)},stroke(){modes.push(this.globalCompositeOperation)},fillRect(){modes.push(this.globalCompositeOperation)},strokeRect(){modes.push(this.globalCompositeOperation)},createRadialGradient(){return {addColorStop(){}}},createLinearGradient(){return {addColorStop(){}}}},{get(o,k){return k in o?o[k]:()=>{};}});
  if(role==="cornu"){drawOrganism(c,p,1,.3,theme.visual);drawCornuApertures(c,p,1,.3,1,theme.visual);}else if(role==="arco")drawArcoPlayer(c,p,s,st,1,theme.visual);else if(role==="vox")drawVoxPlayer(c,p,st,1,theme.visual);else drawPolyPlayer(c,p,st,1,1,.3,theme.visual);
  assert.ok(modes.length>0);assert.ok(modes.every(m=>m==="source-over"),role+" "+theme.id+" "+apex+" inherited additive blending");assert.equal(c.globalCompositeOperation,"lighter");assert.equal(stack.length,0);
 }
});
