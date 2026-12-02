// audio.js — EMBERFALL FOUNDRY: synthesized sound, no audio assets.
// One job: every sound the game makes, built from raw oscillators + noise in WebAudio.
// Nothing is loaded from disk, so the game stays fully offline and self-contained.
// The context is created lazily on the first user gesture (browser autoplay rule).

export class AudioSys {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  // Create the context on first input; safe to call repeatedly.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
    return this.muted;
  }

  // --- primitives -----------------------------------------------------------
  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  // --- game sounds ----------------------------------------------------------
  // Catch blip: pitch climbs with the chain, so a long chain SOUNDS like a long chain.
  catchBlip(chain) {
    const base = 340 + Math.min(chain, 12) * 42;
    this.tone(base, 0.09, 'sine', 0.5, base * 1.6);
    this.tone(base * 2, 0.06, 'triangle', 0.18);
  }

  // Alloy forged: a bright little major chord.
  alloyChord() {
    this.tone(523, 0.22, 'triangle', 0.4);
    this.tone(659, 0.22, 'triangle', 0.35);
    this.tone(784, 0.3, 'sine', 0.4);
  }

  // Vent: a steam hiss, higher when the vent was a last-second save.
  vent(lastSecond) {
    this.noise(0.5, 0.5, lastSecond ? 5200 : 2600);
    if (lastSecond) this.tone(880, 0.25, 'sine', 0.35, 1760);
  }
  // Crack: the crucible breaks — low thud + shattering noise.
  crack() {
    this.tone(90, 0.35, 'sawtooth', 0.55, 40);
    this.noise(0.28, 0.5, 900);
  }

  // Slag hits the crucible: a dull clank.
  slagHit() {
    this.tone(140, 0.18, 'square', 0.4, 70);
    this.noise(0.12, 0.3, 1200);
  }

  // Boss takes a weak-point hit: a deep bell.
  bossHit() {
    this.tone(196, 0.4, 'sine', 0.5, 98);
    this.tone(294, 0.3, 'triangle', 0.3);
  }

  // Boss defeated: a rising fanfare of three bells.
  bossDown() {
    [392, 523, 659, 784].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.35, 'triangle', 0.4), i * 90);
    });
  }

  // Wave cleared: a short warm arpeggio.
  waveClear() {
    [440, 554, 659].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.18, 'sine', 0.35), i * 70);
    });
  }

  // Draft pick: a satisfying click-chime.
  draftPick() {
    this.tone(660, 0.1, 'sine', 0.4);
    setTimeout(() => this.tone(990, 0.16, 'sine', 0.35), 70);
  }

  // Game over: a slow descending line.
  gameOver() {
    [330, 262, 196, 131].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.4, 'triangle', 0.35), i * 160);
    });
  }

  // UI move / confirm.
  uiClick() {
    this.tone(700, 0.05, 'square', 0.2);
  }
}
