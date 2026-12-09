/* FLUX wiring — menus, HUD, input, music visualizer. */
import { FluxMusic, ZONE_SCORES } from "./audio.js";
import { Game } from "./game.js";

const $ = (id) => document.getElementById(id);
const canvas = $("gameCanvas");
const music = new FluxMusic();

let lastHud = 0;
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
    $("evoStatus").textContent = "DNA LV "+s.mutationLevel+" · "+Math.floor(s.dnaXP)+"/"+s.dnaNeeded+" energy";
    $("growthStatus").textContent="DEPTH GROWTH · "+s.stage+"/"+s.stages;
    // stage pips grow with the expanded evolution track
    const pips = $("stagePips");
    if (pips.children.length !== s.stages) {
      pips.innerHTML = "";
      for (let i = 0; i < s.stages; i++) pips.appendChild(document.createElement("i"));
    }
    [...pips.children].forEach((el, i) => el.classList.toggle("on", i < s.stage));
    // depth pressure readout
    const mm = Math.floor(s.depthTime / 60), ss = Math.floor(s.depthTime % 60).toString().padStart(2, "0");
    $("pressLv").textContent = s.overpressure>0?`CRITICAL · ${mm}:${ss}`:s.pressure > 0 ? `PRESSURE ${s.pressure}/${s.maxPressure} · ${mm}:${ss}` : `settled · ${mm}:${ss}`;
    $("pressBar").style.width = `${Math.min(100, (s.pressure / s.maxPressure) * 100)}%`;
    $("pressBar").classList.toggle("hot", s.pressure >= 3);
    $("keyEl").textContent = `🎸 ${s.key}`;
    $("dashBar").style.width = `${Math.round(s.dashFrac * 100)}%`;
    $("wpnEl").textContent=s.weapon?"AUTO · "+s.weapon:"No weapons";
    $("healthBar").style.width=(100*s.hp/s.maxHp)+"%";
    $("healthText").textContent="VITALITY "+Math.ceil(s.hp)+"/"+s.maxHp;
    $("objective").textContent=s.bossName?s.bossName:s.gateReady?"DIVE OPEN · stay or descend":s.formRewardPending?"Guardian defeated · claim form":"Fill growth nodes to summon guardian";
    $("bossWrap").hidden=!s.bossName;
    $("bossBar").style.width=(s.bossName?100*s.bossHp/s.bossMaxHp:0)+"%";
    $("nutrition").textContent="Food energy ×"+s.energyMul.toFixed(2);
    const shield=$("zapBtn"),dash=$("dashBtn");
    shield.disabled=s.shieldCd>0;shield.textContent=s.shieldT>0?"BLOCK":s.shieldCd>0?s.shieldCd.toFixed(1):"SHIELD";
    dash.disabled=s.dashCd>0;dash.textContent=s.dashCd>0?s.dashCd.toFixed(1):"DASH";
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
    $("evoHeading").textContent=type==="form"?"Metamorphosis":"New adaptation";
    $("evoPrompt").textContent=type==="form"?"Guardian defeated! Choose your new body plan and unlock the dive.":"Choose one biological component.";
    const ov = $("evolveOverlay"), box = $("evolveCards");
    box.innerHTML = "";
    picks.forEach((m) => {
      const d = document.createElement("button");
      d.className = "mut-card";
      d.innerHTML = `<div class="glyph">${m.glyph}</div><h4>${m.name}</h4><p>${m.desc}</p>`;
      d.onclick = () => { ov.hidden = true; game.chooseMutation(m); };
      box.appendChild(d);
    });
    ov.hidden = false;
  },
  over(score, maxCombo, zone) {
    $("finalScore").textContent = score.toLocaleString();
    $("finalStats").textContent = `Max melody x${maxCombo} · reached depth ${zone + 1} of ${ZONE_SCORES.length}`;
    $("overOverlay").hidden = false;
  },
  win(score) {
    $("winScore").textContent = score.toLocaleString();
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
  game.beatPulse = 1;
};
music.onPluck = (label) => {
  const trail = $("noteTrail");
  const b = document.createElement("b");
  b.textContent = label.replace("-1", "");
  trail.prepend(b);
  while (trail.children.length > 7) trail.lastChild.remove();
};

// input — pointer steers (flow-style), click / space dashes
canvas.addEventListener("pointermove", (e) => { game.pointer.x = e.clientX; game.pointer.y = e.clientY; }, { passive: true });
canvas.addEventListener("pointerdown", (e) => {
  game.pointer.x = e.clientX; game.pointer.y = e.clientY;
  if(e.pointerType==="mouse"&&e.button===0)game.tryDash();
});
addEventListener("keydown", (e) => {
  game.keys[e.key.toLowerCase()] = true;
  if (e.code === "Space") { e.preventDefault(); game.tryDash(); }
  if (e.key.toLowerCase() === "f" || e.key.toLowerCase() === "shift") game.tryShield();
  if (e.key.toLowerCase() === "m") toggleMute();
  if (e.key.toLowerCase() === "p") togglePause();
});
addEventListener("keyup", (e) => { game.keys[e.key.toLowerCase()] = false; });
addEventListener("contextmenu", (e) => {
  if (game.running && !game.paused && !game.over) { e.preventDefault(); game.tryShield(); }
});
$("zapBtn").onclick = (e) => { e.stopPropagation(); game.tryShield(); };
$("dashBtn").onclick=(e)=>{e.stopPropagation();game.tryDash();};
// touch drag steering
canvas.addEventListener("touchmove", (e) => {
  const t = e.touches[0];
  if (t) { game.pointer.x = t.clientX; game.pointer.y = t.clientY; }
}, { passive: true });

function toggleMute() {
  music.ensure();
  const m = music.toggleMute();
  $("muteBtn").textContent = m ? "🔇 muted" : "🔊 music";
  if (!m) ui.toast("Everyday-shooter rule: <b>eating = guitar</b>. Feast to build the track.");
}
function togglePause() {
  if (!game.running || game.over || game.pendingEvolve) return;
  game.paused = !game.paused;
  $("pauseOverlay").hidden = !game.paused;
  $("pauseBtn").textContent = game.paused ? "▶ resume" : "⏸ pause";
}

function beginGame() {
  music.ensure();
  if (music.ctx.state === "suspended") music.ctx.resume();
  $("menuOverlay").hidden = true;
  $("overOverlay").hidden = true;
  $("winOverlay").hidden = true;
  $("pauseOverlay").hidden = true;
  game.paused = false;
  $("evolveOverlay").hidden=true; $("pauseBtn").textContent="⏸ pause";
  game.start(0);
  ui.toast("Eat to evolve. Weapons fire automatically. Dash or shield to survive.");
}

$("playBtn").onclick = beginGame;
$("retryBtn").onclick = beginGame;
$("retryBtn2").onclick = beginGame;
$("howBtn").onclick = () => { $("howPanel").hidden = !$("howPanel").hidden; };
$("muteBtn").onclick = toggleMute;
$("pauseBtn").onclick = togglePause;
$("resumeBtn").onclick = togglePause;
$("quitBtn").onclick = () => { game.running = false; $("pauseOverlay").hidden = true; $("menuOverlay").hidden = false; };

document.addEventListener("visibilitychange", () => {
  if (document.hidden && game.running && !game.over && !game.paused) togglePause();
});

// idle menu backdrop: slow canvas drift before play
game.resize();

if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(console.warn);
