import test from "node:test";
import assert from "node:assert/strict";
import {WEAPON_PALETTES,initWeaponVisual,advanceWeaponVisual,triggerWeaponVisual,weaponPose,weaponTip,scytheArms,drawWeaponOrgan,drawWeaponSweep,drawOrganism,drawHabitatBoundary,buildHabitat} from "../src/biology.js";
function p(id){return {kind:"player",weaponId:id,x:100,y:100,r:20,aimFace:0,face:0,muts:[],arsenal:{},stage:1,form:"Primitive"};}
test("all six weapon palettes initialize and replacement hue follows the shortest circular path",()=>{for(const id of Object.keys(WEAPON_PALETTES)){const v=p(id);initWeaponVisual(v,true);assert.equal(v.visual.hue,WEAPON_PALETTES[id][0]);}const v=p("rail");initWeaponVisual(v,true);v.weaponId="lance";initWeaponVisual(v);advanceWeaponVisual(v,.3);assert.ok(v.visual.hue<42||v.visual.hue>350);advanceWeaponVisual(v,1);assert.ok(Math.abs(v.visual.hue-42)<.01);});
test("both scythe arms sweep inward from opposite sides, meet at the center, then reopen",()=>{
 const v=p("scythe");initWeaponVisual(v,true);triggerWeaponVisual(v,{interval:.63,reach:135},.6);
 const start=weaponPose(v),arms=scytheArms(start);assert.ok(arms[0].tipY<0&&arms[1].tipY>0);assert.equal(arms[0].tipX,arms[1].tipX);
 advanceWeaponVisual(v,v.visual.duration*.36);const mid=scytheArms(weaponPose(v));assert.ok(Math.abs(mid[0].tipY)<Math.abs(arms[0].tipY));
 advanceWeaponVisual(v,v.visual.duration*.36);const closed=weaponPose(v),end=scytheArms(closed);assert.ok(Math.abs(end[0].tipY)<1e-8&&Math.abs(end[1].tipY)<1e-8);assert.equal(end[0].tipX,end[1].tipX);assert.equal(closed.a,.6);
 advanceWeaponVisual(v,v.visual.duration*.27);assert.ok(scytheArms(weaponPose(v))[1].tipY>0);
});
test("paired sweep trails converge from opposite directions",()=>{
 const arcs=[],ctx={save(){},restore(){},beginPath(){},stroke(){},arc(...args){arcs.push(args);}};
 drawWeaponSweep(ctx,{x:0,y:0,a:.5,r:135,arc:1.25,t:.27*.28,max:.27,hue:166});
 assert.equal(arcs.length,6);assert.ok(arcs[0][3]<.5&&arcs[3][3]>.5);assert.ok(Math.abs(arcs[0][4]-.5)<1e-8&&Math.abs(arcs[3][4]-.5)<1e-8);
});
test("firing recoil, tendril reach, acid contraction and spear thrust are distinct",()=>{for(const id of ["needle","arc","acid","lance","rail"]){const v=p(id);initWeaponVisual(v,true);const idle=weaponPose(v);triggerWeaponVisual(v,{interval:.5,reach:300},0);const fired=weaponPose(v);assert.ok(id==="needle"||id==="rail"?fired.x<idle.x:fired.x>idle.x);const tip=weaponTip(v);assert.ok(Number.isFinite(tip.x)&&Number.isFinite(tip.y));advanceWeaponVisual(v,.5);assert.ok(!weaponPose(v).active);}});
test("all organic render paths run with finite canvas coordinates",()=>{const stack=[];const grad={addColorStop(){}};const ctx=new Proxy({save(){stack.push(1);},restore(){assert.ok(stack.length);stack.pop();},createRadialGradient(...v){assert.ok(v.every(Number.isFinite));return grad;},createLinearGradient(...v){assert.ok(v.every(Number.isFinite));return grad;}},{get(o,k){return k in o?o[k]:(...v)=>{assert.ok(v.filter(n=>typeof n==="number").every(Number.isFinite));};}});for(const id of Object.keys(WEAPON_PALETTES)){const v=p(id);initWeaponVisual(v,true);triggerWeaponVisual(v,{interval:.19,reach:200},.8);for(let j=0;j<8;j++){drawOrganism(ctx,v,j*.05,.5);drawWeaponOrgan(ctx,v,j*.05,.5,true);advanceWeaponVisual(v,.05);}assert.equal(stack.length,0);}drawWeaponSweep(ctx,{x:0,y:0,a:0,r:135,arc:1.25,t:.1,max:.24,dir:-1,hue:166});assert.equal(stack.length,0);});

test("all eight natural boundary themes render and use circular habitat positions",()=>{const grad={addColorStop(){}};let count=0;const ctx=new Proxy({createLinearGradient(){return grad;},createRadialGradient(){return grad;},fill(){count++;}},{get(o,k){return k in o?o[k]:(...v)=>{assert.ok(v.filter(n=>typeof n==="number").every(Number.isFinite));};}});for(let z=0;z<8;z++){const world=2600+z*350;for(const p of buildHabitat(z,world))assert.ok(Math.hypot(p.x-world/2,p.y-world/2)<world/2);drawHabitatBoundary(ctx,z,world,1,{x:world-60,y:world/2},360,780,.5);}assert.ok(count>50);});
