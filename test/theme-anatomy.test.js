import test from "node:test";
import assert from "node:assert/strict";
import {LIVING_THEME_TISSUE,drawLivingThemeTissue,TRAIT_ANATOMY} from "../src/biology.js";
import {newArcoState,arcoGeometry,drawArcoPlayer} from "../src/arco.js";
import {newPolyState,polyPlayerGeometry,drawPolyPlayer,drawPoly} from "../src/polyrhythm.js";
import {newVoxState,voxJawGeometry,drawVoxPlayer} from "../src/vox.js";
import {THEMES} from "../src/themes.js";
function fixture(){
 const geometry=[],styles=[],c={createRadialGradient(){return {addColorStop(i,s){styles.push(s);}};},createLinearGradient(){return {addColorStop(i,s){styles.push(s);}};}};
 for(const k of ["save","restore","translate","rotate","scale","beginPath","closePath","moveTo","lineTo","quadraticCurveTo","bezierCurveTo","arc","ellipse","fill","stroke"])c[k]=(...v)=>{assert.ok(v.every(Number.isFinite));geometry.push([k,...v]);if(k==="stroke"||k==="fill")styles.push(k==="stroke"?c.strokeStyle:c.fillStyle);};
 return {c,geometry,styles};
}
const player=()=>({x:0,y:0,r:20,face:0,forms:[],muts:[],vox:newVoxState()});
test("eleven theme patterns contain distinct bounded anatomy; Pulse stays unornamented",()=>{
 assert.equal(Object.keys(LIVING_THEME_TISSUE).length,11);
 const signatures=new Set();
 for(const t of THEMES){const f=fixture();drawLivingThemeTissue(f.c,t.visual,(u,v)=>{assert.ok(u>=0&&u<=1&&v>=0&&v<=1);return [u,v];});signatures.add(JSON.stringify(f.geometry));if(t.id==="original")assert.equal(f.geometry.length,0);else {assert.ok(f.geometry.length>4);for(const s of f.styles){const a=Number(s.slice(s.lastIndexOf(",")+1,-1));assert.ok(a<=.42&&a>0);}}}
 assert.equal(signatures.size,12);
});
test("all three actual renderers and both egg types change geometry in every theme",()=>{
 const st={count:1,damage:56,reach:650,propagation:1},s=newArcoState();s.wingAmplitude=.19;s.wingPhase=1.2;
 const roles=["arco","polyrhythm","vox","egg","amp"];
 for(const role of roles){const signatures=new Set();for(const t of THEMES){const f=fixture(),p=player();p.vox.jaw=.65;
  if(role==="arco")drawArcoPlayer(f.c,p,s,st,1,t.visual);
  else if(role==="polyrhythm")drawPolyPlayer(f.c,p,st,1,1,.5,t.visual);
  else if(role==="vox")drawVoxPlayer(f.c,p,st,1,t.visual);
  else {const state=newPolyState();if(role==="amp")state.amp={x:0,y:0};else state.turrets=[{x:0,y:0,style:"heavy",stats:st}];drawPoly(f.c,state,1,t.visual);}
  signatures.add(JSON.stringify(f.geometry));
 }assert.equal(signatures.size,12,role+" structural signatures");}
});
test("Vox mapped theme cheeks remain inside the moving jaw at every opening",()=>{
 for(let i=0;i<=20;i++){const jaw=voxJawGeometry(i/20);for(const t of THEMES)for(const side of [-1,1]){const f=fixture();for(const [x0,span] of [[-.36,.63],[.36,.49]])drawLivingThemeTissue(f.c,t.visual,(u,v)=>{const x=x0+span*u,q=jaw.section(x),p=jaw.point(x,.22+.56*v,side);assert.ok(Math.abs(p[1])>=q.inner-1e-9&&Math.abs(p[1])<=q.outer+1e-9);return p;});}}
});
