import test from "node:test";
import assert from "node:assert/strict";
import {Game} from "../src/game.js";
import {dnaCost} from "../src/biology.js";
import {newSequence} from "../src/sequence.js";
import {FluxMusic,themeMix} from "../src/audio.js";
import {THEMES} from "../src/themes.js";
function fixture(){
 const offers=[],g=Object.assign(Object.create(Game.prototype),{player:{nodes:0,dnaXP:0,hp:50,maxHp:100,weaponId:"cornu",muts:[],forms:[],componentHistory:[],sequence:newSequence()},running:true,instrumentRun:true,sanctuaryEconomy(){return false;},deferMutations:true,bankedMutationCount:0,time:0,nextMutationAt:0,ui:{evolve(p,t){offers.push({p,t});},hud(){},toast(){}},music:{chime(){}},_hudState(){return{};},_recordDepthNode(){this.recorded=(this.recorded||0)+1;},_burst(){},_checkCollection(){},_syncR(){}});
 return {g,offers};
}
test("legacy compatibility: passive earns full-price credits without opening or granting adaptations",()=>{
 const {g,offers}=fixture();g.player.dnaXP=dnaCost({nodes:0})+dnaCost({nodes:1})+dnaCost({nodes:2});
 assert.equal(g._earnDnaMutation(),true);assert.equal(g.bankedMutationCount,1);assert.equal(g.player.nodes,0);assert.equal(g._nextDnaCost(),dnaCost({nodes:1}));assert.equal(g._earnDnaMutation(),false);
 g.time=3;assert.equal(g._earnDnaMutation(),true);g.time=6;assert.equal(g._earnDnaMutation(),true);
 assert.equal(g.bankedMutationCount,3);assert.equal(g.player.dnaXP,0);assert.equal(offers.length,0);assert.ok(!g.pendingEvolve);
});
test("legacy compatibility: close preserves current choices and spending consumes exactly one credit",()=>{
 const {g,offers}=fixture();g.bankedMutationCount=3;const before=g._nextDnaCost();assert.ok(g.openBankedMutation());const choices=g.pendingChoices;
 assert.ok(g.closeBankedMutation());assert.equal(g.bankedMutationCount,3);assert.ok(!g.pendingEvolve);assert.ok(g.openBankedMutation());assert.equal(g.pendingChoices,choices);
 assert.ok(g.skipMutation());assert.equal(g.bankedMutationCount,2);assert.equal(g.player.nodes,1);assert.equal(g.player.maxHp,110);assert.equal(g.player.hp,65);assert.equal(g.recorded,1);assert.equal(g._nextDnaCost(),before);assert.equal(g.skipMutation(),false);
 assert.ok(g.openBankedMutation());assert.notEqual(g.pendingChoices,choices);
});
test("legacy compatibility: component placements charge only on success, forms retain priority",()=>{
 const {g}=fixture();g.bankedMutationCount=2;g.bankedMutationChoices=[{id:"acid",name:"Venom",component:true}];assert.ok(g.openBankedMutation());const choice=g.pendingChoices[0];
 g.chooseMutation(choice,5);assert.equal(g.bankedMutationCount,2);assert.ok(g.pendingEvolve);
 g.chooseMutation(choice,0);assert.equal(g.bankedMutationCount,1);assert.equal(g.player.nodes,1);assert.equal(g.player.sequence[0].component.venom,1);
 g.formRewardPending=true;assert.equal(g.openBankedMutation(),false);assert.equal(g.bankedMutationCount,1);
});
test("legacy compatibility: automatic remains the default and still opens immediately",()=>{
 const {g,offers}=fixture();g.deferMutations=false;g.player.dnaXP=dnaCost(g.player);
 assert.ok(g._earnDnaMutation());assert.ok(g.pendingEvolve);assert.equal(offers.length,1);assert.equal(g.bankedMutationCount,0);
 assert.ok(g.skipMutation());assert.equal(g.nextMutationAt,3);
});
test("new theme mix emphasizes background while preserving independent pad output and sliders",()=>{
 const m=new FluxMusic(),gain=()=>({gain:{setTargetAtTime(v){this.value=v;}}});
 m.ctx={currentTime:1};m.musicOutput=gain();m.sfxOutput=gain();m.polyPadBus=gain();
 for(const t of THEMES){m.theme=t;const mix=themeMix(t.id);m.setVolumes(.5,.8);assert.equal(m.musicOutput.gain.value,.5*mix.music);assert.equal(m.sfxOutput.gain.value,.8*mix.effects);assert.equal(m.polyPadBus.gain.value,mix.pad);if(t.id!=="original")assert.ok(Math.abs(mix.effects*mix.pad-.38)<1e-9);else assert.equal(mix.pad,1.02);m.setVolumes(0,0);assert.equal(m.musicOutput.gain.value,0);assert.equal(m.sfxOutput.gain.value,0);}
});

test("legacy compatibility: skip restores only 15 HP and caps healing at the new maximum",()=>{const {g}=fixture();g.player.hp=100;g.bankedMutationCount=1;assert.ok(g.openBankedMutation());assert.ok(g.skipMutation());assert.equal(g.player.maxHp,110);assert.equal(g.player.hp,110);assert.equal(g.bankedMutationCount,0);});
