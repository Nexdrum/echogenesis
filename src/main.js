/* FLUX wiring — menus, HUD, input, music visualizer. */
import { FluxMusic, ZONE_SCORES } from "./audio.js";
import { Game } from "./game.js";
import { TouchControls, bindChoiceButton } from "./input.js";

const $ = (id) => document.getElementById(id);
const canvas = $("gameCanvas");
const music = new FluxMusic();

let lastHud = 0, lastInventory="";
const ui = {
  hud(s) {
    const now = performance.now();
    if (now - lastHud < 90) return;
    lastHud = now;
    $("depthName").textContent = s.zoneName;
    $("depthSub").textContent = s.zoneSub;
    $("dnaBar").style.width = `${Math.round(s.dna * 100)}%`;
    $("scoreEl").textContent = s.score.toLocaleString();
    $("comboEl").textContent = s.combo >= 2 ? `♪ x${s.combo} MELODY` : "";
    $("mutEl").textContent = s.form+" · Gen "+s.generation+" · "+s.synergyNames;
    $("evoStatus").textContent = "DNA "+s.mutationLevel+" · "+Math.floor(s.dnaXP)+"/"+s.dnaNeeded;
    $("growthStatus").textContent="GROW "+s.stage+"/"+s.stages;
    // stage pips grow with the expanded evolution track
    const pips = $("stagePips");
    if (pips.children.length !== s.stages) {
      pips.innerHTML = "";
      for (let i = 0; i < s.stages; i++) pips.appendChild(document.createElement("i"));
    }
    [...pips.children].forEach((el, i) => el.classList.toggle("on", i < s.stage));
    // depth pressure readout
    const mm = Math.floor(s.depthTime / 60), ss = Math.floor(s.depthTime % 60).toString().padStart(2, "0");
    $("pressLv").textContent = s.overpressure>0?`CRITICAL ${mm}:${ss}`:s.pressure > 0 ? `P ${s.pressure}/${s.maxPressure} · ${mm}:${ss}` : `P 0 · ${mm}:${ss}`;
    $("pressBar").style.width = `${Math.min(100, (s.pressure / s.maxPressure) * 100)}%`;
    $("pressBar").classList.toggle("hot", s.pressure >= 3);
    $("keyEl").textContent = `♪ ${s.key}`;
    $("dashBar").style.width = `${Math.round(s.dashFrac * 100)}%`;
    $("wpnEl").textContent=s.weapon?"AUTO · "+s.weapon:"No weapons";
    $("healthBar").style.width=(100*s.hp/s.maxHp)+"%";
    $("healthText").textContent="HP "+Math.ceil(s.hp)+"/"+s.maxHp;
    $("objective").textContent=s.bossName?(s.bossMechanic||s.bossName):s.gateReady?"DIVE OPEN":s.formRewardPending?"Claim form":"Grow → guardian";
    $("bossWrap").hidden=!s.bossName;
    $("bossBar").style.width=(s.bossName?100*s.bossHp/s.bossMaxHp:0)+"%";
    $("nutrition").textContent="Food energy ×"+s.energyMul.toFixed(2);
    const key=s.mutationIcons.map(x=>x.id+":"+x.level+":"+x.super).join("|");
    if(key!==lastInventory){lastInventory=key;const strip=$("mutationStrip");strip.replaceChildren();strip.hidden=!s.mutationIcons.length;for(const item of s.mutationIcons){const chip=document.createElement("span");chip.className="mutation-chip"+(item.super?" super-chip":"");chip.title=item.name+" Lv "+item.level+" — "+item.desc;chip.setAttribute("aria-label",item.name+" level "+item.level);const icon=document.createElement("span"),level=document.createElement("b");icon.textContent=item.glyph;level.textContent=item.super?'★':item.level;chip.append(icon,level);strip.append(chip);}}
    const shield=$("zapBtn"),dash=$("dashBtn");
    shield.classList.toggle("ready",s.shieldCd<=0||s.shieldT>0);shield.textContent=s.shieldT>0?"SHIELD ACTIVE":s.shieldCd>0?"SHIELD "+s.shieldCd.toFixed(1)+"s":"SHIELD READY";
    dash.classList.toggle("ready",s.dashCd<=0);dash.textContent=s.dashCd>0?"DASH "+s.dashCd.toFixed(1)+"s":"DASH READY";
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
  evolve(picks, type="mutation") {
    controls.cancelAction();music.setBossTell(0);
    $("evoHeading").textContent=type==="form"?"Metamorphosis":"New adaptation";
    $("evoPrompt").textContent=type==="form"?"Guardian defeated! Choose your new body plan and unlock the dive.":"Choose an adaptation. Keep steering with your first finger." ;
    const ov = $("evolveOverlay"), box = $("evolveCards");
    box.innerHTML = "";
    picks.forEach((m) => {
      const d = document.createElement("button");
      d.className = "mut-card"+(m.super?" super-card":"");
      d.innerHTML = `<div class="glyph">${m.glyph}</div><h4>${m.name}</h4>${m.form?"":`<small>${m.super?"✦ SUPER EVOLUTION":"Level "+m.level+"/10"}</small>`}<p>${m.desc}</p>`;
      bindChoiceButton(d,()=>{if(!game.pendingEvolve||!game.pendingChoices?.includes(m))return;game.chooseMutation(m);if(!game.pendingEvolve)ov.hidden=true;});
      box.appendChild(d);
    });
    $("skipMutationBtn").hidden=type==="form";
    ov.hidden = false;
  },
  over(score, maxCombo, zone) {
    resetSteering();
    $("finalScore").textContent = score.toLocaleString();
    $("finalStats").textContent = `Max melody x${maxCombo} · reached depth ${zone + 1} of ${ZONE_SCORES.length}`;
    $("overOverlay").hidden = false;
  },
  win(score,stats) {
    resetSteering();
    $("winScore").textContent = "Score "+score.toLocaleString();
    $("winStats").textContent=stats.form+" · "+stats.nodes+" DNA levels · "+stats.mastered+" super forms · "+stats.synergies+" synergies · Max melody ×"+stats.combo;
    $("winOverlay").hidden = false;
  },
};

const game = new Game(canvas, music, ui);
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

// Gestures share the playfield, but never steal the primary steering pointer.
const canPlay=()=>game.running&&!game.paused&&!game.pendingEvolve&&!game.over&&!game.won;
const controls=new TouchControls({
 steer(x,y){game.setSteering(x,y);music.setTouch(x/Math.max(1,innerWidth),y/Math.max(1,innerHeight),true);},
 stop(){game.releaseSteering();music.setTouch(.5,.5,false);},
 dash(x,y){if(!canPlay())return;const p=game.player,w=game._screenToWorld(x,y);game.tryDash(Math.hypot(w.x-p.x,w.y-p.y)>3?Math.atan2(w.y-p.y,w.x-p.x):p.face);},
 shield(){if(canPlay())game.tryShield();}
});
function resetSteering(){controls.reset();game.releaseSteering(true);}
canvas.addEventListener("pointerdown",e=>{
 if(!canPlay())return;
 if(e.pointerType==="mouse"&&e.button!==0){if(e.button===2){e.preventDefault();game.tryShield();}return;}
 e.preventDefault();controls.down(e.pointerId,e.clientX,e.clientY,performance.now());
 try{canvas.setPointerCapture(e.pointerId);}catch{}
});
canvas.addEventListener("pointermove",e=>{if(game.running&&!game.paused&&!game.over&&!game.won)controls.move(e.pointerId,e.clientX,e.clientY);},{passive:true});
canvas.addEventListener("pointerup",e=>controls.up(e.pointerId,performance.now()));
for(const event of ["pointercancel","lostpointercapture"])canvas.addEventListener(event,e=>controls.up(e.pointerId,performance.now(),true));
addEventListener("blur",resetSteering);
addEventListener("keydown", (e) => {
  game.keys[e.key.toLowerCase()] = true;
  if (e.code === "Space") { e.preventDefault(); game.tryDash(); }
  if (e.key.toLowerCase() === "f" || e.key.toLowerCase() === "shift") game.tryShield();
  if (e.key.toLowerCase() === "m") toggleMute();
  if (e.key.toLowerCase() === "p") togglePause();
});
addEventListener("keyup", (e) => { game.keys[e.key.toLowerCase()] = false; });
addEventListener("contextmenu", (e) => {
  if (canPlay()||game.pendingEvolve) e.preventDefault();
});
function toggleMute() {
  music.ensure();
  const m = music.toggleMute();
  $("muteBtn").textContent = m ? "🔇 muted" : "🔊 music";
  if (!m) ui.toast("Everyday-shooter rule: <b>eating = guitar</b>. Feast to build the track.");
}
function togglePause() {
  if (!game.running || game.over || game.won || game.pendingEvolve) return;
  game.paused = !game.paused;resetSteering();music.setBossTell(0);
  $("pauseOverlay").hidden = !game.paused;
  $("pauseBtn").textContent = game.paused ? "▶ resume" : "⏸ pause";
}

function beginGame() {
  resetSteering();
  lastInventory="";$("mutationStrip").replaceChildren();$("mutationStrip").hidden=true;
  music.ensure();
  if (music.ctx.state === "suspended") music.ctx.resume();
  $("menuOverlay").hidden = true;
  $("overOverlay").hidden = true;
  $("winOverlay").hidden = true;
  $("pauseOverlay").hidden = true;
  game.paused = false;
  $("evolveOverlay").hidden=true; $("pauseBtn").textContent="⏸ pause";
  game.start(0);
  ui.toast("Hold to swim · Second-finger tap: dash · Second-finger hold: shield");
}

bindChoiceButton($("skipMutationBtn"),()=>{if(game.skipMutation())$("evolveOverlay").hidden=true;});
$("playBtn").onclick = beginGame;
$("retryBtn").onclick = beginGame;
$("retryBtn2").onclick = beginGame;
$("howBtn").onclick = () => { $("howPanel").hidden = !$("howPanel").hidden; };
$("muteBtn").onclick = toggleMute;
$("pauseBtn").onclick = togglePause;
$("resumeBtn").onclick = togglePause;
$("quitBtn").onclick = () => { game.running = false; resetSteering();music.setBoss(false); $("pauseOverlay").hidden = true; $("menuOverlay").hidden = false; };

document.addEventListener("visibilitychange", () => {
  if(document.hidden)resetSteering();
  if (document.hidden && game.running && !game.over && !game.paused) togglePause();
});

// idle menu backdrop: slow canvas drift before play
game.resize();

if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(console.warn);
