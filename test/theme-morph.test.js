import test from "node:test";import assert from "node:assert/strict";
import {newThemeMorph,requestThemeMorph,advanceThemeMorph,themeLayers,mixHex,mixHue,mixThemeArt,withThemeOpacity,drawThemeLayers,THEME_MORPH_SECONDS} from "../src/theme-morph.js";
const ids=["original","metal","jazz","alternative","industrial","primordial","neoclassical","spectral","chiptune","dub","funk","flamenco"];
test("all 132 directed theme changes complete smoothly and return to one render layer",()=>{
 for(const a of ids)for(const b of ids)if(a!==b){const q=newThemeMorph(a);requestThemeMorph(q,b);assert.equal(themeLayers(q).mix,0);let prev=0;for(let j=0;j<30;j++){advanceThemeMorph(q,.1);const l=themeLayers(q);assert.ok(l.mix>=prev&&l.mix<=1);prev=l.mix;}advanceThemeMorph(q,.01);assert.equal(q.from,b);assert.equal(q.to,b);assert.equal(themeLayers(q).active,false);}
});
test("rapid selections coalesce, and reversing preserves visual weights",()=>{
 const q=newThemeMorph("original");requestThemeMorph(q,"metal");advanceThemeMorph(q,1.1);const before=themeLayers(q).mix;requestThemeMorph(q,"original");assert.ok(Math.abs(themeLayers(q).mix-(1-before))<1e-12);
 for(const id of ids.slice(2))requestThemeMorph(q,id);assert.equal(q.queued,"flamenco");advanceThemeMorph(q,3);assert.equal(q.from,"original");assert.equal(q.to,"flamenco");advanceThemeMorph(q,3);assert.equal(q.from,q.to);assert.equal(q.to,"flamenco");
});
test("palette blends exact endpoint colors and shortest hue path",()=>{
 assert.equal(mixHex("#000000","#ffffff",.5),"#808080");assert.equal(mixHue(350,10,.5),0);const a={sky:["#000000","#123456","#ffffff"],mote:"#000000",gate:"#ffffff"},b={sky:["#ffffff","#654321","#000000"],mote:"#ffffff",gate:"#000000"};assert.equal(mixThemeArt(a,b,0),a);assert.equal(mixThemeArt(a,b,1),b);assert.equal(mixThemeArt(a,b,.5).mote,"#808080");
});
test("layer opacity respects absolute assignments, native receiver and save/restore",()=>{
 const stack=[],seen=[],c={globalAlpha:.8,save(){stack.push(this.globalAlpha);},restore(){this.globalAlpha=stack.pop();},stroke(){assert.equal(this,c);seen.push(this.globalAlpha);}};
 withThemeOpacity(c,.25,p=>{p.globalAlpha=1;p.stroke();p.save();p.globalAlpha=.5;p.stroke();p.restore();p.globalAlpha*=.5;p.stroke();});
 assert.deepEqual(seen,[.2,.1,.1]);assert.equal(c.globalAlpha,.8);assert.equal(stack.length,0);
 let calls=[];drawThemeLayers(c,{from:"original",to:"metal",mix:.25},(p,v)=>{p.globalAlpha=1;calls.push([v,c.globalAlpha]);});assert.deepEqual(calls,[["original",.6000000000000001],["metal",.2]]);assert.equal(c.globalAlpha,.8);
 calls=[];drawThemeLayers(c,{from:"metal",to:"metal",mix:1},(p,v)=>calls.push(v));assert.deepEqual(calls,["metal"]);
});
