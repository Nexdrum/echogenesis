/* FLUX music engine — Everyday-Shooter-style: gameplay PLAYS the lead guitar.
   Bed (bass/drums/pads) runs generatively per depth zone.
   Every eat() is a guitar pluck quantized to the 16th-note grid, pitch from food hue + combo scale climb.
*/

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);
const midiName = (m) => NOTE_NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

// One scale + feel per depth. Like Everyday Shooter, each level = a new guitar.
export const ZONE_SCORES = [
  { name: "Sunlit Shallows", sub: "Depth 1 · C major pentatonic · 92 BPM", root: 48, bpm: 92,  scale: [0, 2, 4, 7, 9],    pad: [[0, 4, 7], [-4, 0, 3], [5, 9, 12], [7, 11, 14]], bassPat: [0, -1, 0, 0, 7, -1, 0, 5],  brightness: 0.55 },
  { name: "Twilight Drift",  sub: "Depth 2 · A minor pentatonic · 100 BPM", root: 45, bpm: 100, scale: [0, 3, 5, 7, 10],   pad: [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -1, 2]], bassPat: [0, 0, -1, 0, 3, -1, 5, 3],  brightness: 0.6 },
  { name: "Midnight Bloom",  sub: "Depth 3 · D dorian · 108 BPM", root: 50, bpm: 108, scale: [0, 2, 3, 7, 9, 10],         pad: [[0, 3, 7], [10, 14, 17], [5, 9, 12], [7, 10, 14]], bassPat: [0, -1, 3, -1, 0, 7, 5, 3], brightness: 0.68 },
  { name: "The Abyss",       sub: "Depth 4 · E phrygian · 116 BPM", root: 40, bpm: 116, scale: [0, 1, 5, 7, 8],           pad: [[0, 1, 7], [0, 1, 7], [-2, 3, 7], [-4, 1, 5]], bassPat: [0, 0, 1, -1, 0, 0, 8, 7],  brightness: 0.75 },
  { name: "Core Chorus",     sub: "Depth 5 · C lydian · 124 BPM", root: 48, bpm: 124, scale: [0, 2, 4, 6, 7, 9, 11],     pad: [[0, 4, 11], [2, 6, 9], [4, 7, 11], [5, 9, 12]], bassPat: [0, 7, -1, 4, 6, -1, 7, 9], brightness: 0.85 },
  { name: "Ember Vents",       sub: "Depth 6 · F# phrygian dominant · 130 BPM", root: 42, bpm: 130, scale: [0, 1, 4, 5, 7, 8, 10], pad: [[0, 4, 7], [1, 5, 8], [0, 4, 10], [-2, 4, 7]], bassPat: [0, 0, 1, -1, 0, 4, 1, 0], brightness: 0.8 },
  { name: "Crystal Hush",      sub: "Depth 7 · D whole-tone · 136 BPM", root: 50, bpm: 136, scale: [0, 2, 4, 6, 8, 10],       pad: [[0, 4, 8], [2, 6, 10], [4, 8, 12], [6, 10, 14]], bassPat: [0, -1, 4, -1, 2, 6, -1, 8], brightness: 0.7 },
  { name: "The Maw Beyond",    sub: "Depth 8 · E locrian · 142 BPM", root: 40, bpm: 142, scale: [0, 1, 3, 5, 6, 8, 10],       pad: [[0, 1, 6], [0, 3, 6], [-2, 1, 5], [0, 1, 10]], bassPat: [0, 0, 1, -1, 0, 0, 6, 5], brightness: 0.9 },
];

export class FluxMusic {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.zone = 0; this.bossActive=false; this.pressure=0; this.grid=[]; this.currentBpm=92;
    this.intensity = 0.4; // 0..1 driven by combo + depth
    this.combo = 0;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
    this.onBeat = null; // (step, bar) => UI dots
    this.onPluck = null; // (label) => note trail UI
    this._lastChord = 0;this.bossDrone=null;this.bossTell=0;this.touchMod={x:.5,y:.5,active:false};
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return this.ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.9;
    this.comp = c.createDynamicsCompressor();
    this.comp.threshold.value = -18; this.comp.ratio.value = 6;
    this.master.connect(this.comp); this.comp.connect(c.destination);

    this.musicBus = c.createGain(); this.musicBus.gain.value = 0.8; this.musicBus.connect(this.master);
    this.leadBus = c.createGain(); this.leadBus.gain.value = 0.9; this.leadBus.connect(this.master);
    this.feedbackBus=c.createGain();this.feedbackBus.gain.value=.9;
    this.feedbackOut=c.createGain();this.feedbackOut.gain.value=.18;this.feedbackOut.connect(this.master);
    this.bossBus=c.createGain();this.bossBus.gain.value=0;this.bossBus.connect(this.musicBus);
    this.bossFilter=c.createBiquadFilter();this.bossFilter.type='lowpass';this.bossFilter.frequency.value=420;this.bossFilter.Q.value=1;this.bossFilter.connect(this.bossBus);
    this.touchFilter=c.createBiquadFilter();this.touchFilter.type='lowpass';this.touchFilter.frequency.value=900;this.touchFilter.Q.value=.4;this.touchFilter.connect(this.musicBus);
    // Separate weapon-only output. Attenuate AFTER distortion and limit overlapping attacks.
    this.weaponBus=c.createGain();this.weaponBus.gain.value=.9;
    this.weaponOut=c.createGain();this.weaponOut.gain.value=.025;
    this.weaponLimiter=c.createDynamicsCompressor();this.weaponLimiter.threshold.value=-18;this.weaponLimiter.knee.value=6;this.weaponLimiter.ratio.value=16;this.weaponLimiter.attack.value=.003;this.weaponLimiter.release.value=.10;
    this.weaponOut.connect(this.weaponLimiter);this.weaponLimiter.connect(this.master);

    // dubby dotted-eighth delay for the guitar — the Everyday Shooter glue
    this.delay = c.createDelay(1.0);
    this.delay.delayTime.value = 60 / ZONE_SCORES[0].bpm * 0.75;
    this.fb = c.createGain(); this.fb.gain.value = 0.34;
    this.delayWet = c.createGain(); this.delayWet.gain.value = 0.3;
    this.leadBus.connect(this.delay); this.delay.connect(this.fb); this.fb.connect(this.delay);
    this.delay.connect(this.delayWet); this.delayWet.connect(this.master);

    // cheap generated-impulse reverb
    this.verb = c.createConvolver();
    this.verb.buffer = this._impulse(2.2, 2.5);
    this.verbGain = c.createGain(); this.verbGain.gain.value = 0.22;
    this.leadBus.connect(this.verb); this.verb.connect(this.verbGain); this.verbGain.connect(this.master);
    this.musicBus.connect(this.verb);

    // gentle drive for guitar edge
    this.shaper = c.createWaveShaper();
    this.shaper.curve = this._driveCurve(28);
    this.leadBus.disconnect();
    this.leadBus.connect(this.shaper); this.shaper.connect(this.master);
    this.leadBus.connect(this.delay); this.leadBus.connect(this.verb);
    const feedbackDrive=c.createWaveShaper();feedbackDrive.curve=this._driveCurve(28);this.feedbackBus.connect(feedbackDrive);feedbackDrive.connect(this.feedbackOut);
    const feedbackWet=c.createGain();feedbackWet.gain.value=.12;this.feedbackBus.connect(feedbackWet);feedbackWet.connect(this.delay);feedbackWet.connect(this.verb);

    const weaponDrive=c.createWaveShaper();weaponDrive.curve=this._driveCurve(28);this.weaponBus.connect(weaponDrive);weaponDrive.connect(this.weaponOut);
    // Weapons have no long delay/reverb tails; preserve the DNA melody and music mix.
    this._tellZone=-1;this.setBossTell(0);this.setTouch(.5,.5,false);
    this.startScheduler();
    return this.ctx;
  }

  _driveCurve(k) {
    const n = 256, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; curve[i] = Math.tanh(k * x) / Math.tanh(k * 0.4) * 0.5; }
    return curve;
  }
  _impulse(dur, decay) {
    const c = this.ctx, rate = c.sampleRate, len = rate * dur;
    const buf = c.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  setZone(i) {
    this.zone = Math.max(0, Math.min(ZONE_SCORES.length - 1, i));
    const z = ZONE_SCORES[this.zone];
    this.pressure=0;this.currentBpm=z.bpm;
    if (this.ctx && this.delay) this.delay.delayTime.setValueAtTime(60 / z.bpm * 0.75, this.ctx.currentTime);
    this._lastChord = 0;this._stopBossDrone();this.setBossTell(0);this.setTouch(.5,.5,false);
    // Start the new depth on the first chord, so the shared harmonic clock is unambiguous.
    this.step=0;
  }
  setTouch(x,y,active=true){
    x=Math.max(0,Math.min(1,x));y=Math.max(0,Math.min(1,y));
    this.touchMod={x,y,active};
    if(!this.ctx||!this.touchFilter)return;
    const t=this.ctx.currentTime,cutoff=active?450*Math.pow(5000/450,1-y):900,resonance=active?.45+3.15*x:.4;
    this.touchFilter.frequency.setTargetAtTime(cutoff,t,.085);
    this.touchFilter.Q.setTargetAtTime(resonance,t,.1);
  }
  setBoss(active){
    this.bossActive=!!active;
    if(this.ctx&&this.bossBus){const now=this.ctx.currentTime;this.bossBus.gain.setTargetAtTime(active?1:0,now,active?.18:.38);}
    if(!active){this._stopBossDrone();this.setBossTell(0);}
    else this.setBossTell(0);
  }
  setBossTell(amount){
    amount=Math.round(Math.max(0,Math.min(1,amount))*20)/20;
    if(amount===this.bossTell&&this._tellZone===this.zone)return;
    this.bossTell=amount;this._tellZone=this.zone;
    if(!this.ctx||!this.bossFilter)return;
    const t=this.ctx.currentTime,base=[350,380,390,310,440,450,420,280][this.zone],top=[2100,2450,2200,1750,2800,3000,2600,2400][this.zone];
    this.bossFilter.frequency.setTargetAtTime(base*Math.pow(top/base,amount),t,.045);
    this.bossFilter.Q.setTargetAtTime(1+amount*2.1,t,.055);
  }
  _stopBossDrone(){
    if(!this.bossDrone||!this.ctx)return;
    const d=this.bossDrone,t=this.ctx.currentTime;this.bossDrone=null;
    d.gain.gain.setTargetAtTime(.0001,t,.20);
    for(const o of d.voices)try{o.stop(t+1.1);}catch{}
  }
  setPressure(level) { this.pressure=Math.max(0,Math.min(6,level)); }
  targetBpm(){return ZONE_SCORES[this.zone].bpm*(1+this.pressure*.04);}
  setIntensity(v) { this.intensity = Math.max(0, Math.min(1, v)); }
  setCombo(n) { this.combo = n; this.setIntensity(Math.min(1, 0.35 + n * 0.05 + this.zone * 0.1)); }
  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.9, this.ctx.currentTime, 0.03);
    return this.muted;
  }

  // ---- scheduler: bass + drums + pads, generative per zone ----
  startScheduler() {
    if (this.timer) return;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this._pump(), 42);
  }
  _pump() {
    if (!this.ctx || this.muted && false) { /* keep clock running even muted so rejoin stays in sync */ }
    const z = ZONE_SCORES[this.zone];
    const now=this.ctx.currentTime;
    if(this.nextTime<now-.25)this.nextTime=now+.025;
    this.grid=this.grid.filter(t=>t>=now-.05);
    while(this.nextTime<now+.18){
      this.currentBpm+=(this.targetBpm()-this.currentBpm)*.12;
      const spb=60/this.currentBpm/4;this.grid.push(this.nextTime);
      this.delay.delayTime.setTargetAtTime(spb*3,this.nextTime,.08);
      this._scheduleStep(this.step,this.nextTime,{...z,bpm:this.currentBpm});
      this.nextTime+=spb;this.step=(this.step+1)%128;
    }
  }

  _scheduleStep(s, t, z) {
    const bar16 = s % 16;
    const bar = Math.floor(s / 16) % 4;
    if (this.onBeat) {
      const delayMs = Math.max(0, (t - this.ctx.currentTime) * 1000);
      const ss = s, bb = bar16 === 0;
      setTimeout(() => this.onBeat && this.onBeat(ss, bb), delayMs);
    }
    if (this.muted) return;
    // kick: four on floor, extra at high intensity
    if (bar16 % 4 === 0 || (this.intensity > 0.6 && bar16 === 14)) this._kick(t, 0.9);
    // hats: off-8ths + 16th sparkle when intense
    if (bar16 % 2 === 1) this._hat(t, bar16 % 4 === 3 ? 0.5 : 0.28);
    if (this.intensity > 0.55 && bar16 % 4 === 2) this._hat(t + 0.02, 0.15);
    // snare/clap on 2 & 4 from zone 2+
    if (this.zone >= 1 && (bar16 === 4 || bar16 === 12)) this._clap(t, 0.5);
    // bass: pattern through root+intervals
    const pat = z.bassPat[bar16 % z.bassPat.length];
    if (pat !== -1 && (bar16 % 2 === 0 || this.intensity > 0.5)) {
      this._bass(t, midiToFreq(z.root - 12 + pat), (0.32 + this.intensity * 0.2)*(this.bossActive?.38:1));
    }
    // pad chord each 2 bars
    if (s % 32 === 0) {
      const chord = z.pad[Math.floor(s / 32) % z.pad.length];
      this._pad(t, chord.map((iv) => midiToFreq(z.root + 12 + iv)), 60 / z.bpm * 8);
      this._lastChord = s;
    }
    if(this.bossActive)this._bossLayer(s,t,z);
    // generative sparkle arp when feasting
    if (this.intensity > 0.62 && bar16 % 2 === 0 && Math.random() < (this.intensity - 0.55)) {
      const deg = Math.floor(Math.random() * z.scale.length);
      const oct = Math.random() < 0.3 ? 24 : 12;
      this._pluck(midiToFreq(z.root + 24 + oct + z.scale[deg]), t, 0.10, z.brightness);
    }
  }

  _bossLayer(s,t,z){
    // Persistent voices: no repeated pluck envelope or rhythmic retrigger.
    // Follow the same two-bar chord clock as the background pads, even if
    // the boss arrives in the middle of a chord or pressure changes the tempo.
    const chordIndex=Math.floor(s/32)%z.pad.length,chord=z.pad[chordIndex];
    let midi=z.root-12+chord[0];while(midi<28)midi+=12;while(midi>43)midi-=12;
    const root=midiToFreq(midi),upper=midiToFreq(midi+12),color=midiToFreq(midi+12+(chord[2]??chord[0])-chord[0]);
    const freqs=[root,upper*1.003,color*.998,root];
    let d=this.bossDrone;
    if(!d){
      const c=this.ctx,g=c.createGain(),voices=[];
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.38,t+.24);g.connect(this.bossFilter||this.bossBus);
      for(let i=0;i<freqs.length;i++){
        const o=c.createOscillator(),mix=c.createGain();o.type=i===3?'sine':'sawtooth';o.frequency.value=freqs[i];mix.gain.value=[.72,.27,.12,.36][i];o.connect(mix);mix.connect(g);o.start(t);voices.push(o);
      }
      this.bossDrone={voices,gain:g,chord:chordIndex,zone:this.zone};return;
    }
    if(d.chord!==chordIndex||d.zone!==this.zone){
      for(let i=0;i<d.voices.length;i++)d.voices[i].frequency.setTargetAtTime(freqs[i],t,.065);
      d.chord=chordIndex;d.zone=this.zone;
    }
  }

  // ---- instruments ----
  _kick(t, v) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.12);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    o.connect(g); g.connect(this.musicBus); o.start(t); o.stop(t + 0.26);
  }
  _hat(t, v) {
    const c = this.ctx, len = Math.floor(c.sampleRate * 0.05);
    const b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = b;
    const f = c.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 7000;
    const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    src.connect(f); f.connect(g); g.connect(this.musicBus); src.start(t);
  }
  _clap(t, v) {
    const c = this.ctx, len = Math.floor(c.sampleRate * 0.12);
    const b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const src = c.createBufferSource(); src.buffer = b;
    const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1800; f.Q.value = 1.2;
    const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    src.connect(f); f.connect(g); g.connect(this.musicBus); src.start(t);
  }
  _bass(t, freq, v) {
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = "sine"; o.frequency.value = freq;
    o2.type = "triangle"; o2.frequency.value = freq * 2.001;
    const g2 = c.createGain(); g2.gain.value = 0.25;
    f.type = "lowpass"; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(180, t + 0.22);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(this.musicBus);
    o.start(t); o.stop(t + 0.3); o2.start(t); o2.stop(t + 0.3);
  }
  _pad(t, freqs, dur) {
    const c = this.ctx;
    const g = c.createGain(), f = c.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 6500; f.Q.value = 0.4;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 + this.intensity * 0.03, t + dur * 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    f.connect(g); g.connect(this.touchFilter||this.musicBus);
    freqs.forEach((fr) => {
      const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = fr; o.detune.value = (Math.random() * 10 - 5);
      o.connect(f); o.start(t); o.stop(t + dur + 0.05);
    });
  }
  _pluck(freq, t, vel = 0.5, bright = 0.6, level = 1, feedback = false) {
    // guitar-ish: dual detuned saws -> aggressive lowpass that opens with velocity -> fast decay
    const c = this.ctx;
    const g = c.createGain(), f = c.createBiquadFilter();
    f.type = "lowpass"; f.Q.value = 2.5;
    f.frequency.setValueAtTime(600 + bright * 5200 + vel * 2200, t);
    f.frequency.exponentialRampToValueAtTime(700 + bright * 900, t + 0.28);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel * level, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    const o1 = c.createOscillator(); o1.type = "sawtooth"; o1.frequency.value = freq;
    const o2 = c.createOscillator(); o2.type = "square"; o2.frequency.value = freq * 1.003;
    const g2 = c.createGain(); g2.gain.value = 0.35;
    o1.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(feedback==="weapon"?this.weaponBus:feedback?this.feedbackBus:this.leadBus);
    o1.start(t); o1.stop(t + 1); o2.start(t); o2.stop(t + 1);
    // pick attack tick
    const len = Math.floor(c.sampleRate * 0.015), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const n = c.createBufferSource(); n.buffer = b;
    const ng = c.createGain(); ng.gain.setValueAtTime(vel * 0.5 * level, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.02);
    n.connect(ng); ng.connect(feedback==="weapon"?this.weaponBus:feedback?this.feedbackBus:this.leadBus); n.start(t);
  }

  // ---- gameplay voices (the Everyday Shooter part) ----
  /** An eat becomes a guitar note. hue01 picks scale flavor, combo climbs the neck. */
  eat({ hue01 = 0.5, size01 = 0.4, combo = 0 } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = this._nextGridTime();
    const z = ZONE_SCORES[this.zone];
    const flavor = Math.floor(hue01 * (z.scale.length - 1));
    const degree = (flavor + combo) % z.scale.length;
    const octave = 12 * (1 + Math.floor(combo / z.scale.length) % 2); // climbs as combo grows
    const midi = z.root + 24 + octave + z.scale[degree];
    const vel = Math.min(0.75, 0.34 + size01 * 0.3 + Math.min(0.25, combo * 0.012));
    this._pluck(midiToFreq(midi), t, vel, z.brightness, 0.65,true);
    const label = midiName(midi);
    const delayMs = Math.max(0, (t - c.currentTime) * 1000);
    setTimeout(() => this.onPluck && this.onPluck(label), delayMs);
  }
  _nextGridTime(){const now=this.ctx.currentTime+.012;return this.grid.find(t=>t>=now)??Math.max(this.nextTime,now);}

  dash() {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = "sine"; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(880, t + 0.16);
    f.type = "highpass"; f.frequency.value = 400;
    g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(f); f.connect(g); g.connect(this.leadBus); o.start(t); o.stop(t + 0.25);
    this._hat(t, 0.3);
  }
  hurt() {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = "sawtooth"; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.3);
    g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.4);
  }
  chime(kind = "evolve") {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime + 0.01;
    const z = ZONE_SCORES[this.zone];
    const notes = kind === "evolve"
      ? [0, 4, 7, 12, 16].map((s) => z.root + 36 + s)
      : kind === "dive"
        ? [12, 7, 4, 0].map((s) => z.root + 36 + s)
        : [0, 7, 12, 19, 24].map((s) => z.root + 36 + s);
    notes.forEach((m, i) => this._pluck(midiToFreq(m), t + i * (kind === "dive" ? 0.11 : 0.09), 0.42, z.brightness, 0.65,true));
  }
  gameover() {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime + 0.01;
    [12, 7, 3, 0, -5].forEach((s, i) => {
      const m = ZONE_SCORES[this.zone].root + 36 + s;
      this._pluck(midiToFreq(m), t + i * 0.16, 0.4, 0.5);
    });
  }
  /** pressure level-up sting: the deep stirs */
  alarm() {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime + 0.01;
    const r = ZONE_SCORES[this.zone].root + 24;
    [0, 1, 0, -2].forEach((s, i) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = "sawtooth"; o.frequency.value = midiToFreq(r + s);
      const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 500;
      g.gain.setValueAtTime(0, t + i * 0.14);
      g.gain.linearRampToValueAtTime(0.22, t + i * 0.14 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.14 + 0.3);
      o.connect(f); f.connect(g); g.connect(this.musicBus);
      o.start(t + i * 0.14); o.stop(t + i * 0.14 + 0.35);
    });
  }
  /** active weapon: radial pulse blast */
  blast() {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.4);
    g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    o.connect(g); g.connect(this.weaponOut); o.start(t); o.stop(t + 0.5);
    const len = Math.floor(c.sampleRate * 0.25), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.6);
    const n = c.createBufferSource(); n.buffer = b;
    const f = c.createBiquadFilter(); f.type = "lowpass";
    f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(200, t + 0.25);
    const ng = c.createGain(); ng.gain.setValueAtTime(0.4, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    n.connect(f); f.connect(ng); ng.connect(this.weaponOut); n.start(t);
  }
  /** active weapon: rail spike */
  zapFire() {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime;
    const z = ZONE_SCORES[this.zone];
    this._pluck(midiToFreq(z.root + 48 + z.scale[z.scale.length - 1]), t, 0.3, 0.9,1,"weapon");
    const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(1500, t + 0.12);
    f.type = "highpass"; f.frequency.value = 1200;
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(f); f.connect(g); g.connect(this.weaponOut); o.start(t); o.stop(t + 0.18);
  }
  /** passive needler tick */
  needle() {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime;
    const z = ZONE_SCORES[this.zone];
    // Many new weapons share this cue; coalesce near-simultaneous ticks.
    if(t-(this.lastNeedleTime??-100)<.085)return;this.lastNeedleTime=t;
    const deg = z.scale[Math.floor(Math.random() * z.scale.length)];
    this._pluck(midiToFreq(z.root + 48 + deg), t, 0.14, 0.85,1,"weapon");
  }
  keyLabel() {
    const z = ZONE_SCORES[this.zone];
    return `${NOTE_NAMES[z.root % 12]} · ${Math.round(this.currentBpm)} BPM`;
  }
}