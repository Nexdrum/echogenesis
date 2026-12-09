/* FLUX game core — flow-like eat / evolve / dive. Canvas 2D, additive glow. */
import { ZONE_SCORES } from "./audio.js";

export const ZONE_ART = [
  { sky: ["#0b3b5e", "#061a30", "#02060f"], fog: "rgba(90,200,255,0.05)", mote: "#9fdcff", food: [0.42, 0.5, 0.13], gate: "#5df2c8" },
  { sky: ["#1b2a6b", "#0d1540", "#030512"], fog: "rgba(140,140,255,0.06)", mote: "#b9b9ff", food: [0.62, 0.78, 0.85], gate: "#9f8fff" },
  { sky: ["#3a1a5e", "#170b33", "#05030f"], fog: "rgba(200,120,255,0.07)", mote: "#e0b3ff", food: [0.78, 0.86, 0.55], gate: "#ff9ff3" },
  { sky: ["#4a0f24", "#1c0716", "#070208"], fog: "rgba(255,90,120,0.06)", mote: "#ff9db1", food: [0.0, 0.07, 0.95], gate: "#ff6b81" },
  { sky: ["#0c4a44", "#072a33", "#020a10"], fog: "rgba(93,242,200,0.07)", mote: "#a8ffe9", food: [0.35, 0.5, 0.12], gate: "#ffd479" },
  { sky: ["#5e1a0b", "#2a0d08", "#070203"], fog: "rgba(255,120,40,0.07)", mote: "#ffb37a", food: [0.02, 0.09, 0.55], gate: "#ffb347" },
  { sky: ["#274b63", "#12293d", "#040a12"], fog: "rgba(190,240,255,0.07)", mote: "#cdeffb", food: [0.52, 0.58, 0.13], gate: "#bdf3ff" },
  { sky: ["#160a24", "#0a0512", "#020104"], fog: "rgba(160,60,220,0.08)", mote: "#c99aff", food: [0.75, 0.85, 0.95], gate: "#ff4d6d" },
];

export const MUTATIONS = [
  { id: "fins",   glyph: "🌊", name: "Swift Fins",  desc: "+14% swim speed, +20% dash recharge", apply(p) { p.speedMul *= 1.14; p.dashCdMul *= 0.8; } },
  { id: "maw",    glyph: "🌀", name: "Wide Maw",    desc: "+22% mouth size, eat slightly bigger prey", apply(p) { p.mawMul *= 1.22; } },
  { id: "spines", glyph: "🗡️", name: "Prism Spines", desc: "Hunters that bite you take heavy damage", apply(p) { p.spines += 1; } },
  { id: "sonar",  glyph: "🎵", name: "Chorus Sonar", desc: "Nearby motes drift toward you; notes linger", apply(p) { p.lure += 1; } },
  { id: "ghost",  glyph: "👻", name: "Ghost Veil",   desc: "Hunters notice you much later", apply(p) { p.stealth += 1; } },
  { id: "heart",  glyph: "💚", name: "Deep Heart",   desc: "+40 mass of bulk, heal now", apply(p) { p.mass += 40; } },
  { id: "pulse",  glyph: "🫧", name: "Pulse Gland",  desc: "ACTIVE weapon (F / right-click / ZAP): shockwave blast. Re-pick to amplify", apply(p) { if (!p.arsenal) p.arsenal = {}; p.arsenal.pulse = (p.arsenal.pulse || 0) + 1; p.weapon = "pulse"; p.weaponCd = 0; } },
  { id: "rail",   glyph: "🔱", name: "Rail Spike",   desc: "ACTIVE weapon (F / right-click / ZAP): piercing beam shot. Re-pick to amplify", apply(p) { if (!p.arsenal) p.arsenal = {}; p.arsenal.rail = (p.arsenal.rail || 0) + 1; p.weapon = "rail"; p.weaponCd = 0; } },
  { id: "needle", glyph: "🎯", name: "Needler Symbiote", desc: "PASSIVE: auto-fires seeking spines at nearby threats. Stacks", apply(p) { p.needler = (p.needler || 0) + 1; } },
  { id: "over",   glyph: "⚡", name: "Overcharge",    desc: "-25% weapon + dash cooldowns, faster needler", apply(p) { p.coolMul = (p.coolMul || 1) * 0.75; p.dashCdMul *= 0.85; } },
];

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };

export function massToR(mass) { return 10 + Math.sqrt(Math.max(1, mass)) * 2.1; }

export class Game {
  constructor(canvas, music, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.music = music;
    this.ui = ui; // {hud, toast, evolve, over, win}
    this.running = false;
    this.paused = false;
    this.time = 0;
    this.zone = 0;
    this.score = 0;
    this.eatenMass = 0;
    this.combo = 0;
    this.comboT = 0;
    this.maxCombo = 0;
    this.beatPulse = 0;
    this.over = false;
    this.won = false;
    this.ascendT = 0;

    this.pointer = { x: innerWidth / 2, y: innerHeight / 2, down: false };
    this.keys = {};
    this.cam = { x: 0, y: 0, zoom: 1 };

    this.player = null;
    this.foods = []; this.critters = []; this.particles = [];
    this.floaters = []; this.motes = []; this.gates = [];
    this.shots = []; this.rings = []; this.beams = [];
    this.world = 2800;
    this.evolveAt = [60, 140, 260, 420, 620, 850, 1150];
    this.apexMass = 800;
    this.pendingEvolve = false;
    // depth pressure: lingering draws teeth. Diving resets the clock.
    this.depthTime = 0;
    this.pressure = 0;
    this.pressGraceSec = 35;
    this.pressTickSec = 30;
    this.maxPressure = 6;
    this._trickleT = 0;
    this._apexToast = false;
    this._smallToastCd = 0;
  }

  resize() {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(innerWidth * dpr);
    this.canvas.height = Math.floor(innerHeight * dpr);
    this.dpr = dpr;
  }

  start(zone = 0) {
    this.resize();
    this.zone = zone;
    this.score = 0; this.eatenMass = 0;
    this.combo = 0; this.maxCombo = 0;
    this.over = false; this.won = false; this.ascendT = 0;
    this.time = 0;
    this.depthTime = 0; this.pressure = 0; this._trickleT = 0;
    this._apexToast = false; this._smallToastCd = 0;
    this.world = 2600 + zone * 350;
    this.player = {
      kind: "player", x: this.world / 2, y: this.world / 2, vx: 0, vy: 0,
      mass: 28, r: massToR(28), face: 0, trail: [],
      dashT: 0, dashCd: 0, iframes: 0,
      speedMul: 1, mawMul: 1, dashCdMul: 1, spines: 0, lure: 0, stealth: 0,
      stage: 1, muts: [], wob: Math.random() * 10,
      dashing: 0,
      arsenal: {}, weapon: null, weaponCd: 0, coolMul: 1, needler: 0, needleT: 1,
    };
    this._syncR(this.player);
    this.cam.x = this.player.x; this.cam.y = this.player.y;
    this._buildWorld();
    this.music.setZone(zone);
    this.running = true; this.paused = false;
    this._runId = (this._runId || 0) + 1;
    const myRun = this._runId;
    this.loopT = performance.now();
    const tick = (t) => { if (myRun === this._runId) this._frame(t); };
    requestAnimationFrame(tick);
  }

  _buildWorld() {
    const z = this.zone;
    this.foods = []; this.critters = []; this.particles = []; this.floaters = [];
    this.motes = [];
    for (let i = 0; i < 130; i++) this.motes.push({ x: Math.random() * this.world, y: Math.random() * this.world, s: rand(1, 3), p: rand(0, 9), z: rand(0.2, 0.6) });
    const foodN = 88 + z * 12;
    for (let i = 0; i < foodN; i++) this.foods.push(this._mkFood(true));
    // starter cluster so the first seconds feel rewarding (flow-like)
    if (this.player) {
      for (let i = 0; i < 12; i++) {
        const f = this._mkFood(true);
        f.x = clamp(this.player.x + rand(-320, 320), 60, this.world - 60);
        f.y = clamp(this.player.y + rand(-320, 320), 60, this.world - 60);
        this.foods.push(f);
      }
    }
    const comp = [
      ["grazer", Math.min(24, 10 + z * 2)],
      ["hunter", z === 0 ? 4 : Math.min(12, 3 + z * 2)],
      ["lancer", z >= 1 ? Math.min(8, z + 1) : 0],
      ["urchin", z >= 2 ? Math.min(5, 1 + Math.floor(z / 2)) : 0],
      ["mite", z >= 2 ? 6 + z : 0],
      ["leviathan", z >= 3 ? (z >= 5 ? 2 : 1) : 0],
    ];
    for (const [kind, n] of comp) {
      if (kind === "mite") {
        // mites arrive as a choir pack clustered together
        const cx = rand(this.world * 0.25, this.world * 0.75), cy = rand(this.world * 0.25, this.world * 0.75);
        for (let i = 0; i < n; i++) {
          const m = this._mkCritter("mite");
          m.x = clamp(cx + rand(-160, 160), 60, this.world - 60);
          m.y = clamp(cy + rand(-160, 160), 60, this.world - 60);
          this.critters.push(m);
        }
      } else {
        for (let i = 0; i < n; i++) this.critters.push(this._mkCritter(kind));
      }
    }
    const LAST = ZONE_SCORES.length - 1;
    this.gates = [];
    if (z < LAST) {
      for (let i = 0; i < 2; i++) {
        this.gates.push({
          x: rand(this.world * 0.2, this.world * 0.8), y: rand(this.world * 0.2, this.world * 0.8),
          r: 52, chan: 0, seed: rand(0, 9),
        });
      }
      // first gate always within easy reach so diving is discoverable
      if (this.player) {
        this.gates[0].x = clamp(this.player.x + 420, 120, this.world - 120);
        this.gates[0].y = clamp(this.player.y - 260, 120, this.world - 120);
      }
    } else {
      // ascension gate in the middle of the core
      this.gates.push({ x: this.world / 2 + 500, y: this.world / 2 - 300, r: 64, chan: 0, seed: 1, ascension: true });
    }
  }

  _mkFood(anywhere = false) {
    const art = ZONE_ART[this.zone];
    const palette = art.food;
    const huePick = palette[Math.floor(Math.random() * palette.length)];
    const mass = rand(2, this.zone >= 3 ? 11 : 7);
    return {
      kind: "food", x: rand(60, this.world - 60), y: rand(60, this.world - 60),
      vx: rand(-14, 14), vy: rand(-14, 14),
      mass, r: 5 + Math.sqrt(mass) * 2.2,
      hue: (huePick + rand(-0.03, 0.03) + 1) % 1,
      pulse: rand(0, 9), wob: rand(0, 9),
      born: this.time,
    };
  }

  _mkCritter(kind) {
    const edge = () => rand(200, this.world - 200);
    let mass;
    if (kind === "grazer") mass = rand(14, 60 + this.zone * 22);
    else if (kind === "hunter") mass = this.zone === 0 ? rand(30, 72) : rand(50, 130 + this.zone * 55);
    else if (kind === "lancer") mass = rand(40, 95 + this.zone * 22);
    else if (kind === "urchin") mass = rand(60, 150 + this.zone * 28);
    else if (kind === "mite") mass = rand(5, 12);
    else mass = rand(700, 1100 + this.zone * 60); // leviathan
    const e = {
      kind, x: edge(), y: edge(), vx: 0, vy: 0,
      mass, r: massToR(mass), face: rand(0, TAU),
      seed: rand(0, 100), wob: rand(0, 9),
      stateT: 0, tx: edge(), ty: edge(), biteCd: 0, flash: 0,
      mode: "stalk", modeT: 0, lungeCd: rand(1, 2), lx: 1, ly: 0,
      biteThresh: kind === "urchin" ? 0.7 : kind === "lancer" ? 1.0 : 1.04,
      biteMul: kind === "urchin" ? 2.0 : kind === "lancer" ? 1.25 : 1,
      hue: kind === "grazer" ? rand(0.3, 0.55)
        : kind === "hunter" ? rand(0.95, 1.05) % 1
        : kind === "lancer" ? rand(0.55, 0.65)
        : kind === "urchin" ? rand(0.0, 0.08)
        : kind === "mite" ? rand(0.12, 0.2)
        : rand(0.55, 0.7),
    };
    this._syncR(e);
    // ensure not spawning on top of player
    if (this.player && dist2(e.x, e.y, this.player.x, this.player.y) < 500 * 500) { e.x = this.world - e.x; e.y = this.world - e.y; }
    // hostiles shouldn't start much bigger than a new player (fair entry)
    if ((kind === "hunter" || kind === "lancer" || kind === "urchin") && this.player && e.mass > this.player.mass * 4.5) { e.mass = this.player.mass * rand(1.6, 3.2); this._syncR(e); }
    return e;
  }
  _syncR(e) { e.r = massToR(e.mass); }

  tryDash() {
    const p = this.player;
    if (!p || this.paused || this.over || this.pendingEvolve) return;
    if (p.dashCd > 0) return;
    p.dashT = 0.22; p.dashCd = 2.6 * p.dashCdMul; p.dashing = 1;
    p.iframes = Math.max(p.iframes, 0.3);
    const s = 620;
    p.vx += Math.cos(p.face) * s; p.vy += Math.sin(p.face) * s;
    this.music.dash();
    this._burst(p.x, p.y, "#9ff5ff", 14, 260);
  }

  tryWeapon() {
    const p = this.player;
    if (!p || this.paused || this.over || this.pendingEvolve || !p.weapon) {
      if (p && !p.weapon && this._smallToastCd <= 0) {
        this._smallToastCd = 4;
        this.ui.toast("No weapon yet — evolve a <b>Pulse Gland</b> or <b>Rail Spike</b>");
      }
      return;
    }
    if (p.weaponCd > 0) return;
    const cdMul = p.coolMul || 1;
    if (p.weapon === "pulse") {
      const lvl = p.arsenal.pulse || 1;
      const R = 200 + 45 * lvl, dmg = 30 + 25 * lvl;
      p.weaponCd = Math.max(2.5, (9 - 1.2 * lvl)) * cdMul;
      this.music.blast();
      this.rings.push({ x: p.x, y: p.y, r: p.r, grow: R * 3.2, life: 0.45, max: 0.45, color: "#9ff5ff" });
      this._burst(p.x, p.y, "#bdf3ff", 40, R * 2.4);
      for (const e of [...this.critters]) {
        const rr = R + e.r * 0.5;
        if (dist2(p.x, p.y, e.x, e.y) < rr * rr) {
          const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
          const kb = 560 / Math.sqrt(Math.max(1, e.mass) / 20);
          this._damageCritter(e, dmg, (e.x - p.x) / d * kb, (e.y - p.y) / d * kb);
        }
      }
      p.vx *= 0.6; p.vy *= 0.6;
    } else if (p.weapon === "rail") {
      const lvl = p.arsenal.rail || 1;
      const range = 560, dmg = 45 + 35 * lvl;
      p.weaponCd = 5.5 * cdMul;
      this.music.zapFire();
      const x2 = p.x + Math.cos(p.face) * range, y2 = p.y + Math.sin(p.face) * range;
      this.beams.push({ x1: p.x, y1: p.y, x2, y2, life: 0.3, max: 0.3 });
      this._burst(x2, y2, "#ffe08a", 16, 260);
      for (const e of [...this.critters]) {
        // distance from segment p -> beam tip
        const dx = x2 - p.x, dy = y2 - p.y;
        const len2 = dx * dx + dy * dy || 1;
        const t = clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / len2, 0, 1);
        const cx = p.x + dx * t, cy = p.y + dy * t;
        if (dist2(e.x, e.y, cx, cy) < (e.r * 0.7 + 20) ** 2) {
          this._damageCritter(e, dmg, dx * 1.4, dy * 1.4);
        }
      }
    }
  }

  _fireNeedle() {
    const p = this.player;
    // nearest hostile-ish critter within range
    let best = null, bd = 560 * 560;
    for (const e of this.critters) {
      if (e.kind === "grazer") continue;
      const d2 = dist2(p.x, p.y, e.x, e.y);
      if (d2 < bd) { bd = d2; best = e; }
    }
    if (!best) return;
    const lvl = p.needler || 1;
    const a = Math.atan2(best.y - p.y, best.x - p.x);
    const speed = 720;
    this.shots.push({
      x: p.x, y: p.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      speed, r: 5, dmg: 14 + 8 * lvl, life: 1.4, homing: true, target: best, pierce: false,
    });
    this.music.needle();
  }

  _damageCritter(e, dmg, kvx, kvy) {
    e.mass -= dmg;
    e.flash = 1;
    const kbScale = 1 / (1 + e.mass / 120);
    e.vx += kvx * kbScale; e.vy += kvy * kbScale;
    if (e.mass <= 4) this._killCritter(e, true);
    else this._syncR(e);
  }

  _killCritter(e, byWeapon) {
    e.mass = 0; // swept by the dead-filter in _ai
    this._burst(e.x, e.y, "#ffffff", 26, 420);
    this._burst(e.x, e.y, "#ffd479", 14, 300);
    if (byWeapon) {
      // weapon kills feed the song too (Everyday Shooter rule) + drop meat orbs
      this.combo += 1; this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.comboT = 2.4;
      this.music.setCombo(this.combo);
      this.music.eat({ hue01: e.hue ?? 0.4, size01: 0.7, combo: this.combo });
      this.eatenMass += 12;
      this._floater(e.x, e.y - 14, "SNIPE", "#ffe08a");
      const orbs = e.kind === "leviathan" ? 6 : 3;
      for (let i = 0; i < orbs; i++) {
        this.foods.push({
          kind: "food", x: e.x + rand(-30, 30), y: e.y + rand(-30, 30),
          vx: rand(-60, 60), vy: rand(-60, 60),
          mass: 6, r: 5 + Math.sqrt(6) * 2.2,
          hue: (e.hue ?? 0.4), pulse: rand(0, 9), wob: rand(0, 9), born: this.time,
        });
      }
    }
  }

  _spawnPressureBeast() {
    // hostile appropriate to this depth, spawned at the edges, away from the player
    const p = this.player, z = this.zone;
    const pool = z >= 5 ? ["hunter", "hunter", "lancer", "lancer", "urchin"]
      : z >= 3 ? ["hunter", "hunter", "lancer", "urchin", "mite"]
      : z >= 1 ? ["hunter", "hunter", "lancer"]
      : ["hunter", "hunter"];
    const kind = pool[Math.floor(Math.random() * pool.length)];
    const e = this._mkCritter(kind);
    for (let tries = 0; tries < 8; tries++) {
      e.x = rand(80, this.world - 80); e.y = rand(80, this.world - 80);
      if (dist2(e.x, e.y, p.x, p.y) > 650 * 650) break;
    }
    // pressure beasts arrive hungry: slightly above the curve
    e.mass *= 1 + this.pressure * 0.08;
    this._syncR(e);
    this.critters.push(e);
    this._burst(e.x, e.y, "#ff4d6d", 10, 200);
  }

  dive() {
    const LAST = ZONE_SCORES.length - 1;
    if (this.zone >= LAST) { this._beginAscension(); return; }
    const from = this.zone;
    this.zone++;
    this.world = 2600 + this.zone * 350;
    // diving resets the pressure clock — the core risk/reward trade
    this.depthTime = 0; this.pressure = 0; this._trickleT = 0;
    // keep player, move to center-ish, heal a little, keep mutations + weapons
    const p = this.player;
    p.x = this.world / 2; p.y = this.world / 2; p.vx = 0; p.vy = 0;
    p.mass += 25; this._syncR(p);
    this.cam.x = p.x; this.cam.y = p.y;
    this._buildWorldKeepPlayer();
    this.music.setZone(this.zone);
    this.music.chime("dive");
    this.ui.toast(`${ZONE_SCORES[from].name} → ${ZONE_SCORES[this.zone].name}<br><span style="opacity:.7">${ZONE_SCORES[this.zone].sub}</span>`);
    this.ui.hud(this._hudState());
  }
  _buildWorldKeepPlayer() {
    this._buildWorld();
  }

  _beginAscension() {
    if (this.won) return;
    this.won = true;
    this.music.chime("win");
    this._burst(this.player.x, this.player.y, "#ffffff", 120, 700);
    this._burst(this.player.x, this.player.y, "#ffd479", 80, 500);
    setTimeout(() => this.ui.win(this._scoreTotal()), 1400);
  }

  _scoreTotal() {
    return Math.floor(this.eatenMass + this.maxCombo * 25 + this.zone * 400 + (this.player ? this.player.mass : 0));
  }
  _hudState() {
    const p = this.player;
    const next = this.evolveAt.find((m) => m > p.mass) ?? this.evolveAt[this.evolveAt.length - 1] * 1.5;
    const prev = [...this.evolveAt].reverse().find((m) => m <= p.mass) ?? 0;
    const dna = clamp((p.mass - prev) / Math.max(1, next - prev), 0, 1);
    const wname = !p.weapon ? null : p.weapon === "pulse"
      ? `🫧 Pulse Lv${p.arsenal.pulse}` : `🔱 Rail Lv${p.arsenal.rail}`;
    const wcd = p.coolMul * (p.weapon === "pulse" ? Math.max(0, 9 - 1.2 * p.arsenal.pulse) : 5.5);
    return {
      zone: this.zone, zoneName: ZONE_SCORES[this.zone].name, zoneSub: ZONE_SCORES[this.zone].sub,
      mass: p.mass, stage: p.stage, stages: this.evolveAt.length + 1, dna, combo: this.combo,
      score: this._scoreTotal(), muts: p.muts.map((m) => m.glyph).join(" "),
      dashFrac: 1 - clamp(p.dashCd / (2.6 * p.dashCdMul), 0, 1),
      key: this.music.keyLabel(),
      pressure: this.pressure, maxPressure: this.maxPressure,
      depthTime: this.depthTime, pressGrace: this.pressGraceSec, pressTick: this.pressTickSec,
      weapon: wname, weaponReady: p.weaponCd <= 0,
      weaponCd: Math.max(0, p.weaponCd), weaponCdMax: wcd,
      needler: p.needler || 0,
    };
  }

  // ---------- simulation ----------
  _frame(now) {
    if (!this.running) return;
    let dt = (now - this.loopT) / 1000;
    this.loopT = now;
    dt = Math.min(0.05, dt);
    if (!this.paused && !this.pendingEvolve) {
      // fixed-ish substeps for stable collisions
      const steps = dt > 0.02 ? 2 : 1;
      for (let i = 0; i < steps; i++) this._step(dt / steps);
    }
    this._render();
    if (this.running) {
      const myRun = this._runId;
      requestAnimationFrame((t) => { if (myRun === this._runId) this._frame(t); });
    }
  }

  _step(dt) {
    this.time += dt;
    const p = this.player;
    if (!p || this.over) return;
    this.beatPulse = Math.max(0, this.beatPulse - dt * 3);

    // combo decay
    if (this.combo > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) {
        this.combo = 0;
        this.music.setCombo(0);
      }
    }
    // ---- depth pressure: lingering draws teeth; diving resets the clock ----
    this.depthTime += dt;
    this._smallToastCd = Math.max(0, this._smallToastCd - dt);
    const over = Math.max(0, this.depthTime - this.pressGraceSec);
    const newPress = Math.min(this.maxPressure, Math.floor(over / this.pressTickSec));
    if (newPress > this.pressure) {
      this.pressure = newPress;
      this.music.alarm();
      this.ui.hurt();
      this._burst(p.x, p.y, "#ff4d6d", 30, 420);
      const msgs = [
        "The deep stirs… teeth gather at the edges",
        "Pressure rising — the water grows hungry",
        "Something ancient smells your song…",
        "The swarm thickens. Dive soon or feast fast",
        "MAXIMUM PRESSURE — the Maw itself is coming",
      ];
      this.ui.toast(`⚠️ PRESSURE ${this.pressure}/${this.maxPressure}<br><span style="opacity:.75">${msgs[Math.min(this.pressure - 1, msgs.length - 1)]}</span>`);
      // pressure wave spawns at the edges, never on top of the player
      for (let i = 0; i < Math.min(4, this.pressure + 1); i++) this._spawnPressureBeast();
    }
    // trickle: even between levels, loitering attracts company
    this._trickleT += dt;
    if (this._trickleT > 18 && this.pressure > 0) {
      this._trickleT = 0;
      const hostiles = this.critters.filter((c) => c.kind !== "grazer").length;
      if (hostiles < 8 + this.pressure * 2) this._spawnPressureBeast();
    }
    this.frenzy = 1 + this.pressure * 0.07;
    // weapon cooldown + needler symbiote
    p.weaponCd = Math.max(0, (p.weaponCd || 0) - dt);
    if ((p.needler || 0) > 0) {
      p.needleT -= dt * (p.coolMul < 1 ? 1.4 : 1);
      if (p.needleT <= 0) {
        p.needleT = Math.max(1.0, 2.6 - 0.5 * p.needler);
        this._fireNeedle();
      }
    }
    // pointer -> world target
    const w = this._screenToWorld(this.pointer.x, this.pointer.y);
    let ax = (w.x - p.x), ay = (w.y - p.y);
    const ad = Math.hypot(ax, ay) || 1;
    ax /= ad; ay /= ad;
    // WASD overrides/adds
    let kx = 0, ky = 0;
    if (this.keys["a"] || this.keys["arrowleft"]) kx -= 1;
    if (this.keys["d"] || this.keys["arrowright"]) kx += 1;
    if (this.keys["w"] || this.keys["arrowup"]) ky -= 1;
    if (this.keys["s"] || this.keys["arrowdown"]) ky += 1;
    if (kx || ky) { const kl = Math.hypot(kx, ky); ax = kx / kl; ay = ky / kl; }

    const speedBase = 295 * p.speedMul * clamp(26 / p.r, 0.55, 1.25);
    const arrive = clamp(ad / 220, 0.15, 1);
    const dashing = p.dashT > 0;
    const spd = speedBase * (0.45 + 0.55 * arrive) + (dashing ? 560 : 0);
    p.vx += (ax * spd - p.vx) * Math.min(1, dt * (dashing ? 10 : 4.2));
    p.vy += (ay * spd - p.vy) * Math.min(1, dt * (dashing ? 10 : 4.2));
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (Math.hypot(p.vx, p.vy) > 30) p.face = Math.atan2(p.vy, p.vx);
    p.dashT = Math.max(0, p.dashT - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.iframes = Math.max(0, p.iframes - dt);
    p.trail.unshift({ x: p.x, y: p.y });
    if (p.trail.length > 26) p.trail.pop();

    // lure: gentle attract
    if (p.lure > 0) {
      const R = 170 + p.lure * 60;
      for (const f of this.foods) {
        const d2 = dist2(f.x, f.y, p.x, p.y);
        if (d2 < R * R && d2 > 1) {
          const d = Math.sqrt(d2);
          f.x += (p.x - f.x) / d * dt * (90 + p.lure * 40);
          f.y += (p.y - f.y) / d * dt * (90 + p.lure * 40);
        }
      }
    }

    // foods drift
    for (const f of this.foods) {
      f.pulse += dt * 3;
      f.x += (f.vx + Math.sin(this.time * 0.9 + f.wob) * 12) * dt;
      f.y += (f.vy + Math.cos(this.time * 0.8 + f.wob) * 12) * dt;
      if (f.x < 30) f.vx = Math.abs(f.vx); if (f.x > this.world - 30) f.vx = -Math.abs(f.vx);
      if (f.y < 30) f.vy = Math.abs(f.vy); if (f.y > this.world - 30) f.vy = -Math.abs(f.vy);
    }

    // critters AI
    for (const e of this.critters) {
      e.wob += dt * 2; e.biteCd = Math.max(0, e.biteCd - dt); e.flash = Math.max(0, e.flash - dt * 4);
      this._ai(e, dt);
      e.x += e.vx * dt; e.y += e.vy * dt;
      e.x = clamp(e.x, 40, this.world - 40); e.y = clamp(e.y, 40, this.world - 40);
      if (Math.hypot(e.vx, e.vy) > 20) e.face = Math.atan2(e.vy, e.vx);
    }

    // ---- eating: player eats food / smaller critters ----
    const maw = p.r * (0.85 * p.mawMul + (dashing ? 0.3 : 0));
    const eatMul = 0.92 * p.mawMul + (dashing ? 0.22 : 0);
    for (let i = this.foods.length - 1; i >= 0; i--) {
      const f = this.foods[i];
      const rr = maw * 0.55 + f.r;
      if (dist2(p.x, p.y, f.x, f.y) < rr * rr) {
        this._eatFood(f);
        this.foods.splice(i, 1);
        // respawn elsewhere to keep the song going
        if (this.foods.length < 50 + this.zone * 8) this.foods.push(this._mkFood());
        else setTimeout(() => { if (this.running && !this.over) this.foods.push(this._mkFood()); }, 1200);
      }
    }
    for (let i = this.critters.length - 1; i >= 0; i--) {
      const e = this.critters[i];
      // player eats critter
      if (e.mass < p.mass * eatMul) {
        const rr = maw * 0.6 + e.r * 0.6;
        if (dist2(p.x, p.y, e.x, e.y) < rr * rr) {
          this._eatCritter(e);
          this.critters.splice(i, 1);
          setTimeout(() => { if (this.running && !this.over && this.critters.length < 20 + this.zone * 6) this.critters.push(this._mkCritter(e.kind === "leviathan" || e.kind === "urchin" ? "grazer" : e.kind)); }, 2500);
          continue;
        }
      }
      // critter eats / bites player
      if (p.iframes <= 0 && e.mass > p.mass * (e.biteThresh ?? 1.04) && e.biteCd <= 0) {
        const rr = e.r * 0.75 + p.r * 0.55;
        if (dist2(p.x, p.y, e.x, e.y) < rr * rr) {
          e.biteCd = 1.1;
          const dmg = (e.mass * 0.07 + 6) * (e.biteMul ?? 1);
          p.mass = Math.max(5, p.mass - dmg);
          this._syncR(p);
          p.iframes = 1.2;
          const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
          p.vx += dx / d * 460; p.vy += dy / d * 460;
          this.combo = 0; this.music.setCombo(0);
          this.music.hurt();
          this._burst(p.x, p.y, "#ff6b81", 22, 380);
          this.ui.hurt();
          this._floater(p.x, p.y - 20, "OUCH", "#ff6b81");
          if (p.spines > 0) {
            e.mass -= dmg * (0.5 + p.spines * 0.35); e.flash = 1;
            this._burst(e.x, e.y, "#ffd479", 16, 300);
            if (e.mass <= 4) { this.critters.splice(i, 1); this._burst(e.x, e.y, "#fff", 30, 420); }
            else this._syncR(e);
          }
          if (p.mass <= 8) return this._die();
        }
      }
    }

    // ---- player projectiles (needler spines) ----
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.life -= dt;
      // gentle homing for needles
      if (s.homing && s.target && s.target.mass > 1) {
        const dx = s.target.x - s.x, dy = s.target.y - s.y, d = Math.hypot(dx, dy) || 1;
        s.vx += (dx / d * s.speed - s.vx) * Math.min(1, dt * 5);
        s.vy += (dy / d * s.speed - s.vy) * Math.min(1, dt * 5);
      }
      s.x += s.vx * dt; s.y += s.vy * dt;
      let dead = s.life <= 0 || s.x < 0 || s.x > this.world || s.y < 0 || s.y > this.world;
      if (!dead) {
        for (const e of this.critters) {
          if (e.mass <= 1 || (s.hit && s.hit.has(e))) continue;
          const rr = e.r * 0.7 + s.r;
          if (dist2(s.x, s.y, e.x, e.y) < rr * rr) {
            this._damageCritter(e, s.dmg, s.vx, s.vy);
            this._burst(s.x, s.y, "#ffe08a", 6, 160);
            if (s.pierce) { (s.hit = s.hit || new Set()).add(e); }
            else { dead = true; }
            break;
          }
        }
      }
      if (dead) this.shots.splice(i, 1);
    }

    // gates channel
    for (const g of this.gates) {
      const inside = dist2(p.x, p.y, g.x, g.y) < g.r * g.r;
      if (inside) {
        if (g.ascension && p.mass < this.apexMass) {
          // too small to ascend — the gate refuses
          if (this._smallToastCd <= 0) {
            this._smallToastCd = 4;
            this._floater(p.x, p.y - 26, `need ${this.apexMass} mass to ASCEND`, "#ffd479");
          }
          g.chan = 0;
        } else {
          g.chan += dt;
          if (g.ascension) {
            this.ascendT += dt;
            if (this.ascendT > 0.1) this._burst(p.x, p.y, "#ffffff", 2, 120);
            if (g.chan > 1.6) { this.dive(); break; }
          } else if (g.chan > 0.9) { this.dive(); break; }
        }
      } else { g.chan = Math.max(0, g.chan - dt * 2); if (g.ascension) this.ascendT = 0; }
    }

    // camera
    const zoomT = clamp(1.25 - p.r / 130, 0.62, 1.15);
    this.cam.zoom += (zoomT - this.cam.zoom) * Math.min(1, dt * 2);
    this.cam.x += (p.x - this.cam.x) * Math.min(1, dt * 3.2);
    this.cam.y += (p.y - this.cam.y) * Math.min(1, dt * 3.2);

    // particles / floaters / shockwave rings / rail beams
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const q = this.particles[i];
      q.life -= dt;
      if (q.life <= 0) { this.particles.splice(i, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt;
      q.vx *= (1 - dt * 2.2); q.vy *= (1 - dt * 2.2);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt; r.r += dt * r.grow;
      if (r.life <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) this.beams.splice(i, 1);
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life -= dt; f.y -= dt * 44;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }

    // apex check in final zone -> highlight ascension gate
    const LAST = ZONE_SCORES.length - 1;
    if (this.zone === LAST && !this.won && p.mass >= this.apexMass) {
      // gentle guide toast once
      if (!this._apexToast) { this._apexToast = true; this.ui.toast("You are APEX. Find the golden gate and ASCEND ✦"); }
    }

    this.music.setCombo(this.combo);
    // pressure keeps the music tense even when the combo drops
    this.music.setIntensity(Math.max(this.music.intensity, 0.3 + this.pressure * 0.1));
    this.score = this._scoreTotal();
    this.ui.hud(this._hudState());

    // evolution trigger
    const nextEvo = this.evolveAt[p.stage - 1];
    if (nextEvo !== undefined && p.mass >= nextEvo && !this.pendingEvolve) {
      this.pendingEvolve = true;
      p.stage++;
      this.music.chime("evolve");
      this._burst(p.x, p.y, "#5df2c8", 60, 520);
      this._burst(p.x, p.y, "#ffffff", 30, 300);
      const picks = [...MUTATIONS].sort(() => Math.random() - 0.5).slice(0, 3);
      setTimeout(() => this.ui.evolve(picks), 450);
    }
  }

  _ai(e, dt) {
    const p = this.player;
    const spBase = e.kind === "grazer" ? 120 : e.kind === "hunter" ? 175
      : e.kind === "lancer" ? 205 : e.kind === "urchin" ? 55
      : e.kind === "mite" ? 235 : 55;
    const sizeSlow = clamp(30 / e.r, 0.45, 1.1);
    const spd = spBase * sizeSlow * (this.frenzy || 1);
    e.stateT -= dt;

    if (e.kind === "leviathan") {
      // slow sine sweep + pull nearby motes toward its maw
      const t = this.time * 0.14 + e.seed;
      const dx = Math.cos(t) * spd, dy = Math.sin(t * 1.3) * spd;
      e.vx += (dx - e.vx) * dt * 1.2; e.vy += (dy - e.vy) * dt * 1.2;
      return;
    }

    if (e.kind === "lancer") {
      // telegraphed lunger: stalk -> aim (flash) -> lunge
      e.lungeCd -= dt;
      let tgt = null, td2 = 520 * 520;
      const consider = (o) => {
        if (o.mass * 1.1 > e.mass) return;
        const d2 = dist2(e.x, e.y, o.x, o.y);
        if (d2 < td2) { tgt = o; td2 = d2; }
      };
      if (p && p.mass > 1) consider(p);
      for (const o of this.critters) {
        if (o === e || (o.kind !== "grazer" && o.kind !== "mite")) continue;
        consider(o);
      }
      // much bigger things still scare it off
      let flee = null;
      if (p && p.mass > e.mass * 1.6) {
        const d2 = dist2(e.x, e.y, p.x, p.y);
        if (d2 < 420 * 420) flee = p;
      }
      if (flee) {
        const d = Math.hypot(e.x - flee.x, e.y - flee.y) || 1;
        // note: direction away from flee
        e.vx += ((e.x - flee.x) / d * spd * 1.4 - e.vx) * dt * 3;
        e.vy += ((e.y - flee.y) / d * spd * 1.4 - e.vy) * dt * 3;
        e.mode = "stalk";
      } else if (e.mode === "aim") {
        e.modeT -= dt;
        e.vx *= (1 - dt * 4); e.vy *= (1 - dt * 4);
        if (tgt) e.face = Math.atan2(tgt.y - e.y, tgt.x - e.x);
        e.flash = 0.7;
        if (e.modeT <= 0) {
          e.mode = "lunge"; e.modeT = 0.42;
          const a = tgt ? Math.atan2(tgt.y - e.y, tgt.x - e.x) : e.face;
          e.lx = Math.cos(a); e.ly = Math.sin(a);
        }
      } else if (e.mode === "lunge") {
        e.modeT -= dt;
        e.vx = e.lx * spd * 3.4; e.vy = e.ly * spd * 3.4;
        if (e.modeT <= 0) { e.mode = "stalk"; e.lungeCd = rand(2.2, 3.6); }
      } else if (tgt) {
        const d = Math.sqrt(td2) || 1;
        e.vx += ((tgt.x - e.x) / d * spd - e.vx) * dt * 2.4;
        e.vy += ((tgt.y - e.y) / d * spd - e.vy) * dt * 2.4;
        if (td2 < 430 * 430 && e.lungeCd <= 0) { e.mode = "aim"; e.modeT = 0.55; }
      } else {
        if (e.stateT <= 0) {
          e.stateT = rand(1.5, 4);
          e.tx = clamp(e.x + rand(-420, 420), 60, this.world - 60);
          e.ty = clamp(e.y + rand(-420, 420), 60, this.world - 60);
        }
        const dx2 = e.tx - e.x, dy2 = e.ty - e.y, d = Math.hypot(dx2, dy2) || 1;
        e.vx += (dx2 / d * spd * 0.5 - e.vx) * dt * 1.6;
        e.vy += (dy2 / d * spd * 0.5 - e.vy) * dt * 1.6;
      }
      return;
    }

    // find food / threat
    let threat = null, meal = null;
    let threatD2 = Infinity, mealD2 = Infinity;
    const sight = (e.kind === "hunter" || e.kind === "lancer" ? 560 : 340) - (p && p.stealth ? p.stealth * 90 : 0);
    if (p && p.mass > 1) {
      const d2 = dist2(e.x, e.y, p.x, p.y);
      // mites are fearless — your song calls them, they do not flee it
      if (e.kind !== "mite" && p.mass > e.mass * 1.08 && d2 < sight * sight) { threat = p; threatD2 = d2; }
      else if (e.mass > p.mass * 1.1 && e.kind === "hunter" && d2 < 620 * 620) { meal = p; mealD2 = d2; }
    }
    if (e.kind === "grazer") {
      for (const f of this.foods) {
        if (f.mass > e.mass * 0.5) continue;
        const d2 = dist2(e.x, e.y, f.x, f.y);
        if (d2 < mealD2 && d2 < 380 * 380) { meal = f; mealD2 = d2; }
      }
      // grazer eats ambient food
      if (meal && meal.kind === "food" && mealD2 < (e.r + 14) * (e.r + 14)) {
        e.mass += meal.mass * 0.5; this._syncR(e);
        meal.x = rand(60, this.world - 60); meal.y = rand(60, this.world - 60); // recycled, not removed
      }
    } else if (e.kind === "hunter") {
      for (const o of this.critters) {
        if (o === e || (o.kind !== "grazer" && o.kind !== "mite")) continue;
        if (o.mass * 1.15 > e.mass) continue;
        const d2 = dist2(e.x, e.y, o.x, o.y);
        if (d2 < mealD2 && d2 < 560 * 560) { meal = o; mealD2 = d2; }
      }
      // hunter eats grazers + mites
      if (meal && (meal.kind === "grazer" || meal.kind === "mite") && mealD2 < (e.r * 0.7 + meal.r * 0.5) ** 2) {
        e.mass += meal.mass * 0.7; this._syncR(e);
        this._burst(meal.x, meal.y, "#ff9db1", 12, 220);
        meal.mass = 0; meal.x = -9999; // mark dead; swept below
      }
    } else if (e.kind === "urchin") {
      // slow spiny tank: spines threaten things up to ~1.4x its size
      if (p && p.mass > 1 && p.mass < e.mass * 1.5) {
        const d2 = dist2(e.x, e.y, p.x, p.y);
        if (d2 < mealD2 && d2 < 700 * 700) { meal = p; mealD2 = d2; }
      }
      for (const f of this.foods) {
        if (f.mass > e.mass * 0.4) continue;
        const d2 = dist2(e.x, e.y, f.x, f.y);
        if (d2 < mealD2 && d2 < 380 * 380) { meal = f; mealD2 = d2; }
      }
      if (meal && meal.kind === "food" && mealD2 < (e.r + 14) * (e.r + 14)) {
        e.mass += meal.mass * 0.5; this._syncR(e);
        meal.x = rand(60, this.world - 60); meal.y = rand(60, this.world - 60);
      }
    } else if (e.kind === "mite") {
      // choir mites: graze plankton, and swarm toward a hot melody
      for (const f of this.foods) {
        if (f.mass > e.mass * 0.9) continue;
        const d2 = dist2(e.x, e.y, f.x, f.y);
        if (d2 < mealD2 && d2 < 420 * 420) { meal = f; mealD2 = d2; }
      }
      if (this.combo >= 3 && p && p.mass > 1) {
        const d2 = dist2(e.x, e.y, p.x, p.y);
        if (d2 < 700 * 700) { meal = p; mealD2 = d2; }
      }
      if (meal && meal.kind === "food" && mealD2 < (e.r + 14) * (e.r + 14)) {
        e.mass += meal.mass * 0.6; this._syncR(e);
        meal.x = rand(60, this.world - 60); meal.y = rand(60, this.world - 60);
      }
    }
    // sweep dead
    // (cheap: filter occasionally)
    if ((this._sweepT = (this._sweepT || 0) + dt) > 1.5) {
      this._sweepT = 0;
      this.critters = this.critters.filter((c) => c.mass > 1);
    }

    let dx = 0, dy = 0;
    if (threat) {
      const d = Math.sqrt(threatD2) || 1;
      dx = (e.x - threat.x) / d; dy = (e.y - threat.y) / d;
      e.vx += (dx * spd * 1.5 - e.vx) * dt * 3;
      e.vy += (dy * spd * 1.5 - e.vy) * dt * 3;
    } else if (meal) {
      const d = Math.sqrt(mealD2) || 1;
      dx = (meal.x - e.x) / d; dy = (meal.y - e.y) / d;
      const sp = meal === p ? spd * 1.25 : spd;
      e.vx += (dx * sp - e.vx) * dt * 2.4;
      e.vy += (dy * sp - e.vy) * dt * 2.4;
    } else {
      if (e.stateT <= 0) {
        e.stateT = rand(1.5, 4);
        e.tx = clamp(e.x + rand(-420, 420), 60, this.world - 60);
        e.ty = clamp(e.y + rand(-420, 420), 60, this.world - 60);
      }
      const dx2 = e.tx - e.x, dy2 = e.ty - e.y, d = Math.hypot(dx2, dy2) || 1;
      e.vx += (dx2 / d * spd * 0.5 - e.vx) * dt * 1.6;
      e.vy += (dy2 / d * spd * 0.5 - e.vy) * dt * 1.6;
    }
    // separation
    for (const o of this.critters) {
      if (o === e) continue;
      const d2 = dist2(e.x, e.y, o.x, o.y);
      const min = e.r + o.r;
      if (d2 < min * min && d2 > 1) {
        const d = Math.sqrt(d2);
        e.vx += (e.x - o.x) / d * 60 * dt; e.vy += (e.y - o.y) / d * 60 * dt;
      }
    }
  }

  _eatFood(f) {
    const p = this.player;
    p.mass += f.mass * 0.9;
    this._syncR(p);
    this.eatenMass += f.mass * 0.9;
    this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboT = 2.4;
    this.music.setCombo(this.combo);
    this.music.eat({ hue01: f.hue, size01: f.mass / 10, combo: this.combo });
    this._burst(f.x, f.y, `hsl(${Math.floor(f.hue * 360)} 90% 65%)`, 10, 200);
    this.beatPulse = 1;
    if (this.combo >= 3) this._floater(f.x, f.y - 10, `x${this.combo}`, "#ffd479");
  }
  _eatCritter(e) {
    const p = this.player;
    const gain = e.mass * 0.8;
    p.mass += gain;
    this._syncR(p);
    this.eatenMass += gain;
    this.combo += 2; this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboT = 2.4;
    this.music.setCombo(this.combo);
    this.music.eat({ hue01: e.hue ?? 0.4, size01: 0.8, combo: this.combo });
    this.music.eat({ hue01: ((e.hue ?? 0.4) + 0.12) % 1, size01: 0.5, combo: this.combo + 2 });
    this._burst(e.x, e.y, "#ffffff", 24, 380);
    this._floater(e.x, e.y - 14, `+${Math.floor(gain)}`, "#5df2c8");
    this.beatPulse = 1;
  }

  chooseMutation(m) {
    m.apply(this.player);
    this.player.muts.push(m);
    this.player.mass += 6;
    this._syncR(this.player);
    this.pendingEvolve = false;
    this.ui.toast(`${m.glyph} <b>${m.name}</b> adapted`);
    this.ui.hud(this._hudState());
  }

  _die() {
    this.over = true;
    this.music.gameover();
    this._burst(this.player.x, this.player.y, "#ff6b81", 60, 500);
    setTimeout(() => this.ui.over(this._scoreTotal(), this.maxCombo, this.zone), 900);
  }

  _burst(x, y, color, n, spd) {
    for (let i = 0; i < n; i++) {
      if (this.particles.length > 420) return;
      const a = Math.random() * TAU, s = rand(spd * 0.25, spd);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.4, 1.1), max: 1.1, color, size: rand(1.5, 4) });
    }
  }
  _floater(x, y, text, color) {
    this.floaters.push({ x, y, text, color, life: 1.1 });
    if (this.floaters.length > 24) this.floaters.shift();
  }

  _screenToWorld(sx, sy) {
    const w = this.canvas.width / this.dpr, h = this.canvas.height / this.dpr;
    return {
      x: this.cam.x + (sx - w / 2) / this.cam.zoom,
      y: this.cam.y + (sy - h / 2) / this.cam.zoom,
    };
  }
  _worldToScreen(x, y) {
    const w = this.canvas.width / this.dpr, h = this.canvas.height / this.dpr;
    return { x: (x - this.cam.x) * this.cam.zoom + w / 2, y: (y - this.cam.y) * this.cam.zoom + h / 2 };
  }

  // ---------- render ----------
  _render() {
    const ctx = this.ctx, dpr = this.dpr;
    const w = this.canvas.width / dpr, h = this.canvas.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const art = ZONE_ART[this.zone];
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, art.sky[0]); g.addColorStop(0.55, art.sky[1]); g.addColorStop(1, art.sky[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const zx = this.cam.zoom;
    ctx.save();
    ctx.translate(w / 2, h / 2); ctx.scale(zx, zx); ctx.translate(-this.cam.x, -this.cam.y);

    // parallax motes
    ctx.fillStyle = art.mote;
    for (const m of this.motes) {
      const px = this.cam.x * (1 - m.z) + m.x * m.z, py = this.cam.y * (1 - m.z) + m.y * m.z;
      if (Math.abs(px - this.cam.x) > w / zx || Math.abs(py - this.cam.y) > h / zx) continue;
      ctx.globalAlpha = 0.12 + 0.13 * Math.sin(this.time * 1.5 + m.p);
      ctx.beginPath(); ctx.arc(px, py, m.s / m.z, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // world bounds glow
    ctx.strokeStyle = art.gate; ctx.globalAlpha = 0.35; ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, this.world - 40, this.world - 40);
    ctx.globalAlpha = 1;

    // gates
    for (const gt of this.gates) this._drawGate(ctx, gt);

    // foods
    ctx.globalCompositeOperation = "lighter";
    for (const f of this.foods) this._drawFood(ctx, f);
    // needler spines
    for (const s of this.shots) {
      const hue = 45;
      const grd = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 16);
      grd.addColorStop(0, `hsla(${hue} 100% 75% / 0.9)`);
      grd.addColorStop(1, `hsla(${hue} 100% 60% / 0)`);
      ctx.fillStyle = grd;
      ctx.beginPath(); ctx.arc(s.x, s.y, 16, 0, TAU); ctx.fill();
      ctx.strokeStyle = "#fff3c4"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03); ctx.stroke();
    }
    // critters
    for (const e of this.critters) this._drawCritter(ctx, e, false);
    // player trail + body
    if (this.player && !this.over) this._drawPlayer(ctx, this.player);
    // shockwave rings + rail beams
    for (const r of this.rings) {
      ctx.globalAlpha = clamp(r.life / r.max, 0, 1) * 0.9;
      ctx.strokeStyle = r.color; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.stroke();
      ctx.globalAlpha = clamp(r.life / r.max, 0, 1) * 0.4;
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r * 0.85, 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const b of this.beams) {
      ctx.globalAlpha = clamp(b.life / b.max, 0, 1);
      ctx.strokeStyle = "#ffe08a"; ctx.lineWidth = 7; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // particles
    for (const q of this.particles) {
      ctx.globalAlpha = clamp(q.life / q.max, 0, 1);
      ctx.fillStyle = q.color;
      ctx.beginPath(); ctx.arc(q.x, q.y, q.size, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // floaters (note names, damage)
    ctx.textAlign = "center"; ctx.font = "700 15px system-ui";
    for (const f of this.floaters) {
      ctx.globalAlpha = clamp(f.life, 0, 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.restore();

    // beat-synced edge glow
    if (this.beatPulse > 0.02) {
      ctx.strokeStyle = `rgba(93,242,200,${(this.beatPulse * 0.25).toFixed(3)})`;
      ctx.lineWidth = 10;
      ctx.strokeRect(0, 0, w, h);
    }
  }

  _drawFood(ctx, f) {
    const tw = 0.75 + 0.25 * Math.sin(f.pulse * 2);
    const hue = Math.floor(f.hue * 360);
    const grd = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 2.2);
    grd.addColorStop(0, `hsla(${hue} 95% 72% / 0.95)`);
    grd.addColorStop(0.4, `hsla(${hue} 90% 60% / 0.5)`);
    grd.addColorStop(1, `hsla(${hue} 90% 55% / 0)`);
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 2.2 * tw, 0, TAU); ctx.fill();
    ctx.fillStyle = `hsl(${hue} 95% 82%)`;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 0.55 * tw, 0, TAU); ctx.fill();
  }

  _blobPath(ctx, x, y, r, wob, t, spikes = 0) {
    const N = 12;
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * TAU;
      const w = 1 + 0.12 * Math.sin(wob + a * 3 + t * 3) + 0.06 * Math.sin(wob * 1.7 + a * 5 - t * 2);
      const rr = r * w + (spikes && i % 2 === 0 ? spikes * 5 : 0);
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.quadraticCurveTo(x + Math.cos(a - 0.26) * r * 1.05, y + Math.sin(a - 0.26) * r * 1.05, px, py);
    }
    ctx.closePath();
  }

  _drawCritter(ctx, e, isPlayer) {
    const hue = Math.floor(((e.hue ?? 0.4) % 1) * 360);
    const danger = e.kind === "hunter" || e.kind === "lancer", apex = e.kind === "leviathan";
    const spiky = e.kind === "urchin";
    // shadow glow
    const grd = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 2.4);
    grd.addColorStop(0, `hsla(${hue} 85% 60% / ${apex ? 0.5 : 0.4})`);
    grd.addColorStop(1, `hsla(${hue} 85% 55% / 0)`);
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 2.4, 0, TAU); ctx.fill();
    // body
    this._blobPath(ctx, e.x, e.y, e.r, e.wob, this.time, 0);
    const bg = ctx.createRadialGradient(e.x - e.r * 0.3, e.y - e.r * 0.3, e.r * 0.1, e.x, e.y, e.r);
    bg.addColorStop(0, `hsl(${hue} 70% ${apex ? 62 : 68}%)`);
    bg.addColorStop(1, `hsl(${(hue + 30) % 360} 80% ${apex ? 30 : 38}%)`);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = e.flash > 0.2 ? "#fff" : `hsla(${hue} 90% 75% / 0.8)`;
    ctx.stroke();
    // mouth direction
    ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = Math.max(2, e.r * 0.12);
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 0.55, e.face - 0.5, e.face + 0.5); ctx.stroke();
    if (spiky) {
      // urchin: long venom spines + one baleful eye
      ctx.strokeStyle = e.flash > 0.2 ? "#fff" : `hsla(${hue} 90% 65% / 0.95)`;
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + e.seed;
        ctx.beginPath();
        ctx.moveTo(e.x + Math.cos(a) * e.r * 0.9, e.y + Math.sin(a) * e.r * 0.9);
        ctx.lineTo(e.x + Math.cos(a) * (e.r + 12), e.y + Math.sin(a) * (e.r + 12));
        ctx.stroke();
      }
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 0.3, 0, TAU); ctx.fill();
      ctx.fillStyle = "#7a0c1e";
      ctx.beginPath(); ctx.arc(e.x + Math.cos(e.face) * 2, e.y + Math.sin(e.face) * 2, e.r * 0.15, 0, TAU); ctx.fill();
    } else if (danger || apex) {
      // eyes
      const ex = Math.cos(e.face), ey = Math.sin(e.face);
      const px = -ey, py = ex;
      for (const s of [-1, 1]) {
        const eyeX = e.x + ex * e.r * 0.35 + px * s * e.r * 0.34;
        const eyeY = e.y + ey * e.r * 0.35 + py * s * e.r * 0.34;
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(eyeX, eyeY, Math.max(2.5, e.r * 0.13), 0, TAU); ctx.fill();
        ctx.fillStyle = e.kind === "lancer" ? "#0a84ff" : "#e11d48";
        ctx.beginPath(); ctx.arc(eyeX + ex * 1.5, eyeY + ey * 1.5, Math.max(1.2, e.r * 0.06), 0, TAU); ctx.fill();
      }
      if (e.kind === "lancer") {
        // tail dart
        ctx.fillStyle = `hsl(${hue} 70% 55%)`;
        const bx = e.x - Math.cos(e.face) * e.r, by = e.y - Math.sin(e.face) * e.r;
        const px2 = -Math.sin(e.face), py2 = Math.cos(e.face);
        ctx.beginPath();
        ctx.moveTo(bx + Math.cos(e.face) * -e.r * 0.7, by + Math.sin(e.face) * -e.r * 0.7);
        ctx.lineTo(bx + px2 * e.r * 0.35, by + py2 * e.r * 0.35);
        ctx.lineTo(bx - px2 * e.r * 0.35, by - py2 * e.r * 0.35);
        ctx.closePath(); ctx.fill();
        // telegraphed aim line
        if (e.mode === "aim") {
          ctx.save();
          ctx.strokeStyle = "rgba(255,80,100,0.45)"; ctx.lineWidth = 2;
          ctx.setLineDash([8, 8]);
          ctx.beginPath();
          ctx.moveTo(e.x + Math.cos(e.face) * e.r, e.y + Math.sin(e.face) * e.r);
          ctx.lineTo(e.x + Math.cos(e.face) * (e.r + 260), e.y + Math.sin(e.face) * (e.r + 260));
          ctx.stroke();
          ctx.restore();
        }
      }
    } else {
      // grazer nucleus
      ctx.fillStyle = `hsla(${(hue + 60) % 360} 90% 80% / 0.9)`;
      ctx.beginPath(); ctx.arc(e.x + Math.cos(e.wob) * 2, e.y + Math.sin(e.wob * 1.3) * 2, e.r * 0.28, 0, TAU); ctx.fill();
    }
  }

  _drawPlayer(ctx, p) {
    // trail ribbon
    for (let i = p.trail.length - 1; i >= 1; i--) {
      const t = p.trail[i], f = 1 - i / p.trail.length;
      ctx.fillStyle = `rgba(93,242,200,${(f * 0.28).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(t.x, t.y, p.r * (0.25 + f * 0.55), 0, TAU); ctx.fill();
    }
    const hue = 165;
    const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.6);
    grd.addColorStop(0, "rgba(160,255,225,0.55)");
    grd.addColorStop(1, "rgba(93,242,200,0)");
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2.6, 0, TAU); ctx.fill();

    this._blobPath(ctx, p.x, p.y, p.r, p.wob + this.time, this.time, p.spines);
    const bg = ctx.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.1, p.x, p.y, p.r * 1.1);
    bg.addColorStop(0, "#eafff6");
    bg.addColorStop(0.45, "#7df0cd");
    bg.addColorStop(1, "#1d7f8f");
    ctx.fillStyle = bg;
    ctx.fill();
    if (p.iframes > 0 && Math.floor(this.time * 14) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = p.dashT > 0 ? "#fff" : "rgba(220,255,245,0.9)";
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (p.spines > 0) {
      ctx.strokeStyle = "rgba(255,212,121,0.9)"; ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU + this.time * 0.6;
        ctx.beginPath();
        ctx.moveTo(p.x + Math.cos(a) * p.r * 1.05, p.y + Math.sin(a) * p.r * 1.05);
        ctx.lineTo(p.x + Math.cos(a) * (p.r * 1.05 + 7 + p.spines * 3), p.y + Math.sin(a) * (p.r * 1.05 + 7 + p.spines * 3));
        ctx.stroke();
      }
    }
    // face: eyes look toward movement
    const ex = Math.cos(p.face), ey = Math.sin(p.face);
    const px = -ey, py = ex;
    for (const s of [-1, 1]) {
      const eyeX = p.x + ex * p.r * 0.3 + px * s * p.r * 0.3;
      const eyeY = p.y + ey * p.r * 0.3 + py * s * p.r * 0.3;
      ctx.fillStyle = "#06281f";
      ctx.beginPath(); ctx.arc(eyeX, eyeY, Math.max(2.5, p.r * 0.12), 0, TAU); ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(eyeX - ex * 1 + 1, eyeY - ey * 1, Math.max(1, p.r * 0.045), 0, TAU); ctx.fill();
    }
    // mouth
    ctx.strokeStyle = "rgba(4,60,50,0.8)"; ctx.lineWidth = Math.max(2, p.r * 0.1);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.5, p.face - 0.45, p.face + 0.45); ctx.stroke();
    // needler symbiotes orbit the body
    if ((p.needler || 0) > 0) {
      const n = Math.min(4, p.needler);
      for (let i = 0; i < n; i++) {
        const a = this.time * 2.4 + (i / n) * TAU;
        const nx = p.x + Math.cos(a) * (p.r + 15), ny = p.y + Math.sin(a) * (p.r + 15);
        ctx.fillStyle = "rgba(255,224,138,0.35)";
        ctx.beginPath(); ctx.arc(nx, ny, 8, 0, TAU); ctx.fill();
        ctx.fillStyle = "#ffe08a";
        ctx.beginPath(); ctx.arc(nx, ny, 3.5, 0, TAU); ctx.fill();
      }
    }
  }

  _drawGate(ctx, gt) {
    const t = this.time * 2 + gt.seed * 5;
    const col = gt.ascension ? "#ffd479" : ZONE_ART[this.zone].gate;
    ctx.save();
    for (let ring = 3; ring >= 1; ring--) {
      const rr = gt.r * (0.5 + ring * 0.28) + Math.sin(t * 1.4 + ring) * 5;
      ctx.strokeStyle = col; ctx.globalAlpha = 0.28 + (gt.chan > 0 ? 0.4 : 0) + (3 - ring) * 0.12;
      ctx.lineWidth = 3 + (gt.chan * 8);
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = t * 30 * (ring % 2 ? 1 : -1);
      ctx.beginPath(); ctx.arc(gt.x, gt.y, rr, 0, TAU); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = col;
    ctx.font = "700 13px system-ui"; ctx.textAlign = "center";
    ctx.fillText(gt.ascension ? "✦ ASCEND ✦" : "▼ DIVE ▼", gt.x, gt.y + 4);
    if (gt.chan > 0) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath(); ctx.arc(gt.x, gt.y, 6 + gt.chan * 22, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}
