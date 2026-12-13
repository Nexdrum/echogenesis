/* FLUX wiring — menus, HUD, input, music visualizer. */
import { FluxMusic, ZONE_SCORES } from "./audio.js";
import { Game } from "./game.js";
import { MetaProgress, META_CATALOG } from "./meta.js";
import { TwinStickControls, bindChoiceButton } from "./input.js";

const $ = (id) => document.getElementById(id);
const canvas = $("gameCanvas");
const music = new FluxMusic();
let storage=null;try{storage=window.localStorage;}catch{}const meta=new MetaProgress(storage);

let lastHud = 0, lastInventory="";
const ui = {
  hud(s) {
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
    $("growthStatus").textContent=s.labyrinth?"ROOM "+s.labyrinth.visited+" · "+s.labyrinth.cleared+" CLEARED":"GROW "+s.stage+"/"+s.stages;
    // stage pips grow with the expanded evolution track
    const pips = $("stagePips");pips.hidden=!!s.labyrinth;
    if (pips.children.length !== s.stages) {
      pips.innerHTML = "";
      for (let i = 0; i < s.stages; i++) pips.appendChild(document.createElement("i"));
    }
    [...pips.children].forEach((el, i) => el.classList.toggle("on", i < s.stage));
    // depth pressure readout
    const mm = Math.floor(s.depthTime / 60), ss = Math.floor(s.depthTime % 60).toString().padStart(2, "0");
    $("pressLv").textContent = s.labyrinth?(s.labyrinth.locked?s.labyrinth.remaining+" HOSTILES":"OPEN"):s.tutorial?"PRACTICE":s.overpressure>0?`CRITICAL ${mm}:${ss}`:s.pressure > 0 ? `P ${s.pressure}/${s.maxPressure} · ${mm}:${ss}` : `P 0 · ${mm}:${ss}`;
    $("pressBar").style.width = `${s.labyrinth?(s.labyrinth.locked?100:0):Math.min(100, (s.pressure / s.maxPressure) * 100)}%`;
    $("pressBar").classList.toggle("hot", s.pressure >= 3);
    $("keyEl").textContent = `♪ ${s.key}`;
    $("wpnEl").textContent=s.weapon;
    $("healthBar").style.width=(100*s.hp/s.maxHp)+"%";
    $("healthText").textContent="HP "+Math.ceil(s.hp)+"/"+s.maxHp;
    $("objective").textContent=s.postAscension?"ASCENSION · CHOOSE A PORTAL":s.labyrinth?s.labyrinth.objective:s.bossName?(s.bossMechanic||s.bossName):s.gateReady?"DIVE OPEN":s.formRewardPending?"Claim form":"Grow → guardian";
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
  tutorial(s){$("tutorialGuide").hidden=false;$("tutorialStep").textContent=`TUTORIAL ${s.step} / ${s.total}`;$("tutorialTitle").textContent=s.title;$("tutorialBody").textContent=s.body;},
  tutorialComplete(){resetSteering();$("tutorialGuide").hidden=true;$("tutorialCompleteOverlay").hidden=false;},
  evolve(picks, type="mutation") {
    music.setBossTell(0);if(game.tutorial)$("tutorialGuide").hidden=true;
    $("evoHeading").textContent=type==="form"?"Metamorphosis":"New adaptation";
    $("evoPrompt").textContent=type==="form"?"Guardian defeated! Grow another major body adaptation. All earlier anatomy and bonuses remain.":game.tutorial?"DNA upgrades fill growth nodes. Passive upgrades stay with you even when changing weapons. At level 10, another duplicate unlocks a super form.":"Choose a passive adaptation or replace your weapon.";
    const ov = $("evolveOverlay"), box = $("evolveCards");
    box.innerHTML = "";
    picks.forEach((m) => {
      const d = document.createElement("button");
      d.className = "mut-card"+(m.super?" super-card":"");
      d.innerHTML = `<div class="glyph">${m.glyph}</div><h4>${m.name}</h4>${m.form?`<small>ANATOMY TIER ${m.level||1} · STACKS</small>`:`<small>${m.weapon?"WEAPON REPLACEMENT":m.super?"✦ SUPER EVOLUTION":"Level "+m.level+"/10"}</small>`}<p>${m.desc}</p>`;
      bindChoiceButton(d,()=>{if(!game.pendingEvolve||!game.pendingChoices?.includes(m))return;game.chooseMutation(m);if(!game.pendingEvolve){ov.hidden=true;if(game.tutorial)$("tutorialGuide").hidden=false;}});
      box.appendChild(d);
    });
    $("skipMutationBtn").hidden=type==="form";
    ov.hidden = false;
  },
  metaChanged(){refreshMeta();},
  over(score, maxCombo, zone,superDNA=0,labyrinth=false) {
    resetSteering();
    $("finalScore").textContent = score.toLocaleString();
    $("finalStats").textContent = `Max melody x${maxCombo} · ${labyrinth?"Labyrinth expedition ended":"reached depth "+(zone+1)+" of "+ZONE_SCORES.length} · +${superDNA} Super DNA`;
    $("overOverlay").hidden = false;
  },
  win(score,stats) {
    resetSteering();$("winOverlay").hidden=true;
    ui.toast("<b>ASCENSION COMPLETE</b> · "+(stats.labyrinthEligible?"Swim into Challenge the Labyrinth or Exit the Depths.":"Exit the Depths · future victories open the Labyrinth."));
  },
  exitDepths(){returnToMenu();},
  labyrinthWin(stats){resetSteering();$("labWinStats").textContent=stats.rooms+" chambers cleared · "+stats.discoveries+" hidden passages · "+stats.superDNA+" Super DNA this run";$("labWinOverlay").hidden=false;},
};

const game = new Game(canvas, music, ui, meta);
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
const canPlay=()=>game.running&&!game.paused&&!game.pendingEvolve&&!game.over&&(!game.won||game.postAscension);
const controls=new TwinStickControls({
 move(x,y){game.setMoveVector(x,y);music.setMoveMod(x,y,Math.hypot(x,y)>.01);},
 stopMove(){game.releaseSteering();music.setMoveMod(0,0,false);},
 aim(x,y){game.setAim(x,y);music.setAimMod(x,y,Math.hypot(x,y)>.01);},stopAim(){game.releaseAim();music.setAimMod(0,0,false);}
});
function resetSteering(){controls.reset();game.releaseSteering(true);}
function renderSticks(){
 for(const [id,s] of [["moveStick",controls.moveStick],["aimStick",controls.aimStick]]){const el=$(id);el.hidden=!s||!game.running||game.paused||game.pendingEvolve||game.over||(game.won&&!game.postAscension);if(s){el.style.left=s.x+"px";el.style.top=s.y+"px";el.firstElementChild.style.transform="translate("+s.dx*38+"px,"+s.dy*38+"px)";}}
 requestAnimationFrame(renderSticks);
}
renderSticks();
canvas.addEventListener("pointerdown",e=>{if(!canPlay())return;e.preventDefault();controls.down(e.pointerId,e.clientX,e.clientY);try{canvas.setPointerCapture(e.pointerId);}catch{}});
canvas.addEventListener("pointermove",e=>{if(game.running&&!game.paused&&!game.over&&(!game.won||game.postAscension))controls.move(e.pointerId,e.clientX,e.clientY);},{passive:true});
for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,e=>controls.up(e.pointerId));
addEventListener("blur",resetSteering);
addEventListener("keydown",e=>{game.keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==="m")toggleMute();if(e.key.toLowerCase()==="p")togglePause();});
addEventListener("keyup",e=>{game.keys[e.key.toLowerCase()]=false;});
addEventListener("contextmenu",e=>{if(game.running)e.preventDefault();});
function toggleMute() {
  music.ensure();
  const m = music.toggleMute();
  $("muteBtn").textContent = m ? "🔇 muted" : "🔊 music";
  if (!m) ui.toast("Everyday-shooter rule: <b>eating = guitar</b>. Feast to build the track.");
}
function togglePause() {
  if (!game.running || game.over || (game.won&&!game.postAscension) || game.pendingEvolve) return;
  game.paused = !game.paused;resetSteering();music.setBossTell(0);
  $("pauseOverlay").hidden = !game.paused;
  $("pauseBtn").textContent = game.paused ? "▶ resume" : "⏸ pause";
}

function renderLabMap(map){
 const cv=$("labMap"),ctx=cv.getContext("2d");ctx.clearRect(0,0,cv.width,cv.height);if(!map.rooms.length)return;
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
 const p=meta.profile;$("metaBalance").textContent=p.superDNA+" Super DNA · "+p.wins+" victories · "+p.labyrinthWins+" Labyrinth victories";$("menuMeta").textContent=p.superDNA+" Super DNA · "+p.wins+" victories";
 $("metaStatus").textContent=meta.saved?"Unlocks are saved on this device.": "Storage unavailable — progress may not persist.";
 const box=$("metaCards");box.replaceChildren();
 for(const item of META_CATALOG){const unlocked=p.unlocked.includes(item.id),card=document.createElement("div");card.className="meta-card";const title=document.createElement("strong");title.textContent=item.name;const desc=document.createElement("p");desc.textContent=item.desc;const btn=document.createElement("button");btn.className="ghost-btn";btn.textContent=unlocked?"Unlocked":item.secret?"Hidden in Labyrinth":item.cost+" Super DNA";btn.disabled=unlocked||item.secret||p.superDNA<item.cost;btn.onclick=()=>{if(meta.purchase(item.id))refreshMeta();else{$("metaStatus").textContent="Unable to save this unlock. Your Super DNA was not spent.";}};card.append(title,desc,btn);box.append(card);}
}
function openMeta(){refreshMeta();$("menuOverlay").hidden=true;$("metaOverlay").hidden=false;}
function beginGame(tutorial=false) {
  tutorial=tutorial===true;
  resetSteering();
  lastInventory="";$("mutationStrip").replaceChildren();$("mutationStrip").hidden=true;
  music.ensure();
  if (music.ctx.state === "suspended") music.ctx.resume();
  $("menuOverlay").hidden = true;$("metaOverlay").hidden=true;$("tutorialGuide").hidden=true;$("tutorialCompleteOverlay").hidden=true;
  $("overOverlay").hidden = true;
  $("winOverlay").hidden = true;$("labWinOverlay").hidden=true;$("labMap").hidden=true;
  $("pauseOverlay").hidden = true;
  game.paused = false;
  $("evolveOverlay").hidden=true; $("pauseBtn").textContent="⏸ pause";
  game.start(0,tutorial);
  if(!tutorial)ui.toast("Left stick: swim · Right stick: aim and attack");
}

bindChoiceButton($("skipMutationBtn"),()=>{if(game.skipMutation()){$("evolveOverlay").hidden=true;if(game.tutorial)$("tutorialGuide").hidden=false;}});
$("playBtn").onclick = beginGame;
$("retryBtn").onclick = beginGame;

$("tutorialBtn").onclick=()=>beginGame(true);
$("tutorialStartBtn").onclick=()=>beginGame(false);
$("tutorialMenuBtn").onclick=returnToMenu;
$("muteBtn").onclick = toggleMute;
$("pauseBtn").onclick = togglePause;
$("resumeBtn").onclick = togglePause;
function returnToMenu(){game.running=false;game.tutorial=null;game.labyrinth=null;game.postAscension=false;music.setMenu();resetSteering();music.setBoss(false);$("pauseOverlay").hidden=true;$("tutorialGuide").hidden=true;$("tutorialCompleteOverlay").hidden=true;$("winOverlay").hidden=true;$("labWinOverlay").hidden=true;$("labMap").hidden=true;$("overOverlay").hidden=true;$("metaOverlay").hidden=true;$("menuOverlay").hidden=false;refreshMeta();}
$("quitBtn").onclick=returnToMenu;
$("labWinMenuBtn").onclick=returnToMenu;
$("exportSave").onclick=()=>{const el=$("saveText");el.value=meta.exportBackup();el.focus();el.select();$("saveStatus").textContent="Copy this text and store it privately."};
$("importSave").onclick=()=>{const value=$("saveText").value.trim();if(!value){$("saveStatus").textContent="Paste a save first.";return;}if(!window.confirm("Replace current Super DNA, unlocks and victory records with this backup?"))return;if(meta.importBackup(value)){refreshMeta();$("saveStatus").textContent="Progression restored and saved.";}else $("saveStatus").textContent="Invalid or unsupported backup, or storage unavailable. Current progression was not replaced.";};
$("metaBtn").onclick=openMeta;$("metaBack").onclick=()=>{$("metaOverlay").hidden=true;returnToMenu();};$("overMenuBtn").onclick=returnToMenu;refreshMeta();

document.addEventListener("visibilitychange", () => {
  if(document.hidden)resetSteering();
  if (document.hidden && game.running && !game.over && !game.paused) togglePause();
});

// WebView allows menu music immediately; ordinary browsers may require first touch.
game.resize();music.setMenu();try{music.ensure();}catch{}addEventListener("pointerdown",()=>{if(music.ctx?.state==="suspended")music.ctx.resume().catch(()=>{});},{capture:true});

if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(console.warn);
