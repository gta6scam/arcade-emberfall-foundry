// Game state machine for Emberfall Foundry: title → playing →
// draft → boss waves → game over. Scoring, heat/vent, chain/alloy,
// slag/crack, relics, boss fights and the workshop meta all live
// here. Rendering lives in render.js / hud.js / screens.js.

import { makeRng, range, shuffle, intRange } from './rng.js';
import {
  EMBER_KINDS, REALMS, RELICS, DIFFICULTIES, BOSS, FIXED_SEED,
  realmForWave, relicById, gradeForScore, emberKindById,
} from './data.js';
import {
  CANVAS_W, CANVAS_H, CRUCIBLE_Y, makeEmber, makeCoreEmber,
  makeSpark, updateSpark, makePopup, updatePopup,
  makeBoss, updateBoss, bossThrowPattern, updateEmber,
} from './entities.js';
import { AudioSys } from './audio.js';
import { Input } from './input.js';
import { drawBackground, drawEmber, drawCrucible, drawBoss, drawSpark, drawPopup } from './render.js';
import { drawTopBar, drawHeatGauge, drawChainMeter, drawSlagPips, drawRelicRow, drawControlBar, drawWaveBanner } from './hud.js';
import { drawTitle, drawDraft, drawGameOver, drawPause } from './screens.js';
import { presentationById } from './present.js';

const WAVE_TARGET = 10; // clearing wave 10 wins the run (non-endless)
const CRUCIBLE_BASE_W = 150;
const CRUCIBLE_SPEED = 560;

function loadBest() {
  try {
    const raw = window.localStorage.getItem('emberfall-foundry-meta');
    if (!raw) return { best: 0, ingots: 0, runs: 0 };
    const m = JSON.parse(raw);
    return { best: m.best || 0, ingots: m.ingots || 0, runs: m.runs || 0 };
  } catch (e) {
    return { best: 0, ingots: 0, runs: 0 };
  }
}

function saveBest(meta) {
  try {
    window.localStorage.setItem('emberfall-foundry-meta', JSON.stringify(meta));
  } catch (e) {
    // storage unavailable — the run still counts
  }
}

export class Game {
  constructor(canvas, params) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.params = params || {};
    this.present = presentationById(this.params.present || '2da');
    this.input = new Input(canvas);
    this.audio = new AudioSys();
    this.rng = makeRng(FIXED_SEED);
    this.time = 0;
    this.state = 'title'; // title | playing | draft | gameover | paused
    this.meta = loadBest();
    this.best = this.meta.best;
    this.totalIngots = this.meta.ingots;
    this.workshopLevel = Math.min(20, Math.floor(this.meta.ingots / 50));
    this.resetRun();
  }

  resetRun() {
    // The player's chosen tier and endless flag survive a restart;
    // everything else returns to a fresh forge.
    const keepDifficulty = this.difficulty || DIFFICULTIES[1];
    const keepEndless = !!this.endless;
    this.score = 0;
    this.lives = 3;
    this.wave = 1;
    this.chain = 0;
    this.chainKind = null;
    this.heat = 0;
    this.slag = 0;
    this._missCount = 0;
    this.alloys = 0;
    this.relics = [];
    this.embers = [];
    this.sparks = [];
    this.popups = [];
    this.boss = null;
    this.difficulty = keepDifficulty;
    this.endless = keepEndless;
    this.realm = realmForWave(1);
    this.crucibleX = CANVAS_W / 2;
    this.crucibleW = CRUCIBLE_BASE_W;
    this.spawnTimer = 0;
    this.waveTimer = 0;
    this.waveGoal = 0;
    this.waveCaught = 0;
    this.banner = null;
    this.bannerT = 0;
    this.draftOptions = [];
    this.draftHover = -1;
    this.endReason = '';
    this.shieldUsedThisWave = false;
    this.stats = { wavesCleared: 0, embersCaught: 0, bestChain: 0, alloys: 0, perfectVents: 0, bossDamage: 0, timeSec: 0 };
    this.pausedFrom = null;
    this.frozen = false; // staging hook: a frozen game draws but never updates
  }

  get chainKindName() {
    return this.chainKind ? emberKindById(this.chainKind).name : '';
  }

  get perfectVentAt() {
    return this.hasRelic('vent-master') ? 80 : 90;
  }

  hasRelic(id) {
    return this.relics.some((r) => r.id === id);
  }

  scoreMultiplier() {
    let m = 1;
    if (this.hasRelic('golden-tongs')) m *= 1.25;
    m *= 1 + this.workshopLevel * 0.01;
    return m;
  }

  heatPerCatch() {
    let h = this.difficulty.heat;
    if (this.hasRelic('coolant')) h *= 0.6;
    return h;
  }

  startRun() {
    this.resetRun();
    this.state = 'playing';
    this.audio.ensure();
    this.audio.startDrone();
    this.startWave(1);
  }

  startWave(n) {
    this.wave = n;
    this.realm = realmForWave(n);
    this.waveTimer = 0;
    this.waveCaught = 0;
    this.waveGoal = 14 + n * 3;
    this.spawnTimer = 0.4;
    this.shieldUsedThisWave = false;
    this.embers = [];
    const isBoss = n % 3 === 0;
    if (isBoss) {
      this.boss = makeBoss(this.rng, n);
      this.showBanner(`${BOSS.name} — PHASE ${this.boss.phase}/3`, 'Catch the white CORE embers to hurt it!');
    } else {
      this.boss = null;
      this.showBanner(`WAVE ${n} — ${this.realm.name} REALM`, `Catch ${this.waveGoal} embers to clear the wave`);
    }
  }

  showBanner(text, sub) {
    this.banner = { text, sub };
    this.bannerT = 2.2;
  }

  // ---- scoring events ----

  addScore(base, x, y, label) {
    const pts = Math.round(base * this.scoreMultiplier());
    this.score += pts;
    if (label) this.popups.push(makePopup(x, y, `+${pts} ${label}`, '#ffd23f'));
    return pts;
  }

  catchEmber(e) {
    e.dead = true;
    this.stats.embersCaught++;
    this.waveCaught++;
    const kind = emberKindById(e.kind);

    if (e.type === 'core') {
      this.damageBoss();
      this.sparks.push(...makeSpark(this.rng, e.x, e.y, '#ffffff', 14));
      this.addScore(500, e.x, e.y, 'CORE!');
      this.audio.bossClank();
      return;
    }

    // Chain: same colour in a row grows it, a new colour restarts it.
    if (this.chainKind === e.kind) this.chain++;
    else { this.chain = 1; this.chainKind = e.kind; }
    if (this.chain > this.stats.bestChain) this.stats.bestChain = this.chain;

    const mult = 1 + Math.floor(this.chain / 3) * 0.5;
    const pts = this.addScore(e.points * mult, e.x, e.y, this.chain >= 3 ? `x${this.chain}` : '');
    this.audio.catchBlip(this.chain);
    this.sparks.push(...makeSpark(this.rng, e.x, e.y, kind.color, 6));

    // Heat rises with every catch; venting is the release valve.
    this.heat = Math.min(100, this.heat + this.heatPerCatch());
    if (this.heat >= 100) this.crack('The crucible overheated and cracked!');

    // Five in a row forges an alloy — only while a live chain runs.
    // (A crack resets the chain to 0, and 0 must never forge.)
    if (this.state === 'playing' && this.chain > 0 && this.chain % 5 === 0) this.forgeAlloy(e);
  }

  forgeAlloy(e) {
    this.alloys++;
    this.stats.alloys++;
    let bonus = 1000 * (1 + Math.floor(this.alloys / 3));
    if (this.hasRelic('double-alloy')) bonus *= 2;
    this.addScore(bonus, e.x, e.y - 30, 'ALLOY!');
    this.audio.alloyChime();
    this.sparks.push(...makeSpark(this.rng, e.x, e.y, '#b78cff', 18));
  }

  missEmber(e) {
    e.dead = true;
    this.chain = 0;
    this.chainKind = null;
    const slagStep = this.hasRelic('slag-filter') ? 2 : 1;
    this._missCount = (this._missCount || 0) + 1;
    if (this._missCount % slagStep === 0) {
      this.slag++;
      this.sparks.push(...makeSpark(this.rng, e.x, 660, '#5c5648', 8));
      if (this.slag >= 3) {
        this.slag = 0;
        this.crack('Slag piled up and the crucible cracked!');
      }
    }
  }

  vent() {
    if (this.state !== 'playing' || this.heat < 5) return;
    const perfect = this.heat >= this.perfectVentAt;
    if (perfect) {
      this.stats.perfectVents++;
      this.addScore(500, this.crucibleX, CRUCIBLE_Y - 60, 'PERFECT VENT!');
      this.showBanner('PERFECT VENT!', '+500 — the forge breathes easy');
    } else {
      this.showBanner('VENTED', 'Heat dumped — chain halved');
      if (!this.hasRelic('chain-keeper')) {
        this.chain = Math.floor(this.chain / 2);
        if (this.chain === 0) this.chainKind = null;
      }
    }
    this.heat = 20;
    this.audio.ventHiss();
    this.sparks.push(...makeSpark(this.rng, this.crucibleX, CRUCIBLE_Y - 20, '#ff7a1a', 16));
  }

  crack(reason) {
    if (this.hasRelic('crack-shield') && !this.shieldUsedThisWave) {
      this.shieldUsedThisWave = true;
      this.heat = 40;
      this.showBanner('CRACK SHIELD HELD!', 'The shield took the crack — once per wave');
      this.audio.crackThud();
      return;
    }
    this.lives--;
    this.heat = 0;
    this.chain = 0;
    this.chainKind = null;
    this.audio.crackThud();
    this.sparks.push(...makeSpark(this.rng, this.crucibleX, CRUCIBLE_Y, '#ff2a00', 22));
    if (this.lives <= 0) this.gameOver(reason);
    else this.showBanner(`CRACK!  ${this.lives} ${this.lives === 1 ? 'LIFE' : 'LIVES'} LEFT`, reason);
  }

  damageBoss() {
    if (!this.boss) return;
    const dmg = this.hasRelic('golem-bane') ? 2 : 1;
    this.boss.hp -= dmg;
    this.stats.bossDamage += dmg;
    if (this.boss.hp <= 0) {
      if (this.boss.phase >= 3) {
        this.boss.dead = true;
        this.addScore(5000, this.boss.x, this.boss.y, 'GOLEM DOWN!');
        this.sparks.push(...makeSpark(this.rng, this.boss.x, this.boss.y, '#ff7a1a', 40));
        this.clearWave();
      } else {
        this.boss.phase++;
        this.boss.hp = 3;
        this.showBanner(`${BOSS.name} — PHASE ${this.boss.phase}/3`, 'It burns hotter now!');
        this.audio.waveClear();
      }
    }
  }

  clearWave() {
    this.stats.wavesCleared++;
    const bonus = 250 * this.wave;
    this.addScore(bonus, CANVAS_W / 2, 300, 'WAVE BONUS');
    this.audio.waveClear();
    this.embers = [];
    if (!this.endless && this.wave >= WAVE_TARGET) {
      this.gameOver('You cleared wave 10 — the forge is yours!', true);
      return;
    }
    // Draft one relic, then the next wave.
    this.openDraft();
  }

  openDraft() {
    const pool = shuffle(this.rng, RELICS.filter((r) => !this.hasRelic(r.id)));
    this.draftOptions = pool.slice(0, 3);
    this.draftHover = -1;
    // The wave banner must not ghost through the draft overlay.
    this.banner = null;
    this.bannerT = 0;
    this.state = 'draft';
  }

  pickRelic(i) {
    const r = this.draftOptions[i];
    if (!r) return;
    this.relics.push(r);
    if (r.id === 'magnet') this.crucibleW = CRUCIBLE_BASE_W * 1.4;
    if (r.id === 'phoenix') this.lives = Math.min(5, this.lives + 1);
    this.audio.alloyChime();
    this.state = 'playing';
    this.startWave(this.wave + 1);
  }

  gameOver(reason, won = false) {
    this.state = 'gameover';
    this.endReason = won ? 'VICTORY — ' + reason : reason;
    this.stats.timeSec = this.time;
    // A wave banner must not ghost through the game-over overlay.
    this.banner = null;
    this.bannerT = 0;
    this.audio.stopDrone();
    this.audio.gameOverJingle();
    const ingots = Math.floor(this.score / 1000);
    this.totalIngots += ingots;
    this.meta = { best: Math.max(this.best, Math.floor(this.score)), ingots: this.totalIngots, runs: (this.meta.runs || 0) + 1 };
    this.best = this.meta.best;
    this.workshopLevel = Math.min(20, Math.floor(this.totalIngots / 50));
    saveBest(this.meta);
  }

  // ---- per-frame update ----

  update(dt) {
    // Frozen (staged screenshot) games never update logic; the frame
    // loop still advances `time` so glows keep breathing.
    if (this.frozen) return;
    this.time += dt;
    if (this.bannerT > 0) this.bannerT -= dt;
    for (const p of this.sparks) updateSpark(p, dt);
    this.sparks = this.sparks.filter((p) => p.life > 0);
    for (const p of this.popups) updatePopup(p, dt);
    this.popups = this.popups.filter((p) => p.life > 0);

    if (this.state === 'title') this.updateTitle();
    else if (this.state === 'playing') this.updatePlaying(dt);
    else if (this.state === 'draft') this.updateDraft();
    else if (this.state === 'gameover') this.updateGameOver();
  }

  updateTitle() {
    const inp = this.input;
    if (inp.wasPressed('1')) { this.difficulty = DIFFICULTIES[0]; this.audio.click(); }
    if (inp.wasPressed('2')) { this.difficulty = DIFFICULTIES[1]; this.audio.click(); }
    if (inp.wasPressed('3')) { this.difficulty = DIFFICULTIES[2]; this.audio.click(); }
    if (inp.wasPressed('4')) {
      this.endless = !this.endless;
      this.audio.click();
    }
    if (inp.wasPressed('m')) this.audio.toggleMute();
    if (inp.confirm) this.startRun();
  }

  updatePlaying(dt) {
    const inp = this.input;
    if (inp.wasPressed('p')) {
      this.pausedFrom = 'playing';
      this.state = 'paused';
      return;
    }
    if (inp.wasPressed('m')) this.audio.toggleMute();
    if (inp.wasPressed('r')) { this.startRun(); return; }
    if (inp.vent) this.vent();

    // Move the crucible: keys, or the mouse when it has moved.
    if (inp.left) this.crucibleX -= CRUCIBLE_SPEED * dt;
    if (inp.right) this.crucibleX += CRUCIBLE_SPEED * dt;
    if (inp.usingMouse && !inp.left && !inp.right) {
      const target = inp.mouseX;
      const diff = target - this.crucibleX;
      this.crucibleX += diff * Math.min(1, dt * 14);
    }
    this.crucibleX = Math.max(this.crucibleW / 2 + 8, Math.min(CANVAS_W - this.crucibleW / 2 - 8, this.crucibleX));

    // Heat cools slowly on its own.
    const cool = this.hasRelic('molten-heart') ? 5 : 2.5;
    this.heat = Math.max(0, this.heat - cool * dt);

    const slow = this.hasRelic('ember-net') ? 0.8 : 1;

    // Boss throws on its timer.
    if (this.boss && !this.boss.dead) {
      updateBoss(this.boss, dt, this.rng);
      if (this.boss.throwTimer <= 0) {
        this.boss.throwTimer = BOSS.throwInterval[this.boss.phase - 1];
        const pts = bossThrowPattern(this.boss, this.rng);
        for (const pt of pts) {
          const e = makeEmber(this.rng, this.wave, this.realm, { kind: pt.kind, x: pt.x, y: pt.y, z: 1 });
          e.bossMade = true;
          if (pt.core) {
            const c = makeCoreEmber(this.rng, pt.x, pt.y);
            this.embers.push(c);
          } else {
            this.embers.push(e);
          }
        }
      }
    }

    // Spawn the wave's rain.
    if (!this.boss || this.boss.dead) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = (0.55 + this.rng() * 0.5) * this.difficulty.spawn * (1 - this.wave * 0.02);
        if (this.spawnTimer < 0.22) this.spawnTimer = 0.22;
        this.embers.push(makeEmber(this.rng, this.wave, this.realm));
        if (this.wave >= 5 && this.rng() < 0.4) {
          this.embers.push(makeEmber(this.rng, this.wave, this.realm));
        }
      }
    }

    // Move embers, catch or miss them at the crucible line.
    for (const e of this.embers) {
      updateEmber(e, dt, slow * this.difficulty.fall);
      const halfW = this.crucibleW / 2;
      const caught = e.y >= CRUCIBLE_Y - 26 && e.y <= CRUCIBLE_Y + 30
        && Math.abs(e.x - this.crucibleX) <= halfW + e.radius;
      if (caught) this.catchEmber(e);
      else if (e.y > CANVAS_H + 20) this.missEmber(e);
    }
    this.embers = this.embers.filter((e) => !e.dead);

    // A non-boss wave clears once enough embers are caught.
    if (!this.boss && this.waveCaught >= this.waveGoal) this.clearWave();
    // A boss wave clears when the golem dies (handled in damageBoss).
    if (this.state === 'playing' && this.boss && this.boss.dead) {
      this.boss = null;
    }
  }

  updateDraft() {
    const inp = this.input;
    // Hover follows the mouse over the three cards.
    this.draftHover = -1;
    if (inp.usingMouse) {
      for (let i = 0; i < 3; i++) {
        const bx = 190 + i * 310;
        if (inp.mouseX >= bx && inp.mouseX <= bx + 280 && inp.mouseY >= 180 && inp.mouseY <= 440) {
          this.draftHover = i;
        }
      }
      if (inp.mouseClicked && this.draftHover >= 0) {
        this.pickRelic(this.draftHover);
        return;
      }
    }
    if (inp.wasPressed('1')) this.pickRelic(0);
    if (inp.wasPressed('2')) this.pickRelic(1);
    if (inp.wasPressed('3')) this.pickRelic(2);
  }

  updateGameOver() {
    const inp = this.input;
    if (inp.confirm || inp.mouseClicked) {
      this.audio.click();
      this.state = 'title';
      this.resetRun();
    }
  }

  // ---- drawing ----

  draw() {
    const ctx = this.ctx;
    const present = this.present;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    drawBackground(ctx, this.realm, present, this.time, this.heat);

    if (this.state === 'title') {
      this.drawPlayfield(ctx);
      drawTitle(ctx, this, this.time);
      return;
    }

    this.drawPlayfield(ctx);
    drawTopBar(ctx, this);
    drawHeatGauge(ctx, this);
    drawChainMeter(ctx, this);
    drawSlagPips(ctx, this);
    drawRelicRow(ctx, this);
    drawControlBar(ctx, this);

    if (this.banner && this.bannerT > 0) {
      drawWaveBanner(ctx, this.banner.text, this.banner.sub, Math.min(1, this.bannerT));
    }

    if (this.state === 'draft') drawDraft(ctx, this);
    else if (this.state === 'gameover') drawGameOver(ctx, this);
    else if (this.state === 'paused') drawPause(ctx);
  }

  drawPlayfield(ctx) {
    const present = this.present;
    if (this.boss && !this.boss.dead) drawBoss(ctx, this.boss, present, this.time);
    for (const e of this.embers) drawEmber(ctx, e, present);
    drawCrucible(ctx, this.crucibleX, CRUCIBLE_Y, this.crucibleW, this.heat, present, this.time);
    for (const p of this.sparks) drawSpark(ctx, p);
    for (const p of this.popups) drawPopup(ctx, p);
  }
}
