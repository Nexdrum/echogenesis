import test from "node:test";
import assert from "node:assert/strict";
import {environmentMode,habitatDepth,wellStrata,drawDepthHabitat,drawGround,drawWellDepth,drawBioluminescence} from "../src/environment.js";
test("environment follows physical depth except explicit debug preview",()=>{
 assert.equal(environmentMode(0,false),"open");assert.equal(environmentMode(6,false),"open");assert.equal(environmentMode(7,false),"seabed");assert.equal(environmentMode(7,true),"labyrinth");assert.equal(environmentMode(0,false,"surface"),"surface");assert.equal(environmentMode(0,false,"invalid"),"open");
});
test("depth layers increase blur and decrease opacity without parallax on solid floors",()=>{
 const a=[0,1,2].map(i=>habitatDepth(i,"open"));assert.ok(a[0].blur<a[1].blur&&a[1].blur<a[2].blur);assert.ok(a[0].layer>a[1].layer&&a[1].layer>a[2].layer);assert.ok(a[0].alpha>a[1].alpha&&a[1].alpha>a[2].alpha);
 for(const mode of ["seabed","labyrinth"])for(let i=0;i<9;i++)assert.equal(habitatDepth(i,mode).layer,1);
});
test("well strata descend inward with camera-relative projection",()=>{
 const a=wellStrata(2600,{x:2300,y:1300},0);assert.equal(a.length,6);
 for(let i=0;i<a.length;i++){assert.ok(a[i].r>0&&a[i].r<1300&&a[i].alpha>0);if(i){assert.ok(a[i].r<a[i-1].r&&a[i].alpha<a[i-1].alpha);}}
 assert.ok(wellStrata(2600,{x:2300,y:1300},6)[0].alpha<a[0].alpha);
});
test("all environment renderers use bounded finite geometry and cached textures",()=>{
 let allocations=0,depth=0,draws=0;const grad={addColorStop(){}};
 const makeContext=()=>new Proxy({save(){depth++;},restore(){depth--;},createLinearGradient(){return grad;},createRadialGradient(){return grad;},createPattern(){return {};},drawImage(){draws++;}},{get(o,k){return k in o?o[k]:(...args)=>{assert.ok(args.filter(v=>typeof v==="number").every(Number.isFinite));};}});
 const previous=globalThis.OffscreenCanvas;
 globalThis.OffscreenCanvas=class {constructor(){allocations++;this.ctx=makeContext();}getContext(){return this.ctx;}};
 try{
 const c=makeContext(),cam={x:2300,y:1300},props=[0,1,2,3,4,5].map(i=>({x:2300+i*16,y:1300+i*8,s:42,angle:i,kind:["rock","coral","grass"][i%3],hue:156,seed:i,layer:1}));
 for(const theme of ["original","metal","jazz","alternative","industrial","primordial","neoclassical","spectral","chiptune","dub","funk","flamenco"]){
 for(const mode of ["surface","open","seabed","labyrinth"]){drawGround(c,cam,500,700,mode,0,theme);drawWellDepth(c,2600,cam,500,700,0,theme,mode);drawDepthHabitat(c,props,1,cam,500,700,.2,theme,0,mode);if(mode==="labyrinth")drawBioluminescence(c,props,cam,500,700,1,.2,theme,0);}
 const before=allocations;drawGround(c,cam,500,700,"labyrinth",0,theme);drawDepthHabitat(c,props,2,cam,500,700,.2,theme,0,"labyrinth");drawBioluminescence(c,props,cam,500,700,2,.2,theme,0);assert.equal(allocations,before);assert.equal(depth,0);
 }
 assert.ok(draws>0);
 }finally{if(previous===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=previous;}
});
