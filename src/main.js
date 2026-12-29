import {rehearsalDestination} from "./sanctuary-rehearsal.js";
import {readPendingHatch,writePendingHatch,clearPendingHatch} from "./rebirth.js";
import {readExpedition,writeExpedition,clearExpedition} from "./expedition-save.js";
import {newChamberState,chamberInterface} from "./sanctuary-ui.js";
import {NURSERY_STORAGE,nurseryDraftKey,captureNurseryDraft,restoreNurseryDraft} from "./nursery.js";
import {DEBUG_BANK,DEBUG_ENEMIES,isolatedDebugStorage,enterDebugProfile} from "./debug-arena.js";
import {normalizePadLayout} from "./polyrhythm.js";
import {ARCO_PAD_IDS,normalizeArcoLayout,loadArcoLayout,saveArcoLayout} from "./arco.js";
/* FLUX wiring — menus, HUD, input, music visualizer. */
import { FluxMusic, ZONE_SCORES } from "./audio.js";
import {INSTRUMENTS,COMPONENTS,sequenceCapacity,sequencePositions,selectSequencePattern,syncSequenceUnlocks,initializeSequence,canEnableSequenceNote,toggleSequenceNote,describeComponent,swapNotes,SEQUENCE_PITCH_CHOICES,sequencePitchSlot,sequenceDegree} from "./sequence.js";
import { Game, WEAPONS, startingWeapons, DEPTH_SPECIES } from "./game.js";
import { MetaProgress, hardModeUnlocked, instrumentUnlocked, META_CATALOG, SLOT_ACHIEVEMENTS, parseBackup, weaponSlotCapacity, MAX_WEAPON_SLOTS } from "./meta.js";
import { TwinStickControls, bindChoiceButton } from "./input.js";
import { GameOptions, THEMES, resolveTheme } from "./themes.js";
import { MODULATION_LABELS } from "./theme-modulation.js";
import {mountMenuThemes,syncMenuTheme} from "./menu-theme.js";
import {startStudioIntro,playStudioCue,stopStudioCue} from "./studio.js";

const $ = (id) => document.getElementById(id);
const canvas = $("gameCanvas");
const music = new FluxMusic();
let storage=null;try{storage=isolatedDebugStorage(window.localStorage);}catch{}const meta=new MetaProgress(storage);const options=new GameOptions(storage);

let chamberState=newChamberState();
let nurseryDrafts={};try{const v=JSON.parse(storage?.getItem(NURSERY_STORAGE)||"{}");if(v&&typeof v==="object"&&!Array.isArray(v))nurseryDrafts=v;}catch{}
let selectedInstrument="cornu";try{const id=storage?.getItem("echogenesis.nursery-instrument.v1");if(instrumentUnlocked(id,meta.profile))selectedInstrument=id;}catch{}let hardSelected=false;let arcoLayouts=loadArcoLayout(storage);let padLayouts;try{padLayouts=normalizePadLayout(JSON.parse(storage?.getItem("echogenesis.pads.v1")||"null"));}catch{padLayouts=normalizePadLayout(null);}let lastHud = 0, lastInventory="",lastLoadout="",replacement=null;
const ui = {
  runtimeError(message){const el=$("runtimeError");el.hidden=!message;el.textContent=message?"Arco · "+message:"";},
  runtimePause(){$("pauseOverlay").hidden=false;$("pauseBtn").textContent="▶ resume";resetSteering();},
  hud(s) {
    syncBiologicalUI();
    const now = performance.now();
    if (now - lastHud < 90) return;
    lastHud = now;
    $("depthName").textContent = s.zoneName;
    $("labMap").hidden=!s.labyrinth;if(s.labyrinth)renderLabMap(s.labyrinth.map);
    $("depthSub").textContent = s.zoneSub;
    $("dnaBar").style.width = `${Math.round(s.dna * 100)}%`;
    $("scoreEl").textContent = s.score.toLocaleString();
    $("comboEl").textContent = s.combo >= 2 ? `♪ x${s.combo} MELODY` : "";
    $("mutEl").textContent = s.form+" · Gen "+s.generation+" · "+s.synergyNames;$("mutEl").title=s.form+" · "+s.synergyNames;
    $("evoStatus").textContent = "DNA "+s.mutationLevel+" · "+Math.floor(s.dnaXP)+"/"+s.dnaNeeded;
    $("growthStatus").textContent=s.labyrinth?"RESIDENTS "+s.labyrinth.cleared+"/"+s.labyrinth.total:"GROW "+s.stage+"/"+s.stages;
    // stage pips grow with the expanded evolution track
    const pips = $("stagePips");pips.hidden=!!s.labyrinth;
    if (pips.children.length !== s.stages) {
      pips.innerHTML = "";
      for (let i = 0; i < s.stages; i++) pips.appendChild(document.createElement("i"));
    }
    [...pips.children].forEach((el, i) => el.classList.toggle("on", i < s.stage));
    // depth pressure readout
    const mm = Math.floor(s.depthTime / 60), ss = Math.floor(s.depthTime % 60).toString().padStart(2, "0");
    $("pressLv").textContent = s.labyrinth?(s.labyrinth.locked?s.labyrinth.remaining+" RESIDENTS":"LAIR OPEN"):s.debug?"DEBUG":s.tutorial?"PRACTICE":s.overpressure>0?`CRITICAL ${mm}:${ss}`:s.pressure > 0 ? `P ${s.pressure}/${s.maxPressure} · ${mm}:${ss}` : `P 0 · ${mm}:${ss}`;
    $("pressBar").style.width = `${s.labyrinth?(s.labyrinth.locked?100:0):Math.min(100, (s.pressure / s.maxPressure) * 100)}%`;
    $("pressBar").classList.toggle("hot", s.pressure >= 3);
    $("keyEl").textContent = `♪ ${s.key}`;
    $("wpnEl").textContent=s.weapon;renderWeaponSlots(s.weaponSlots);
    $("healthBar").style.width=(100*s.hp/s.maxHp)+"%";
    $("healthText").textContent="HP "+Math.ceil(s.hp)+"/"+s.maxHp;
    $("objective").textContent=s.descending?(s.travelKind==="ascent"?"ASCENDING THROUGH THE WELL":s.travelKind==="labyrinth"?"ENTERING THE LABYRINTH":"DESCENDING THROUGH THE WELL"):s.postAscension?"ASCENSION · CHOOSE A PASSAGE":s.labyrinth?s.labyrinth.objective:s.bossName?(s.bossMechanic||s.bossName):s.gateReady?"DIVE OPEN":s.formRewardPending?"Claim form":s.debug?"SANDBOX · Pause for controls":"Grow → guardian";
    $("bossWrap").hidden=!s.bossName;
    $("bossBar").style.width=(s.bossName?100*s.bossHp/s.bossMaxHp:0)+"%";$("bossBar").hidden=s.bossPhase!==null&&s.bossPhase!==undefined;const phases=$("bossPhases");phases.hidden=!$("bossBar").hidden;if(!phases.hidden){[...phases.children].forEach((bar,i)=>{bar.classList.toggle("active",i===s.bossPhase);bar.firstElementChild.style.width=(i<s.bossPhase?0:i===s.bossPhase?100*s.bossHp/s.bossMaxHp:100)+"%";});$("bossPhaseLabel").textContent="ARCHITECT · "+["I","II","III"][s.bossPhase]+" · "+Math.ceil(s.bossHp).toLocaleString()+" / "+s.bossMaxHp.toLocaleString();}else $("bossPhaseLabel").textContent="";
    $("nutrition").textContent="Food energy ×"+s.energyMul.toFixed(2);
    const key=s.mutationIcons.map(x=>x.id+":"+x.level+":"+x.super).join("|");
    if(key!==lastInventory){lastInventory=key;const strip=$("mutationStrip");strip.replaceChildren();strip.hidden=!s.mutationIcons.length;for(const item of s.mutationIcons){const chip=document.createElement("span");chip.className="mutation-chip"+(item.super?" super-chip":"");chip.title=item.name+" Lv "+item.level+" — "+item.desc;chip.setAttribute("aria-label",item.name+" level "+item.level);const icon=document.createElement("span"),level=document.createElement("b");icon.textContent=item.glyph;level.textContent=item.super?'★':item.level;chip.append(icon,level);strip.append(chip);}}
  },
  toast(html) {
    const t = $("toast");
    t.innerHTML = html;
    t.classList.add("show");
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove("show"), 3200);
  },
  hurt() {
    const f = $("hurtFlash");
    f.style.transition = "none"; f.style.opacity = "1";
    requestAnimationFrame(() => { f.style.transition = "opacity .5s"; f.style.opacity = "0"; });
  },
  tutorial(s){$("tutorialBeat").hidden=true;$("tutorialGuide").hidden=false;$("tutorialStep").textContent=`TUTORIAL ${s.step} / ${s.total}`;$("tutorialTitle").textContent=s.title;$("tutorialBody").textContent=s.body;},
  tutorialBeat(step){const el=$("tutorialBeat");el.hidden=false;el.textContent="Beat "+(Math.floor(step/4)+1)+[""," e"," &"," a"][step%4];el.classList.toggle("practice-accent",step===8);},
  tutorialComplete(){resetSteering();$("tutorialGuide").hidden=true;$("tutorialCompleteOverlay").hidden=false;},
  evolve(picks, type="mutation") {
    suspendMutationControls();music.setBossTell(0);if(game.tutorial)$("tutorialGuide").hidden=true;
    replacement=null;$("replacementActions").hidden=true;$("evolveCards").classList.remove("replacement-grid");$("evoHeading").textContent=type==="form"?"Metamorphosis":type==="secret"?"Discovered organ":"New adaptation";
    $("evoPrompt").textContent=type==="form"?"Guardian defeated! Grow another major body adaptation. All earlier anatomy and bonuses remain.":game.tutorial?"Choose a passive or attack component. Components are placed on sequence notes and can fuse. Ten levels plus another duplicate grant a super passive.":type==="secret"?"This component is permanently unlocked. Place it in your sequence or leave it.":game.instrumentRun?"Choose a passive adaptation or an attack component.":"Choose a passive adaptation or acquire a weapon.";
    const ov = $("evolveOverlay"), box = $("evolveCards");
    box.innerHTML = "";
    picks.forEach((m) => {
      const d = document.createElement("button");
      d.className = "mut-card"+(m.super?" super-card":"");
      d.innerHTML = `<div class="glyph${m.id==="resonator"?" resonator-icon":""}">${m.glyph}</div><h4>${m.name}</h4>${m.form?`<small>ANATOMY TIER ${m.level||1} · STACKS</small>`:`<small>${m.component?"ATTACK COMPONENT":m.weapon?(game.needsReplacement(m.id)?"CHOOSE SLOT TO REPLACE":"WEAPON ORGAN"):m.super?"✦ SUPER EVOLUTION":"Level "+m.level+"/10"}</small>`}<p>${m.desc}</p>`;
      bindChoiceButton(d,()=>{if(replacement||!game.pendingEvolve||!game.pendingChoices?.includes(m))return;if(m.component){openSequence(m,type);return;}if(m.weapon&&game.needsReplacement(m.id)){showReplacement(m,type);return;}game.chooseMutation(m);finishChoice();});
      box.appendChild(d);
    });
    $("skipMutationBtn").hidden=type==="form";$("skipMutationBtn").textContent=type==="secret"?"Leave organ · keep loadout":"Skip · +10 max HP · Restore 15 HP";
    $("evolveSequence").hidden=!game.instrumentRun;
    $("deferMutationBtn").hidden=!game.bankedMutationOpen;$("bankedMutationLabel").hidden=!game.bankedMutationOpen;$("bankedMutationLabel").textContent=game.bankedMutationOpen?(game.bankedMutationCount+" saved upgrade"+(game.bankedMutationCount===1?"":"s")):"";
    ov.hidden = false;ov.querySelector(".panel").scrollTop=0;
  },
  metaChanged(){refreshMeta();},
  slotUnlocked(name,n){const el=$("slotNotice");el.textContent="✦ "+name+" · Achievement earned!"+(instrumentUnlocked("vox",meta.profile)?" · Vox unlocked":"");el.hidden=false;clearTimeout(el._h);el._h=setTimeout(()=>el.hidden=true,4500);},
  over(score, maxCombo, zone,superDNA=0,labyrinth=false) {
    $("weaponSlots").hidden=true;resetSteering();
    $("finalScore").textContent = score.toLocaleString();
    $("finalStats").textContent = `Max melody x${maxCombo} · ${labyrinth?"Labyrinth expedition ended":"reached depth "+(zone+1)+" of "+ZONE_SCORES.length} · +${superDNA} Super DNA`;
    $("overOverlay").hidden = false;
  },
  win(score,stats) {
    resetSteering();$("winOverlay").hidden=true;
    ui.toast("<b>ASCENSION COMPLETE</b> · "+(stats.labyrinthEligible?"Swim through the breached wall or ascend through the vortex.":"Ascend through the vortex · future victories open the Labyrinth."));
  },
  exitDepths(){returnToMenu();},
  sanctuaryCheckpoint(){return game.nursery&&!game.descent&&!game.over?writeExpedition(storage,game):false;},
  expeditionLost(p){if(p){writePendingHatch(storage,p.weaponId);ui.saveNurseryDraft(p);selectedInstrument=p.weaponId;try{storage?.setItem("echogenesis.nursery-instrument.v1",selectedInstrument);}catch{}}clearExpedition(storage);},
  rebirthStarted(id){selectedInstrument=id;chamberState=newChamberState();resetSteering();stopSequencePreview();sequenceEdit=null;bankedUpgradeSession=false;for(const name of ["overOverlay","pauseOverlay","evolveOverlay","sequenceOverlay","winOverlay","labWinOverlay","labMap","weaponSlots","slotNotice"])$(name).hidden=true;setNurseryUI(true);},
  rebirthFinished(){if(clearExpedition(storage))clearPendingHatch(storage);ui.saveNurseryDraft(game.player);},
  returnToNursery(transit){returnToMenu(transit);},
  saveNurseryDraft(p){if(game.expeditionReturn)return false;const d=captureNurseryDraft(p);if(!d)return false;nurseryDrafts[nurseryDraftKey(p)]=d;try{if(!storage)return false;storage.setItem(NURSERY_STORAGE,JSON.stringify(nurseryDrafts));return true;}catch{return false;}},
  loadNurseryDraft(p){restoreNurseryDraft(p,meta.profile,nurseryDrafts[nurseryDraftKey(p)]);},
  nurserySelected(id){selectedInstrument=id;try{storage?.setItem("echogenesis.nursery-instrument.v1",id);}catch{}resetSteering();updateNurseryLabel();},
  nurseryTheme(id){const preview=!!music.sequencePreview;stopSequencePreview();options.update({theme:id});applyOptions();game.nurseryChangeTheme(id);if(preview&&game.sanctuaryActive==="music")music.startSequencePreview(game.player,meta.profile);resetSteering();updateNurseryLabel();},
  nurserySequence(index){openSequence();if(sequenceEdit){sequenceEdit.index=index;drawSequenceEditor();}},
  sanctuaryModel(room){const destination=rehearsalDestination(game.expeditionReturn),score=music.sanctuaryScore(destination);return chamberInterface(room,game.player,meta.profile,chamberState,{...options.values,muted:music.muted,rehearsalLabel:destination.label+" · "+score.bpm+" BPM",scale:score.scale,preview:!!music.sequencePreview,playhead:music.sequencePreview?music.sequencePreviewIndex():null,layouts:{pads:padLayouts,arco:arcoLayouts},evolutionStock:room.id==="evolution"?game.evolutionStock(chamberState.evolutionTab==="form"?"form":"passive"):[],attackStock:room.id==="music"&&chamberState.musicTab==="attack"?game.evolutionStock("component"):[],mutationCredits:game.bankedMutationCount,formCredits:game.formCredits,expedition:game.expeditionReturn});},
  sanctuaryRoomChanged(id,previous){if(previous==="music"){stopSequencePreview();music.setSanctuaryRehearsal(null);chamberState.move=null;ui.saveNurseryDraft(game.player);}if(id==="music"){music.setSanctuaryRehearsal(rehearsalDestination(game.expeditionReturn));chamberState.note=0;chamberState.bar=0;}chamberState.status="";chamberState.backupPending=null;chamberState.musicTab="themes";chamberState.attackPage=0;chamberState.attackItem=null;chamberState.finishConfirm=false;},
  sanctuaryInteract(item,point){handleSanctuaryInteraction(item,point);if(game.expeditionReturn)saveSanctuaryCheckpoint();},
  nurseryTutorial(){$("nurseryTutorial").click();},
  nurseryDepart(){stopSequencePreview();if(game.nursery&&game.sanctuaryActive==="music")music.setSanctuaryRehearsal(null);resetSteering();$("nurseryBar").hidden=true;},
  nurseryEnteredDepth(){setNurseryUI(false);lastLoadout="";},
  nurseryTravelDone(){resetSteering();},
  nurseryArrived(){setNurseryUI(true);resetSteering();},
  labyrinthWin(stats){clearExpedition(storage);$("weaponSlots").hidden=true;resetSteering();$("labWinStats").textContent=stats.rooms+" residents defeated · "+stats.discoveries+" hidden passages · "+stats.superDNA+" Super DNA this run"+(game.hard?(game.mode==="arco"?" · Arco conquered!":" · Pulsus conquered!"):"");$("labWinOverlay").hidden=false;$("labWinOverlay").querySelector(".panel").scrollTop=0;playStudioCue(music,"credits");},
};

const game = new Game(canvas, music, ui, meta);
let bankedUpgradeSession=false,restoreDebugProfile=null;
function leaveDebugProfile(){if(restoreDebugProfile){restoreDebugProfile();restoreDebugProfile=null;}game.debug=null;}
function applyOptions(){
 const theme=resolveTheme(options.values.theme);
 document.documentElement.dataset.theme=theme.visual;
 game.setVisualTheme(theme);game.deferMutations=options.values.upgradeMode==="passive";music.setTheme(theme.id);if(game.debug)game.debugSoundtrack();
 music.setVolumes(options.values.musicVolume,options.values.sfxVolume);
 syncMenuTheme(document,theme);
}
mountMenuThemes(document,THEMES,id=>{const saved=options.update({theme:id});applyOptions();const status=$("menuThemeStatus");status.hidden=saved;status.textContent=saved?"":"Theme could not be saved on this device.";});
applyOptions();
function biologicalCampaign(){return !!(game.running&&!game.nursery&&!game.tutorial&&!game.debug&&game.instrumentRun);}
function syncBiologicalUI(){document.documentElement.classList.toggle("biological-active",biologicalCampaign());}
function renderWeaponSlots(slots){
 if(game.nursery||game.descent||biologicalCampaign()){$("weaponSlots").hidden=true;return;}
 if(game.instrumentRun){const strip=$("weaponSlots"),count=game.bankedMutationCount||0;strip.hidden=!game.running||game.over||game.won||game.pendingEvolve;const key="sequence:"+sequencePositions(meta.profile).length+":"+count;if(lastLoadout!==key){lastLoadout=key;strip.style.setProperty("--slot-columns",count?2:1);const btn=document.createElement("button");btn.className="weapon-slot";btn.textContent="♫";btn.title="Edit sequence";btn.setAttribute("aria-label","Edit sequence");bindChoiceButton(btn,()=>{if(canPlay())openSequence();});strip.replaceChildren(btn);
  if(count){const upgrade=document.createElement("button"),badge=document.createElement("span");upgrade.className="weapon-slot upgrade-slot";upgrade.textContent="✦";badge.className="upgrade-count";badge.textContent=String(count);upgrade.append(badge);upgrade.title=count+" saved upgrades";upgrade.setAttribute("aria-label","Open "+count+" saved upgrades");bindChoiceButton(upgrade,()=>{if(canPlay()){bankedUpgradeSession=true;if(!game.openBankedMutation())bankedUpgradeSession=false;}});strip.append(upgrade);}
 }return;}
 if(!Array.isArray(slots))return;const strip=$("weaponSlots"),key=slots.map(w=>w?w.id+":"+w.active:"empty").join("|");strip.hidden=!game.running||!!game.tutorial||game.hard||game.over||(game.won&&!game.postAscension);
 if(key===lastLoadout)return;lastLoadout=key;strip.style.setProperty("--slot-columns",Math.max(1,Math.min(7,slots.length)));strip.replaceChildren();
 slots.forEach((w,i)=>{const btn=document.createElement("button");btn.className="weapon-slot"+(w?.active?" equipped":"")+(w?"":" empty");btn.textContent=w?.glyph||"+";btn.title=w?.name||"Empty weapon slot";btn.setAttribute("aria-label",w?(w.active?"Equipped ":"Equip ")+w.name:"Empty weapon slot "+(i+1));btn.setAttribute("aria-pressed",String(!!w?.active));if(w){btn.style.setProperty("--weapon-hue",w.hue);if(w.id==="resonator")btn.classList.add("resonator-icon");}btn.disabled=!w;bindChoiceButton(btn,()=>{if(game.switchWeapon(i)){lastLoadout="";renderWeaponSlots(game._hudState().weaponSlots);}});strip.append(btn);});
}
function finishChoice(){if(!game.pendingEvolve){if(bankedUpgradeSession&&game.openBankedMutation())return;bankedUpgradeSession=false;replacement=null;$("evolveOverlay").hidden=true;$("replacementActions").hidden=true;$("evolveCards").classList.remove("replacement-grid");resumeMutationControls();if(game.tutorial)$("tutorialGuide").hidden=false;lastLoadout="";renderWeaponSlots(game._hudState().weaponSlots);}}
function showReplacement(m,type){
 replacement={m,type,index:null};
 $("evoHeading").textContent="Replace a weapon";
 $("evoPrompt").textContent="All "+game.loadout().length+" slots are full. Select a stored weapon to remove, then confirm "+m.name+". Your mutations stay.";
 const box=$("evolveCards");box.replaceChildren();box.classList.add("replacement-grid");
 const confirm=$("replacementConfirm");confirm.disabled=true;confirm.textContent="Select a slot";
 game.loadout().forEach((id,i)=>{const w=WEAPONS.find(w=>w.id===id),btn=document.createElement("button");btn.className="mut-card replacement-slot";btn.type="button";btn.setAttribute("aria-pressed","false");
 btn.innerHTML='<div class="glyph'+(w.id==="resonator"?" resonator-icon":"")+'" style="color:hsl('+w.hue+' 75% 75%)">'+w.glyph+'</div><h4>'+w.name+'</h4><small>Slot '+(i+1)+(id===game.player.weaponId?" · EQUIPPED":"")+'</small>';
 bindChoiceButton(btn,()=>{if(replacement?.m!==m||!game.pendingEvolve)return;replacement.index=i;for(const [j,el] of [...box.children].entries()){el.classList.toggle("selected",j===i);el.setAttribute("aria-pressed",String(j===i));}confirm.disabled=false;confirm.textContent="Replace "+w.name;});box.append(btn);});
 $("skipMutationBtn").hidden=true;$("replacementActions").hidden=false;$("evolveOverlay").querySelector(".panel").scrollTop=0;
}
bindChoiceButton($("replacementBack"),()=>{if(replacement&&game.pendingEvolve){const type=replacement.type;replacement=null;ui.evolve(game.pendingChoices,type);}});
bindChoiceButton($("replacementConfirm"),()=>{const q=replacement;if(!q||!Number.isInteger(q.index)||!game.pendingEvolve||!game.pendingChoices?.includes(q.m))return;game.chooseMutation(q.m,q.index);finishChoice();});
window.__game = game; window.__music = music;
game.resize();
addEventListener("resize", () => game.resize());

// music -> visuals
const dots = [...document.querySelectorAll("#beatDots i")];
music.onBeat = (step) => {
  const i = step % 8;
  dots.forEach((d, k) => d.classList.toggle("hit", k === i));
  // The simulation reads the actual scheduled kick timestamp from the audio clock.
};
music.onPluck = (label) => {
  const trail = $("noteTrail");
  const b = document.createElement("b");
  b.textContent = label.replace("-1", "");
  trail.prepend(b);
  while (trail.children.length > 7) trail.lastChild.remove();
};

// Floating sticks: left movement, right aim/fire, independent pointer capture.
const canPlay=()=>game.running&&!game.channelTravel&&!game.hatch&&!game.deathTransition&&!game.nurseryEditing&&!game.descent&&!game.paused&&!game.pendingEvolve&&!game.over&&(!game.won||game.postAscension);
const controls=new TwinStickControls({
 move(x,y){game.setMoveVector(x,y);music.setMoveMod(x,y,Math.hypot(x,y)>.01);},
 stopMove(){game.releaseSteering();music.setMoveMod(0,0,false);},
 beginAim(at){game.beginAim(at);},aim(x,y){game.setAim(x,y);if(!game.pendingEvolve&&game.player?.weaponId!=="vox")music.setAimMod(x,y,Math.hypot(x,y)>.01);},stopAim(commit){game.releaseAim(commit);music.setAimMod(0,0,false);}
});
function resetSteering(hard=true){game.releaseArcoStrings();music.clearPolyDrums?.();const ids=[controls.moveStick?.id,controls.aimStick?.id];controls.reset();for(const id of ids){if(id!==undefined){try{if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}catch{}}}game.releaseSteering(hard);game.releaseAim();}
// Keep the captured right pointer through the overlay, but stop combat audio.
function suspendMutationControls(){
 if(!controls.aimStick||!game.suspendMutationAim()){resetSteering(false);return;}
 const moveId=controls.moveStick?.id;controls.reset(true);if(moveId!==undefined){try{if(canvas.hasPointerCapture(moveId))canvas.releasePointerCapture(moveId);}catch{}}game.releaseSteering(false);music.setAimMod(0,0,false);
}
function resumeMutationControls(){
 if(controls.aimStick&&game.resumeMutationAim()){const s=controls.aimStick;music.setAimMod(s.dx,s.dy,Math.hypot(s.dx,s.dy)>.01);return;}
 resetSteering(false);
}
function renderSticks(){
 const arco=canPlay()&&!game.nursery&&game.player?.weaponId==="arco"&&!game.won; $("arcoPads").hidden=!arco;for(let i=0;i<3;i++){const b=$("arcoPad"+i),held=arco&&!!game.arco?.held[i];b.classList.toggle("held",held);b.classList.toggle("sounding",arco&&(held&&!!game.arco?.sounding[i]||game.arco?.pluckFlash[i]>0));b.setAttribute("aria-pressed",String(held));if(arco)positionPad(b,ARCO_PAD_IDS[i],arcoLayouts[innerWidth>innerHeight?"landscape":"portrait"],innerWidth,innerHeight);}

 const show=canPlay()&&!game.nursery&&game.player?.weaponId==="polyrhythm";for(const pad of ["kick","snare"]){const el=$(pad+"Pad");el.hidden=!show;if(show)positionPad(el,pad,padLayouts[innerWidth>innerHeight?"landscape":"portrait"],innerWidth,innerHeight);}
 for(const [id,s] of [["moveStick",controls.moveStick],["aimStick",controls.aimStick]]){const el=$(id);el.hidden=!s||!game.running||game.paused||game.pendingEvolve||game.over||(game.won&&!game.postAscension);if(s){el.style.left=s.x+"px";el.style.top=s.y+"px";el.firstElementChild.style.transform="translate("+s.dx*38+"px,"+s.dy*38+"px)";}}
 if(!$("sequenceOverlay").hidden)updateSequencePlayhead();
 requestAnimationFrame(renderSticks);
}
renderSticks();
let bodyTap=null,lastBodyTap=-1000,lastBodyRun=null;
canvas.addEventListener("pointerdown",e=>{if(!canPlay())return;e.preventDefault();if(game.nursery&&game.nurseryTouch(e.clientX,e.clientY))return;
 if(lastBodyRun!==game._runId){lastBodyRun=game._runId;lastBodyTap=-1000;bodyTap=null;}
 const p=game.player,q=game._screenToWorld(e.clientX,e.clientY);
 if(biologicalCampaign()&&!controls.moveStick&&!controls.aimStick&&Math.hypot(q.x-p.x,q.y-p.y)<Math.max(p.r,18))bodyTap={id:e.pointerId,x:e.clientX,y:e.clientY,at:e.timeStamp};else{bodyTap=null;lastBodyTap=-1000;}
 controls.down(e.pointerId,e.clientX,e.clientY,e.timeStamp,game.nursery||["polyrhythm","arco"].includes(game.player?.weaponId));try{canvas.setPointerCapture(e.pointerId);}catch{}});
canvas.addEventListener("pointermove",e=>{if(bodyTap?.id===e.pointerId&&Math.hypot(e.clientX-bodyTap.x,e.clientY-bodyTap.y)>12){bodyTap=null;lastBodyTap=-1000;}if(canPlay()||(game.pendingEvolve&&game.mutationAimSuspended&&controls.aimStick?.id===e.pointerId))controls.move(e.pointerId,e.clientX,e.clientY);},{passive:true});
for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,e=>{const tap=bodyTap?.id===e.pointerId?bodyTap:null;if(tap)bodyTap=null;controls.up(e.pointerId,event==="pointerup"&&canPlay());if(!tap)return;if(event!=="pointerup"||!canPlay()||e.timeStamp-tap.at>230||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>12){lastBodyTap=-1000;return;}if(e.timeStamp-lastBodyTap<330){lastBodyTap=-1000;togglePause();}else lastBodyTap=e.timeStamp;});
addEventListener("blur",()=>resetSteering());
// Block multi-finger browser zoom while allowing normal one-finger menu scrolling.
document.addEventListener("touchmove",e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault();},{passive:false});
document.addEventListener("gesturestart",e=>{if(e.cancelable)e.preventDefault();},{passive:false});
addEventListener("orientationchange",()=>resetSteering(false));
addEventListener("keydown",e=>{game.keys[e.key.toLowerCase()]=true;if(!e.target?.matches?.("input,textarea,select,button")){if(e.key.toLowerCase()==="m")toggleMute();if(e.key.toLowerCase()==="p")togglePause();}});
addEventListener("keyup",e=>{game.keys[e.key.toLowerCase()]=false;});
addEventListener("contextmenu",e=>{if(game.running)e.preventDefault();});
function toggleMute() {
  music.ensure();
  const m = music.toggleMute();
  $("muteBtn").textContent = m ? "🔇 muted" : "🔊 audio";
  $("muteBtn").setAttribute("aria-label",m?"Unmute all audio":"Mute all audio");
  if (!m) ui.toast("Everyday-shooter rule: <b>eating = guitar</b>. Feast to build the track.");
}
function togglePause() {
  if(!$("sequenceOverlay").hidden||game.descent||game.channelTravel)return;
  if(game.nursery){resetSteering();stopSequencePreview();return;}
  if (!game.running || game.over || (game.won&&!game.postAscension) || game.pendingEvolve) return;
  game.paused = !game.paused;resetSteering();music.setBossTell(0);
  $("pauseOverlay").hidden = !game.paused;$("pauseSequence").hidden=!game.instrumentRun||biologicalCampaign();$("pauseBanked").hidden=!game.bankedMutationCount||biologicalCampaign();$("pauseBanked").textContent="Spend "+(game.bankedMutationCount||0)+" saved DNA upgrades";$("pauseMap").hidden=!game.labyrinth;if(game.paused&&game.labyrinth)renderLabMap(game._hudState().labyrinth.map,$("pauseMap"));
  $("pauseBtn").textContent = game.paused ? "▶ resume" : "⏸ pause";if(game.paused&&game.debug)syncDebugControls();
}

function renderLabMap(map,cv=$("labMap")){
 const ctx=cv.getContext("2d");ctx.clearRect(0,0,cv.width,cv.height);if(map.continuous){const s=Math.min((cv.width-8)/15,(cv.height-8)/12),x=4,y=4;for(const [i,j] of map.tiles){ctx.fillStyle="#548f89";ctx.fillRect(x+i*s,y+j*s,s+.2,s+.2);}for(const [i,j] of map.residents){ctx.fillStyle="#efb0da";ctx.fillRect(x+i*s+s*.25,y+j*s+s*.25,s*.5,s*.5);}for(const [i,j] of map.channels||[]){ctx.strokeStyle="#e5fbd3";ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(x+(i+.5)*s,y+(j+.5)*s,s*.34,0,Math.PI*2);ctx.stroke();}if(map.gate){const [i,j]=map.gate;ctx.fillStyle=map.open?"#9aefc1":"#e9a366";ctx.fillRect(x+i*s,y+j*s,s,s);}const [i,j]=map.player;ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(x+(i+.5)*s,y+(j+.5)*s,Math.max(2,s*.28),0,Math.PI*2);ctx.fill();return;}if(!map.rooms.length)return;
 const minX=Math.min(...map.rooms.map(r=>r.x)),maxX=Math.max(...map.rooms.map(r=>r.x)),minY=Math.min(...map.rooms.map(r=>r.y)),maxY=Math.max(...map.rooms.map(r=>r.y)),s=Math.min(34,(cv.width-8)/Math.max(1,maxX-minX+1),(cv.height-8)/Math.max(1,maxY-minY+1)),cell=s*.25;
 const center=r=>[cv.width/2+(r.x-(minX+maxX)/2)*s,cv.height/2+(r.y-(minY+maxY)/2)*s];
 const local=(r,x,y)=>{const [cx,cy]=center(r),xs=r.cells.map(c=>c[0]),ys=r.cells.map(c=>c[1]);return [cx+(x-(Math.min(...xs)+Math.max(...xs)+1)/2)*cell,cy+(y-(Math.min(...ys)+Math.max(...ys)+1)/2)*cell];};
 ctx.strokeStyle="#8199a7";ctx.lineWidth=Math.max(1,s*.045);
 for(const [a,b] of map.links){const u=map.rooms.find(r=>r.id===a),v=map.rooms.find(r=>r.id===b),e=u?.exits.find(l=>l.to===b),q=v?.exits.find(l=>l.to===a);if(u&&v&&e&&q){ctx.beginPath();ctx.moveTo(...local(u,e.x,e.y));ctx.lineTo(...local(v,q.x,q.y));ctx.stroke();}}
 for(const r of map.rooms){ctx.fillStyle=r.id===map.current?"#d8fff1":r.visited?(r.cleared?"#68bdac":"#e78295"):"#405466";for(const [i,j] of r.cells){const [x,y]=local(r,i,j);ctx.fillRect(x,y,cell+.2,cell+.2);}
 for(const e of r.exits){const [x,y]=local(r,e.x,e.y);ctx.strokeStyle=r.cleared?"#e7ffd4":"#f3b47c";ctx.lineWidth=Math.max(1.2,cell*.20);ctx.beginPath();ctx.moveTo(x-e.ny*cell*.24,y+e.nx*cell*.24);ctx.lineTo(x+e.ny*cell*.24,y-e.nx*cell*.24);ctx.stroke();}
 if(r.type==="secret"||r.type==="boss"){const [x,y]=center(r);ctx.fillStyle=r.type==="secret"?"#ffd479":"#ff7189";ctx.beginPath();ctx.arc(x,y,Math.max(1.2,cell*.2),0,Math.PI*2);ctx.fill();}}
}
function refreshMeta(){
 const p=meta.profile;$("hardPlayBtn").hidden=true;$("arcoPlayBtn").hidden=true;$("padLayoutSection").hidden=!instrumentUnlocked("polyrhythm",p);$("arcoLayoutSection").hidden=!instrumentUnlocked("arco",p);$("slotHeading").textContent="Achievements · "+p.achievements.length+"/"+SLOT_ACHIEVEMENTS.length+" · "+(instrumentUnlocked("vox",p)?"Vox unlocked":"Unlock Vox");const achievements=$("slotAchievements");achievements.replaceChildren();for(const a of SLOT_ACHIEVEMENTS){const row=document.createElement("div");row.className="slot-achievement"+(p.achievements.includes(a.id)?" earned":"");const label=document.createElement("strong");label.textContent=(p.achievements.includes(a.id)?"✓ ":"◇ ")+a.name;const desc=document.createElement("small");desc.textContent=a.desc;row.append(label,desc);achievements.append(row);}$("metaBalance").textContent=p.superDNA+" Super DNA · "+p.wins+" victories · "+p.labyrinthWins+" Labyrinth victories";$("menuMeta").textContent=p.superDNA+" Super DNA · "+p.wins+" victories";
 $("metaStatus").textContent=meta.saved?"Unlocks are saved on this device.": "Storage unavailable — progress may not persist.";
 const box=$("metaCards");box.replaceChildren();
 for(const item of META_CATALOG){if(item.hardReward||item.retired)continue;const part=COMPONENTS.find(c=>c.id===item.id),unlocked=item.kind==="character"?instrumentUnlocked(item.id.slice(10),p):p.unlocked.includes(item.id),card=document.createElement("div");card.className="meta-card";const title=document.createElement("strong");title.textContent=part?part.name+" · component":item.name;if(item.id==="resonator"){const icon=document.createElement("span");icon.className="resonator-icon resonator-shop-icon";icon.textContent="✺";title.prepend(icon);}const desc=document.createElement("p");desc.textContent=part?.desc||item.desc;const btn=document.createElement("button");btn.className="ghost-btn";const prerequisite=item.requires&&!p.unlocked.includes(item.requires);btn.textContent=unlocked?"Unlocked":item.secret?"Hidden in Labyrinth":prerequisite?"20 Super DNA · Requires Sequencer Expansion":item.cost+" Super DNA";btn.disabled=unlocked||item.secret||prerequisite||p.superDNA<item.cost;btn.onclick=()=>{if(meta.purchase(item.id))refreshMeta();else{$("metaStatus").textContent="Unable to save this unlock. Your Super DNA was not spent.";}};card.append(title,desc,btn);box.append(card);}
}
function openMeta(){if(game.nursery){game.paused=true;resetSteering();}refreshMeta();$("menuOverlay").hidden=true;$("metaOverlay").hidden=false;}
function refreshOptions(){
 refreshPadEditor();refreshArcoEditor();
 const mod=MODULATION_LABELS[options.values.theme];$("themeModHint").textContent="Left stick ↕ "+mod.move+" · Right stick ↔ "+mod.aim;
 $("audioDiagnostic").textContent="Audio timing (session): "+(music.audioLateRecoveries||0)+" late scheduler recoveries · worst "+(music.audioWorstLateMs||0)+" ms";
 $("upgradeMode").value=options.values.upgradeMode;
 for(const key of ["musicVolume","sfxVolume"]){const value=Math.round(options.values[key]*100);$(key).value=value;$(key+"Value").textContent=value+"%";}
}
for(const key of ["musicVolume","sfxVolume"]){
 $(key).addEventListener("input",()=>{const value=Number($(key).value);const saved=options.update({[key]:value/100});music.setVolumes(options.values.musicVolume,options.values.sfxVolume);$(key+"Value").textContent=value+"%";$("optionsStatus").textContent=saved?"":"Settings could not be saved on this device.";});
}
$("upgradeMode").onchange=()=>{const saved=options.update({upgradeMode:$("upgradeMode").value});game.deferMutations=options.values.upgradeMode==="passive";$("optionsStatus").textContent=saved?"":"Settings could not be saved on this device.";};
$("optionsBtn").onclick=()=>{if(game.nursery){game.paused=true;resetSteering();}refreshOptions();$("saveStatus").textContent="";$("menuOverlay").hidden=true;$("optionsOverlay").hidden=false;$("optionsOverlay").querySelector(".panel").scrollTop=0;};
$("optionsBack").onclick=()=>{$("optionsOverlay").hidden=true;if(game.nursery){game.paused=false;game._refreshNurseryResidents();if(!instrumentUnlocked(game.player.weaponId,meta.profile))game._selectNurseryInstrument("cornu");updateNurseryLabel();}else $("menuOverlay").hidden=false;refreshMeta();};
let practiceSelection=false;
function showStartingWeapons(tutorial=false){
 practiceSelection=tutorial;const panel=$("startingWeaponOverlay");panel.querySelector("h1").textContent=tutorial?"Choose your tutorial":"Choose your instrument";panel.querySelector("p").textContent=tutorial?"Practice with a living instrument and learn its attacks, sequence, DNA adaptations and guardian battle. Practice does not earn permanent rewards.":"Choose a living instrument. Each evolves through attack components and guardian metamorphoses.";$("startingWeaponRandom").textContent=tutorial?"Practice Cornu":"Play Cornu";
 resetSteering();game.running=false;setNurseryUI(false);music.setMenu();
 for(const id of ["menuOverlay","overOverlay","tutorialCompleteOverlay","winOverlay","labWinOverlay","pauseOverlay","metaOverlay","optionsOverlay"])$(id).hidden=true;
 const box=$("startingWeaponChoices");box.replaceChildren();
 for(const w of INSTRUMENTS){
  if(w.secret&&!instrumentUnlocked(w.id,meta.profile))continue;
  const btn=document.createElement("button");btn.type="button";btn.className="start-weapon";btn.style.setProperty("--weapon-hue",w.hue);
  const icon=document.createElement("span");icon.className="start-weapon-glyph"+(w.id==="resonator"?" resonator-icon":"");icon.textContent=w.glyph;
  const label=document.createElement("span"),name=document.createElement("strong"),desc=document.createElement("small");name.textContent=w.name;desc.textContent=w.desc;label.append(name,desc);btn.append(icon,label);btn.disabled=!instrumentUnlocked(w.id,meta.profile);if(btn.disabled)desc.textContent+=" · Complete all achievements";btn.onclick=()=>{selectedInstrument=w.id;beginGame(tutorial,w.id,true);};box.append(btn);
 }
 $("startingWeaponOverlay").hidden=false;$("startingWeaponOverlay").querySelector(".panel").scrollTop=0;
}
$("startingWeaponRandom").onclick=()=>{selectedInstrument="cornu";beginGame(practiceSelection,"cornu",true);};
$("startingWeaponBack").onclick=()=>{$("startingWeaponOverlay").hidden=true;returnToMenu();};
function beginGame(tutorial=false,initialWeapon=null,confirmed=false,debug=false) {
  tutorial=tutorial===true;
  if(!confirmed){showStartingWeapons(tutorial);return;}
  $("startingWeaponOverlay").hidden=true;setNurseryUI(false);
  resetSteering();
  lastInventory="";lastLoadout="";$("slotNotice").hidden=true;$("mutationStrip").replaceChildren();$("mutationStrip").hidden=true;
  music.ensure();
  if (music.ctx.state === "suspended") music.ctx.resume();
  $("menuOverlay").hidden = true;$("metaOverlay").hidden=true;$("optionsOverlay").hidden=true;$("tutorialGuide").hidden=true;$("tutorialCompleteOverlay").hidden=true;
  $("overOverlay").hidden = true;
  $("winOverlay").hidden = true;$("labWinOverlay").hidden=true;$("labMap").hidden=true;
  $("pauseOverlay").hidden = true;
  game.paused = false;
  replacement=null;$("replacementActions").hidden=true;$("evolveOverlay").hidden=true; $("pauseBtn").textContent="⏸ pause";
  bankedUpgradeSession=false;leaveDebugProfile();if(debug)restoreDebugProfile=enterDebugProfile(meta);game.start(0,tutorial,initialWeapon||selectedInstrument,false,debug);if(!tutorial&&!debug)ui.loadNurseryDraft(game.player);syncBiologicalUI();$("debugPauseControls").hidden=!debug;renderWeaponSlots(game._hudState().weaponSlots);
  if(!tutorial)ui.toast(game.player.weaponId==="vox"?"Swim to aim · hold right stick to sing · up/down opens mouth · left/right shapes vowel":game.player.weaponId==="arco"?"Swim and hold to bow · tap at rest or when the bow runs out":game.player.weaponId==="polyrhythm"?"Swim anywhere · tap Kick and Snare to grow colonies":"Left stick: swim · Right stick: aim and attack");
}

bindChoiceButton($("skipMutationBtn"),()=>{if(game.pendingSecret?game.declineSecret():game.skipMutation())finishChoice();});
bindChoiceButton($("deferMutationBtn"),()=>{if(game.closeBankedMutation()){bankedUpgradeSession=false;finishChoice();}});
$("playBtn").onclick=()=>{hardSelected=false;beginGame(false);};
$("hardPlayBtn").onclick=()=>{if(hardModeUnlocked(meta.profile)){hardSelected=true;beginGame(false);}};
$("arcoPlayBtn").onclick=()=>{if(hardModeUnlocked(meta.profile)){hardSelected="arco";beginGame(false);}};
$("retryBtn").onclick=()=>beginGame(false,selectedInstrument,true,!!game.debug);

$("tutorialBtn").onclick=()=>{hardSelected=false;beginGame(true);};
$("tutorialStartBtn").onclick=()=>beginGame(false);
$("tutorialMenuBtn").onclick=returnToMenu;
$("tutorialAgainBtn").onclick=()=>showStartingWeapons(true);
$("muteBtn").onclick = toggleMute;
$("pauseBtn").onclick = togglePause;
$("resumeBtn").onclick = togglePause;
function returnToMenu(transit=null){if(transit?.travelKind!=="ascent")transit=null;if(game.nursery&&game.player)ui.saveNurseryDraft(game.player);leaveDebugProfile();$("debugPauseControls").hidden=true;stopStudioCue(music);bankedUpgradeSession=false;stopSequencePreview();sequenceEdit=null;$("startingWeaponOverlay").hidden=true;$("sequenceOverlay").hidden=true;$("tutorialBeat").hidden=true;replacement=null;$("replacementActions").hidden=true;$("weaponSlots").hidden=true;$("slotNotice").hidden=true;$("evolveOverlay").hidden=true;game.running=false;game.tutorial=null;game.labyrinth=null;game.postAscension=false;music.setMenu();resetSteering();music.setBoss(false);$("pauseOverlay").hidden=true;$("tutorialGuide").hidden=true;$("tutorialCompleteOverlay").hidden=true;$("winOverlay").hidden=true;$("labWinOverlay").hidden=true;$("labMap").hidden=true;$("overOverlay").hidden=true;$("metaOverlay").hidden=true;$("optionsOverlay").hidden=true;$("menuOverlay").hidden=true;refreshMeta();enterNursery(transit);}
$("quitBtn").onclick=()=>{if(game.nursery)saveSanctuaryCheckpoint();returnToMenu();};
$("labWinMenuBtn").onclick=returnToMenu;
$("exportSave").onclick=()=>{const el=$("saveText");el.value=meta.exportBackup();el.focus();el.select();$("saveStatus").textContent="Copy this text and store it privately."};
$("importSave").onclick=()=>{const value=$("saveText").value.trim();if(!value){$("saveStatus").textContent="Paste a save first.";return;}if(!window.confirm("Replace current Super DNA, unlocks and victory records with this backup?"))return;if(meta.importBackup(value)){refreshMeta();$("saveStatus").textContent="Progression restored and saved.";}else $("saveStatus").textContent="Invalid or unsupported backup, or storage unavailable. Current progression was not replaced.";};
$("metaBtn").onclick=openMeta;$("metaBack").onclick=()=>{$("metaOverlay").hidden=true;if(game.nursery&&game.running){game.paused=false;game._refreshNurseryResidents();if(!instrumentUnlocked(game.player.weaponId,meta.profile))game._selectNurseryInstrument("cornu");updateNurseryLabel();}else returnToMenu();};$("overMenuBtn").onclick=returnToMenu;refreshMeta();

document.addEventListener("visibilitychange", () => {
  if(document.hidden){resetSteering();stopSequencePreview();if(game.nursery)saveSanctuaryCheckpoint();}
  if (document.hidden && game.running && !game.nursery && !game.over && !game.paused) togglePause();
});

// WebView allows menu music immediately; ordinary browsers may require first touch.
game.resize();music.setMenu();addEventListener("pointerdown",()=>{if(music.ctx?.state==="suspended")music.ctx.resume().catch(()=>{});},{capture:true});

if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(console.warn);

function positionPad(el,pad,layout,w,h,preview=false){const size=preview?Math.min(layout.size*.62,w*.3,h*.4):Math.min(layout.size,w,h),half=size/2;el.style.width=size+"px";el.style.height=size+"px";el.style.left=Math.max(half,Math.min(w-half,layout[pad].x*w))+"px";el.style.top=Math.max(half,Math.min(h-half,layout[pad].y*h))+"px";el.style.opacity=layout.opacity;}
function savePadLayout(){try{storage?.setItem("echogenesis.pads.v1",JSON.stringify(padLayouts));}catch{$("optionsStatus").textContent="Pad layout could not be saved.";}}
function refreshPadEditor(){const section=$("padLayoutSection");section.hidden=!instrumentUnlocked("polyrhythm",meta.profile);if(section.hidden)return;const orientation=$("padOrientation").value,layout=padLayouts[orientation],preview=$("padPreview");preview.style.aspectRatio=orientation==="portrait"?"9 / 16":"16 / 9";preview.style.maxWidth=orientation==="portrait"?"180px":"100%";$("padSize").value=layout.size;$("padOpacity").value=Math.round(layout.opacity*100);requestAnimationFrame(()=>{const w=preview.clientWidth,h=preview.clientHeight;for(const pad of ["kick","snare"])positionPad($(pad+"Preview"),pad,layout,w,h,true);});}
for(const pad of ["kick","snare"]){
 const live=$(pad+"Pad"),preview=$(pad+"Preview");
 live.addEventListener("pointerdown",e=>{if(!canPlay()||game.player.weaponId!=="polyrhythm")return;e.preventDefault();e.stopPropagation();if(music.ctx?.state==="suspended")music.ctx.resume().catch(()=>{});game.drumTap(pad,e.timeStamp);live.classList.add("struck");setTimeout(()=>live.classList.remove("struck"),100);});
 live.addEventListener("click",e=>{if(e.detail===0&&canPlay()&&game.player.weaponId==="polyrhythm")game.drumTap(pad,performance.now());});
 preview.addEventListener("pointerdown",e=>{e.preventDefault();preview.setPointerCapture(e.pointerId);});
 preview.addEventListener("pointermove",e=>{if(!preview.hasPointerCapture(e.pointerId))return;const box=$("padPreview").getBoundingClientRect(),layout=padLayouts[$("padOrientation").value];layout[pad]={x:Math.max(0,Math.min(1,(e.clientX-box.left)/box.width)),y:Math.max(0,Math.min(1,(e.clientY-box.top)/box.height))};positionPad(preview,pad,layout,box.width,box.height,true);});
 preview.addEventListener("pointerup",savePadLayout);preview.addEventListener("pointercancel",savePadLayout);
}
$("padOrientation").onchange=refreshPadEditor;
$("padSize").oninput=()=>{padLayouts[$("padOrientation").value].size=Number($("padSize").value);savePadLayout();refreshPadEditor();};
$("padOpacity").oninput=()=>{padLayouts[$("padOrientation").value].opacity=Number($("padOpacity").value)/100;savePadLayout();refreshPadEditor();};
$("padReset").onclick=()=>{const o=$("padOrientation").value;padLayouts[o]=normalizePadLayout(null)[o];savePadLayout();refreshPadEditor();};

// Independent pointer capture allows simultaneous strings and movement.
for(let i=0;i<3;i++){const b=$("arcoPad"+i);let pointer=null;
 b.addEventListener("pointerdown",e=>{if(pointer!==null||!canPlay()||game.player?.weaponId!=="arco")return;e.preventDefault();e.stopPropagation();if(game.setArcoString(i,true)){pointer=e.pointerId;try{b.setPointerCapture(pointer);}catch{}}});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(event,e=>{if(pointer===e.pointerId){pointer=null;game.setArcoString(i,false);}});
 b.addEventListener("keydown",e=>{if((e.key===" "||e.key==="Enter")&&!e.repeat){e.preventDefault();game.setArcoString(i,true);}});b.addEventListener("keyup",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();game.setArcoString(i,false);}});b.addEventListener("blur",()=>{if(pointer===null)game.setArcoString(i,false);});
}
addEventListener("keydown",e=>{if(!e.repeat&&["1","2","3"].includes(e.key)&&canPlay()&&game.player?.weaponId==="arco")game.setArcoString(Number(e.key)-1,true);});addEventListener("keyup",e=>{if(["1","2","3"].includes(e.key))game.setArcoString(Number(e.key)-1,false);});

 // Arco uses its own persistent layout, independent of Pulsus.
 function persistArcoLayout(){if(!saveArcoLayout(storage,arcoLayouts))$("arcoLayoutStatus").textContent="Arco layout could not be saved.";else $("arcoLayoutStatus").textContent="";}
 function refreshArcoEditor(){
  const section=$("arcoLayoutSection");section.hidden=!instrumentUnlocked("arco",meta.profile);if(section.hidden)return;
  const orientation=$("arcoOrientation").value,layout=arcoLayouts[orientation],preview=$("arcoPreview");
  preview.style.aspectRatio=orientation==="portrait"?"9 / 16":"16 / 9";preview.style.maxWidth=orientation==="portrait"?"180px":"100%";
  $("arcoSize").value=layout.size;$("arcoOpacity").value=Math.round(layout.opacity*100);
  requestAnimationFrame(()=>{const w=preview.clientWidth,h=preview.clientHeight;if(!w||!h)return;for(let i=0;i<3;i++)positionPad($("arcoPreview"+i),ARCO_PAD_IDS[i],layout,w,h,true);});
 }
 for(let i=0;i<3;i++){
  const button=$("arcoPreview"+i),id=ARCO_PAD_IDS[i];let pointer=null,orientation=null,offsetX=0,offsetY=0;
  button.addEventListener("pointerdown",e=>{if(pointer!==null)return;e.preventDefault();e.stopPropagation();pointer=e.pointerId;orientation=$("arcoOrientation").value;const r=button.getBoundingClientRect();offsetX=e.clientX-(r.left+r.width/2);offsetY=e.clientY-(r.top+r.height/2);try{button.setPointerCapture(pointer);}catch{}});
  button.addEventListener("pointermove",e=>{if(pointer!==e.pointerId||orientation!==$("arcoOrientation").value)return;e.preventDefault();const box=$("arcoPreview").getBoundingClientRect();if(!box.width||!box.height)return;const layout=arcoLayouts[orientation];layout[id]={x:Math.max(0,Math.min(1,(e.clientX-box.left-offsetX)/box.width)),y:Math.max(0,Math.min(1,(e.clientY-box.top-offsetY)/box.height))};positionPad(button,id,layout,box.width,box.height,true);});
  for(const event of ["pointerup","pointercancel","lostpointercapture"])button.addEventListener(event,e=>{if(pointer!==e.pointerId)return;pointer=null;orientation=null;persistArcoLayout();});
 }
 $("arcoOrientation").onchange=refreshArcoEditor;
 $("arcoSize").oninput=()=>{arcoLayouts[$("arcoOrientation").value].size=Number($("arcoSize").value);persistArcoLayout();refreshArcoEditor();};
 $("arcoOpacity").oninput=()=>{arcoLayouts[$("arcoOrientation").value].opacity=Number($("arcoOpacity").value)/100;persistArcoLayout();refreshArcoEditor();};
 $("arcoReset").onclick=()=>{const o=$("arcoOrientation").value;arcoLayouts[o]=normalizeArcoLayout(null)[o];persistArcoLayout();refreshArcoEditor();};
 addEventListener("resize",()=>{if(!$("optionsOverlay").hidden)refreshArcoEditor();});

 let sequenceEdit=null;
 function openSequence(component=null,type=null){if(!game.player?.sequence||game.descent)return;stopSequencePreview();const nursery=!!game.nursery;sequenceEdit={component,type,index:null,move:null,wasPaused:game.paused,wasEvolving:game.pendingEvolve,nursery};game.nurseryEditing=nursery;game.paused=!nursery;document.documentElement.classList.toggle("nursery-editing",nursery);resetSteering();$("pauseOverlay").hidden=true;$("evolveOverlay").hidden=true;$("sequenceOverlay").hidden=false;drawSequenceEditor();}
 function closeSequence(){const s=sequenceEdit;if(!s)return;stopSequencePreview();sequenceEdit=null;$("sequenceOverlay").hidden=true;game.nurseryEditing=false;document.documentElement.classList.remove("nursery-editing");if(s.nursery)ui.saveNurseryDraft(game.player);game.paused=s.wasPaused;if(game.tutorial?.phase==="sequence")game.tutorial.sequenceVisited=true;if(s.wasEvolving){if(game.pendingEvolve)ui.evolve(game.pendingChoices,s.type||"mutation");else finishChoice();}else if(s.wasPaused)$("pauseOverlay").hidden=false;lastLoadout="";renderWeaponSlots(game._hudState().weaponSlots);}
 function drawSequenceEditor(){const s=sequenceEdit;if(!s)return;const seq=game.player.sequence,positions=sequencePositions(meta.profile),limit=sequenceCapacity(meta.profile),used=positions.filter(i=>seq[i]?.enabled).length,patternToggle=$("sequencePatternToggle"),grid=$("sequenceGrid");patternToggle.hidden=limit<16;patternToggle.textContent="Pattern "+(game.player.sequencePattern||1);patternToggle.setAttribute("aria-label","Switch sequence pattern");grid.replaceChildren();const scale=music.score().scale,pitched=["cornu","vox"].includes(game.player.weaponId),pitchSelect=$("sequencePitch");pitchSelect.replaceChildren();for(let i=0;i<SEQUENCE_PITCH_CHOICES;i++){const o=document.createElement("option");o.value=i;o.textContent=sequenceDegree(i,scale).label;pitchSelect.append(o);}const hasSecond=positions.some(i=>i>=16),secondOn=game.player.secondMeasureEnabled!==false,toggle=$("sequenceMeasureToggle");toggle.hidden=!hasSecond;toggle.textContent="Measure 2: "+(secondOn?"On":"Off");toggle.setAttribute("aria-pressed",String(secondOn));$("sequenceHint").textContent=s.component?"Place "+s.component.name+" on an unlocked note. Existing components fuse permanently.":s.move!==null?"Select a destination to swap complete notes.":["cornu","vox"].includes(game.player.weaponId)?"Tap a note to change pitch, rest or move it. + indicates the next octave.":game.player.weaponId==="polyrhythm"?(()=>{const [quarter,eighth,sixteenth]=music.polyPercussionLabels();return "Quarter notes: "+quarter+" · offbeat eighths: "+eighth+" · odd sixteenths: "+sixteenth+". Play the snare rhythm to relocate a persistent colony. The Amp mirrors your drum waves and relocates every measure.";})():"Low: quarters · middle: offbeat eighths · high: odd sixteenths. Enabled slots emit long-range bowed waves; the short vibration field continues while bowing.";
 for(let bar=0;bar<(positions.some(i=>i>=16)?2:1);bar++){const label=document.createElement("h3");label.textContent="Measure "+(bar+1)+(bar===1&&!secondOn?" · inactive":"");grid.append(label);const row=document.createElement("div");row.className="sequence-notes"+(bar===1&&!secondOn?" inactive-measure":"");for(let j=0;j<16;j++){const i=bar*16+j,n=seq[i],d=describeComponent(n.component),btn=document.createElement("button");btn.type="button";btn.disabled=!positions.includes(i);btn.className="sequence-note"+(i===s.index?" selected":"")+(n.enabled?"":" rest");btn.style.setProperty("--note-hue",d.hue);const timing=(j%4===0?String(j/4+1):["","e","&","a"][j%4]),glyph=btn.disabled?"🔒":n.enabled?d.glyph:"·",degree=sequenceDegree(n.pitch,scale).label;
 if(pitched){const beat=document.createElement("span"),value=document.createElement("strong"),symbol=document.createElement("span");beat.className="sequence-timing";beat.textContent=timing;value.className="sequence-degree";value.textContent=String(degree);symbol.className="sequence-symbol";symbol.textContent=glyph;btn.classList.add("pitched");btn.append(beat,value,symbol);}else btn.textContent=timing+" "+glyph;
 btn.title=d.detail+" · "+(j%4===0?"Quarter layer":j%2===0?"Eighth layer":"Sixteenth layer")+(pitched?" · Degree "+degree:"");btn.dataset.layer=String(j%4===0?0:j%2===0?1:2);btn.dataset.sequenceIndex=String(i);btn.onclick=()=>{if(s.move!==null){swapNotes(seq,s.move,i,positions);s.move=null;}s.index=i;drawSequenceEditor();};row.append(btn);}grid.append(row);}
 const n=s.index===null?null:seq[s.index];$("sequenceControls").hidden=!n||!!s.component;$("sequencePitch").parentElement.hidden=!pitched;$("sequenceApply").hidden=!s.component;$("sequenceApply").disabled=!n||!canEnableSequenceNote(seq,s.index,positions,limit);$("sequenceRest").disabled=!!n&&!n.enabled&&used>=limit;$("sequenceApply").textContent=n?.component?"Fuse into "+describeComponent(n.component).name:"Place "+(s.component?.name||"component");if(n){$("sequencePitch").value=sequencePitchSlot(n.pitch);if(!s.component)$("sequenceHint").textContent+=(s.move===null?" · "+describeComponent(n.component).detail:"");}$("sequenceHint").textContent+=" · "+used+"/"+limit+" active notes";updateSequencePlayhead();}
 $("sequencePitch").onchange=()=>{if(sequenceEdit?.index!=null){game.player.sequence[sequenceEdit.index].pitch=sequencePitchSlot(Number($("sequencePitch").value));drawSequenceEditor();}};
 $("sequenceRest").onclick=()=>{if(sequenceEdit?.index!=null){toggleSequenceNote(game.player.sequence,sequenceEdit.index,sequencePositions(meta.profile),sequenceCapacity(meta.profile));drawSequenceEditor();}};
 $("sequenceMove").onclick=()=>{if(sequenceEdit?.index!=null){sequenceEdit.move=sequenceEdit.index;drawSequenceEditor();}};
 $("sequenceApply").onclick=()=>{const s=sequenceEdit;if(s?.component&&s.index!=null){game.chooseMutation(s.component,s.index);if(!game.pendingEvolve)closeSequence();}};
 function stopSequencePreview(){music.stopSequencePreview();const b=$("sequencePlay");b.textContent="▶ Play";b.setAttribute("aria-pressed","false");updateSequencePlayhead();}
 function updateSequencePlayhead(){const i=music.sequencePreviewIndex(),grid=$("sequenceGrid"),old=grid.querySelector(".playing");if(old&&old.dataset.sequenceIndex!==String(i))old.classList.remove("playing");if(i!==null&&(!old||old.dataset.sequenceIndex!==String(i)))grid.querySelector('[data-sequence-index="'+i+'"]')?.classList.add("playing");}
 $("sequencePlay").onclick=()=>{if(!sequenceEdit)return;if(music.sequencePreview){stopSequencePreview();return;}try{music.ensure();if(music.muted){ui.toast("Unmute audio to preview your sequence.");return;}if(music.startSequencePreview(game.player,meta.profile)){$("sequencePlay").textContent="■ Stop";$("sequencePlay").setAttribute("aria-pressed","true");}}catch(error){ui.toast("Unable to start audio preview.");}};
 $("sequencePatternToggle").onclick=()=>{if(!sequenceEdit)return;stopSequencePreview();if(selectSequencePattern(game.player,meta.profile,(game.player.sequencePattern||1)===1?2:1)){sequenceEdit.index=null;sequenceEdit.move=null;drawSequenceEditor();}};
 $("sequenceMeasureToggle").onclick=()=>{if(!sequenceEdit||!sequencePositions(meta.profile).some(i=>i>=16))return;game.player.secondMeasureEnabled=game.player.secondMeasureEnabled===false;drawSequenceEditor();};
 $("sequenceBack").onclick=closeSequence;$("pauseSequence").onclick=()=>openSequence();$("pauseBanked").onclick=()=>{if(!game.paused||!game.bankedMutationCount)return;game.paused=false;$("pauseOverlay").hidden=true;bankedUpgradeSession=true;if(!game.openBankedMutation()){bankedUpgradeSession=false;game.paused=true;$("pauseOverlay").hidden=false;}};$("evolveSequence").onclick=()=>openSequence(null,game.pendingSecret?"secret":game.pendingChoices?.some(m=>m.form)?"form":"mutation");

// Branch-only controls in the existing pause overlay.
function debugOptions(id,items){$(id).replaceChildren(...items.map(([value,label])=>{const o=document.createElement("option");o.value=value;o.textContent=label;return o;}));}
debugOptions("debugCharacter",INSTRUMENTS.map(x=>[x.id,x.name]));
debugOptions("debugTheme",THEMES.map(x=>[x.id,x.name]));
debugOptions("debugEnemy",[...DEBUG_ENEMIES,...DEPTH_SPECIES.map(x=>x.id)].map(x=>[x,({pressuretank:"Gravemantle",sporebastion:"Sporebastion",pulsemaw:"Pulsemaw",broodmass:"Broodmass"})[x]||x[0].toUpperCase()+x.slice(1)]));
debugOptions("debugBoss",SLOT_ACHIEVEMENTS.filter(x=>x.id.startsWith("flawless-")).map((x,i)=>[i,x.name.replace("Flawless · ","")]));
debugOptions("debugComponent",COMPONENTS.map(x=>[x.id,x.name]));
function syncDebugControls(){if(!game.debug)return;$("debugPauseControls").hidden=false;$("debugCharacter").value=game.player.weaponId;$("debugTheme").value=options.values.theme;$("debugSoundtrack").value=game.debug.soundtrack;$("debugHealth").checked=game.debug.infiniteHealth;$("debugAutoSpawn").checked=game.debug.autoSpawn;$("debugTravel").checked=!!game.debug.travel;$("debugEnvironment").value=game.debug.environment||"auto";$("debugStatus").textContent=game.critters.filter(e=>e.mass>0).length+" living enemies · "+game.bankedMutationCount+" saved upgrades"+(game.boss?" · Guardian active":"");$("debugAudioStats").textContent="Audio late recoveries: "+(music.audioLateRecoveries||0)+" · Worst: "+(music.audioWorstLateMs||0)+" ms · Scheduler errors: "+(music.audioScheduleErrors||0);}
$("debugPlayBtn").onclick=()=>{hardSelected=false;selectedInstrument="cornu";beginGame(false,selectedInstrument,true,true);};
$("debugCharacter").onchange=()=>{if(game.debugSwitchCharacter($("debugCharacter").value)){selectedInstrument=game.player.weaponId;lastLoadout="";renderWeaponSlots(game._hudState().weaponSlots);}syncDebugControls();};
$("debugTheme").onchange=()=>{if(!game.debug)return;options.update({theme:$("debugTheme").value});applyOptions();syncDebugControls();};
$("debugSoundtrack").onchange=()=>{game.debugSoundtrack(Number($("debugSoundtrack").value));syncDebugControls();};
$("debugHealth").onchange=()=>{if(!game.debug)return;game.debug.infiniteHealth=$("debugHealth").checked;if(game.debug.infiniteHealth)game.player.hp=game.player.maxHp;syncDebugControls();};
$("debugTravel").onchange=()=>{if(game.debug)game.debug.travel=$("debugTravel").checked;syncDebugControls();};
$("debugAutoSpawn").onchange=()=>{if(game.debug)game.debug.autoSpawn=$("debugAutoSpawn").checked;syncDebugControls();};
$("debugSpawn").onclick=()=>{game.debugSpawn($("debugEnemy").value,Number($("debugCount").value));syncDebugControls();};
$("debugSpawnBoss").onclick=()=>{if(!game.debugSpawnBoss(Number($("debugBoss").value)))$("debugStatus").textContent="Defeat or clear the current guardian first.";else syncDebugControls();};
$("debugEnvironment").onchange=()=>{if(game.debug)game.debug.environment=$("debugEnvironment").value;syncDebugControls();};
$("debugVisitWall").onclick=()=>{game.debugVisitWall();syncDebugControls();};
$("debugClear").onclick=()=>{if(!game.debug)return;game.debug.autoSpawn=false;game.debugClearArena();syncDebugControls();};
$("debugResetAudio").onclick=()=>{music.audioLateRecoveries=0;music.audioWorstLateMs=0;music.audioScheduleErrors=0;syncDebugControls();};
$("debugRefill").onclick=()=>{if(!game.debug)return;game.bankedMutationCount=DEBUG_BANK;lastLoadout="";renderWeaponSlots(game._hudState().weaponSlots);syncDebugControls();};
$("debugReset").onclick=()=>{if(game.debug)beginGame(false,game.player.weaponId,true,true);};
$("debugApplyComponent").onclick=()=>{if(!game.debug||game.pendingEvolve)return;game.paused=false;$("pauseOverlay").hidden=true;$("pauseBtn").textContent="⏸ pause";bankedUpgradeSession=false;if(game.debugComponent($("debugComponent").value)){openSequence(game.pendingChoices[0],"mutation");}else{game.paused=true;$("pauseOverlay").hidden=false;}};


function stageSanctuaryBackup(text){
 if(!game.nursery||game.descent||game.sanctuaryActive!=="options"||chamberState.optionPage!=="save")return;
 const parsed=parseBackup(text);chamberState.backupPending=parsed?text:null;chamberState.status=parsed?"Replace permanent progression?":"Invalid backup";
}
window.__sanctuaryBackupResult=(kind,text)=>{if(!game.nursery||game.sanctuaryActive!=="options"||chamberState.optionPage!=="save")return;if(kind==="import")stageSanctuaryBackup(text);else chamberState.status=text;};
function handleSanctuaryInteraction(item,point){
 const s=chamberState,p=game.player,id=item.id,profile=meta.profile,positions=sequencePositions(profile),limit=sequenceCapacity(profile),index=(limit===32?s.bar*16:0)+s.note%16;
 resetSteering();
 const save=()=>ui.saveNurseryDraft(p);
 const refreshPreview=()=>{if(music.sequencePreview){music.stopSequencePreview();music.startSequencePreview(p,profile);}};
 if(id.startsWith("evolution-tab:")){const tab=id.slice(14);if(!["passive","form"].includes(tab))return;s.evolutionTab=tab;s.evolutionPage=0;s.evolutionItem=null;return;}
 if(id==="evolution-prev"||id==="evolution-next"){s.evolutionPage=Math.max(0,Math.min(Math.ceil(game.evolutionStock(s.evolutionTab).length/6)-1,s.evolutionPage+(id==="evolution-next"?1:-1)));s.evolutionItem=null;return;}
 if(id.startsWith("evolution-item:")){s.evolutionItem=id.slice(15);return;}
 if(id==="evolution-buy"){if(!item.disabled&&["passive","form"].includes(s.evolutionTab))game.buySanctuaryMutation(s.evolutionTab,s.evolutionItem);return;}
 if(id==="music-tab"){s.musicTab=s.musicTab==="attack"?"themes":"attack";s.move=null;return;}
 if(id==="attack-prev"||id==="attack-next"){s.attackPage=Math.max(0,Math.min(Math.ceil(game.evolutionStock("component").length/4)-1,s.attackPage+(id==="attack-next"?1:-1)));s.attackItem=null;return;}
 if(id.startsWith("attack-item:")){s.attackItem=id.slice(12);return;}
 if(id==="attack-buy"){if(item.disabled||s.musicTab!=="attack")return;if(game.buySanctuaryMutation("component",s.attackItem,index)){save();/* The existing preview reads the live sequence on each subdivision. */}return;}
 if(id.startsWith("theme:")){save();ui.nurseryTheme(id.slice(6));s.note=0;s.bar=0;s.move=null;return;}
 if(id.startsWith("note:")){const k=Number(id.slice(5));if(!positions.includes(k))return;if(s.move!==null){swapNotes(p.sequence,s.move,k,positions);s.move=null;save();refreshPreview();}s.note=k;s.bar=Math.floor(k/16);return;}
 if(id==="rest"){if(toggleSequenceNote(p.sequence,index,positions,limit)){save();refreshPreview();}return;}
 if(id==="move"){s.move=s.move===null?index:null;return;}
 if(id.startsWith("pitch:")){p.sequence[index].pitch=sequencePitchSlot(p.sequence[index].pitch+Number(id.slice(6)));save();refreshPreview();return;}
 if(id==="pattern"){stopSequencePreview();selectSequencePattern(p,profile,(p.sequencePattern||1)===1?2:1);s.note=0;s.bar=0;s.move=null;save();return;}
 if(id==="bar"){s.bar=1-s.bar;s.note=s.bar*16;return;}
 if(id==="measure"){p.secondMeasureEnabled=p.secondMeasureEnabled===false;save();refreshPreview();return;}
 if(id==="preview"){if(music.sequencePreview)stopSequencePreview();else try{music.ensure();if(music.muted)toggleMute();music.startSequencePreview(p,profile);}catch{}return;}
 if(id.startsWith("archive:")){s.archiveTab=id.slice(8);s.archivePage=0;s.archiveItem=null;return;}
 if(id==="archive-prev"||id==="archive-next"){const list=s.archiveTab==="unlocks"?META_CATALOG.filter(x=>!x.hardReward&&!x.retired):SLOT_ACHIEVEMENTS;s.archivePage=Math.max(0,Math.min(Math.ceil(list.length/6)-1,s.archivePage+(id==="archive-next"?1:-1)));s.archiveItem=null;return;}
 if(id.startsWith("archive-item:")){s.archiveItem=id.slice(13);return;}
 if(id.startsWith("purchase:")){const old=sequenceCapacity(profile);if(meta.purchase(id.slice(9))){syncSequenceUnlocks(p,meta.profile);if(old<16&&sequenceCapacity(meta.profile)>=16)selectSequencePattern(p,meta.profile,2);save();refreshMeta();game._refreshNurseryResidents();}return;}
 if(id.startsWith("options:")){s.optionPage=id.slice(8);s.pad=null;s.status="";s.backupPending=null;s.finishConfirm=false;return;}
 if(id.startsWith("volume:")){const key=id.slice(7),v=Math.max(0,Math.min(1,(point.x-item.x+item.w/2)/item.w));options.update({[key]:Math.round(v*100)/100});music.setVolumes(options.values.musicVolume,options.values.sfxVolume);return;}
 if(id==="mute"){toggleMute();return;}
 if(id==="upgrade-mode"){options.update({upgradeMode:options.values.upgradeMode==="passive"?"automatic":"passive"});game.deferMutations=options.values.upgradeMode==="passive";return;}
 if(id==="debug"){stopSequencePreview();$("nurseryDebug").click();return;}
 if(id==="backup-export"){
  if(window.EchogenesisBackup){try{window.EchogenesisBackup.exportFile(meta.exportBackup());s.status="Choose backup location";}catch{s.status="Export unavailable";}return;}
  try{const file=new Blob([meta.exportBackup()],{type:"application/json"}),url=URL.createObjectURL(file),a=document.createElement("a");a.href=url;a.download="echogenesis-progression.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);s.status="Backup exported";}catch{s.status="Export unavailable";}
  return;
 }
 if(id==="backup-import"){
  if(window.EchogenesisBackup){try{window.EchogenesisBackup.importFile();s.status="Choose backup file";}catch{s.status="Restore unavailable";}return;}
  const input=document.createElement("input");input.type="file";input.accept=".json,application/json,text/plain";input.hidden=true;document.body.append(input);
  input.onchange=async()=>{const file=input.files?.[0];try{if(!file)return;if(file.size>1024*1024){s.status="Backup too large";return;}const text=await file.text();if(!game.nursery||game.descent)return;stageSanctuaryBackup(text);}catch{s.status="Restore unavailable";}finally{input.remove();}};
  input.addEventListener("cancel",()=>input.remove(),{once:true});input.click();return;
 }
 if(id==="checkpoint-save"||id==="checkpoint-quit"){const ok=saveSanctuaryCheckpoint();s.status=ok?"Sanctuary saved":"Save failed · remain here";if(ok&&id==="checkpoint-quit"){if(window.EchogenesisBackup?.quitGame){window.EchogenesisBackup.quitGame();}else{s.status="Saved · you may close the game";}}return;}
 if(id==="expedition-finish"){s.finishConfirm=true;return;}
 if(id==="expedition-cancel"){s.finishConfirm=false;return;}
 if(id==="expedition-confirm"){if(!game.expeditionReturn?.final)return;if(!clearExpedition(storage)){s.status="Unable to clear checkpoint";return;}game.expeditionReturn=null;ui.saveNurseryDraft(p);returnToMenu();return;}
 if(id==="backup-cancel"){s.backupPending=null;s.status="Restore canceled";return;}
 if(id==="backup-confirm"){if(game.expeditionReturn){s.status="Finish expedition before restoring";return;}const backup=s.backupPending;s.backupPending=null;if(backup&&meta.importBackup(backup)){s.status="Progression restored";refreshMeta();if(!instrumentUnlocked(p.weaponId,meta.profile))game._selectNurseryInstrument("cornu");else{const draft=captureNurseryDraft(p);initializeSequence(p,meta.profile,p.sequenceTheme);restoreNurseryDraft(p,meta.profile,draft);}game.nurseryResidents={};game._refreshNurseryResidents();save();}else s.status="Restore failed";return;}
 const kind=s.optionPage,layouts=kind==="pads"?padLayouts:arcoLayouts,layout=layouts[s.orientation],persist=()=>kind==="pads"?savePadLayout():persistArcoLayout();
 if(id==="orientation"){s.orientation=s.orientation==="portrait"?"landscape":"portrait";s.pad=null;return;}
 if(id.startsWith("pad:")){s.pad=id.slice(4);return;}
 if(id==="pad-area"&&s.pad&&layout[s.pad]){layout[s.pad]={x:Math.max(0,Math.min(1,(point.x-item.x+item.w/2)/item.w)),y:Math.max(0,Math.min(1,(point.y-item.y+item.h/2)/item.h))};persist();return;}
 if(id.startsWith("size:")){layout.size=Math.max(42,Math.min(110,layout.size+(id.endsWith("+")?4:-4)));persist();return;}
 if(id.startsWith("opacity:")){layout.opacity=Math.max(.3,Math.min(1,Math.round((layout.opacity+(id.endsWith("+")?.05:-.05))*100)/100));persist();return;}
 if(id==="layout-reset"){layouts[s.orientation]=(kind==="pads"?normalizePadLayout(null):normalizeArcoLayout(null))[s.orientation];persist();}
}

function updateNurseryLabel(){
 $("nurseryInstrument").textContent=(INSTRUMENTS.find(w=>w.id===game.player?.weaponId)?.name||"Cornu")+" · "+resolveTheme(options.values.theme).name;
}
function setNurseryUI(active,travel=false){
 syncBiologicalUI();document.documentElement.classList.toggle("nursery-active",active);document.documentElement.classList.remove("nursery-editing");$("nurseryBar").hidden=true;
 if(active){$("menuOverlay").hidden=true;$("weaponSlots").hidden=true;$("labMap").hidden=true;updateNurseryLabel();}
}
function saveSanctuaryCheckpoint(){if(!game.nursery||game.channelTravel||game.hatch||game.descent||game.over||game.debug||game.tutorial)return false;if(!game.expeditionReturn)return ui.saveNurseryDraft(game.player);return writeExpedition(storage,game);}
window.__saveSanctuaryCheckpoint=saveSanctuaryCheckpoint;
addEventListener("pagehide",()=>{if(game.nursery)saveSanctuaryCheckpoint();});
function enterNursery(transit=null){
 chamberState=newChamberState();const pending=transit?null:readPendingHatch(storage),checkpoint=transit||pending?null:readExpedition(storage);if(pending&&instrumentUnlocked(pending,meta.profile))selectedInstrument=pending;if(checkpoint&&instrumentUnlocked(checkpoint.weaponId,meta.profile)){selectedInstrument=checkpoint.weaponId;options.update({theme:checkpoint.theme});applyOptions();}
 if(!instrumentUnlocked(selectedInstrument,meta.profile))selectedInstrument="cornu";
 game.start(0,false,selectedInstrument,false,false,true,transit);if(checkpoint&&!game.restoreSanctuaryExpedition(checkpoint))chamberState.status="Checkpoint unavailable";setNurseryUI(true,!!transit);music.setMenu();if(pending)game.beginHatcheryRebirth();
}
$("nurseryOptions").onclick=()=>$("optionsBtn").click();
$("nurseryArchive").onclick=openMeta;
$("nurseryTutorial").onclick=()=>{ui.saveNurseryDraft(game.player);beginGame(true,game.player.weaponId,true);};
$("nurseryDebug").onclick=()=>{if(game.expeditionReturn)return;ui.saveNurseryDraft(game.player);beginGame(false,game.player.weaponId,true,true);};
$("menuOverlay").hidden=true;
startStudioIntro(document,music,()=>enterNursery());
