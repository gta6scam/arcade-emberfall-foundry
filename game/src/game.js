// game.js — EMBERFALL FOUNDRY: the state machine and the rules.
// One job: own every rule — waves, chains, alloys, heat, vent, cracks, bosses,
// drafts, lives, score, grades. Rendering lives in render.js/hud.js/screens.js;
// this file never draws a pixel. Input is read here, sounds are triggered here.

import { makeRng, hashSeed } from './rng.js';
import { realmForWave, catchScore, alloyName, ALLOY_TIERS } from './data-realms.js';
import { bossForWave, phaseFor } from './data-bosses.js';
import { makeEmber, makeSlag, makeCrucible, makeFloatText, stepFall, stepFloatText, caughtBy } from './entities.js';
import { Particles } from './particles.js';
import { Boss } from './boss.js';
import { Draft } from './draft.js';
import { loadWorkshop, bankIngots } from './storage.js';
import { VIEW_W } from './input.js';

export const DIFFICULTIES = [
  { id: 'apprentice', name: 'APPRENTICE', spawn: 0.8, heat: 0.8, bossHp: 0.8, desc: 'Slow falls, cool iron. Learn the forge.' },
  { id: 'journeyman', name: 'JOURNEYMAN', spawn: 1.0, heat: 1.0, bossHp: 1.0, desc: 'The true foundry pace. For hunters.' },
  { id: 'master', name: 'MASTER', spawn: 1.28, heat: 1.25, bossHp: 1.25, desc: 'Fast falls, hot iron, fat bosses. For legends.' },
];

export function gradeFor(score) {
  if (score >= 250000) return 'S';
  if (score >= 150000) return 'A';
  if (score >= 80000) return 'B';
  if (score >= 30000) return 'C';
  return 'D';
}

export class Game {
  constructor(audio) {
    this.audio = audio;
    this.particles = new Particles();
    this.draft = new Draft();
    this.workshop = loadWorkshop();
    this.screen = 'title';
    this.difficulty = DIFFICULTIES[1];
    this.selectedDiff = 1;
    this.resetRunState();
  }

  resetRunState() {
    this.score = 0;
    this.lives = 3;
    this.wave = 0;
    this.chain = 0;
    this.chainColor = null;
    this.heat = 0;
    this.alloys = {};
    this.ownedRelics = [];
    this.relicLevels = {};
    this.embers = [];
    this.floats = [];
    this.boss = null;
    this.crucible = null;
    this.stats = { caught: 0, missed: 0, forged: 0, vents: 0, perfectVents: 0, cracks: 0, slagHits: 0, bossKills: 0, bestChain: 0 };
    this.timePlayed = 0;
    this.waveTime = 0;
    this.waveDuration = 30;
    this.spawnTimer = 0;
    this.banner = null;
    this.shake = 0;
    this.paused = false;
    this.frozen = false; // staged screenshot scenes: render, but do not simulate
    this.overReason = '';
    this.grade = 'D';
    this.crackShieldReady = true;
    this.slagPlateReady = true;
    this.ingotsBanked = 0;
    this.rng = makeRng(hashSeed('emberfall'));
  }

  // --- run lifecycle ---------------------------------------------------------
  startRun(difficultyIdx, seed) {
    this.resetRunState();
    this.difficulty = DIFFICULTIES[difficultyIdx] || DIFFICULTIES[1];
    if (seed !== undefined) this.rng = makeRng(seed);
    this.screen = 'play';
    this.startWave(1);
  }

  startWave(n) {
    this.wave = n;
    this.realm = realmForWave(n);
    this.embers = [];
    this.waveDuration = n >= 16 ? 40 : 26 + n * 1.2;
    this.waveTime = this.waveDuration;
    this.spawnTimer = 0.4;
    this.crackShieldReady = this.ownedRelics.includes('crack-shield');
    this.slagPlateReady = this.ownedRelics.includes('slag-plating');
    if (!this.crucible) this.rebuildCrucible();
    const bossDef = bossForWave(n);
    if (bossDef) {
      bossDef.hp = Math.round(bossDef.hp * this.difficulty.bossHp) + (bossDef.tier - 1) * 4;
      this.boss = new Boss(bossDef, this.rng);
      this.banner = { text: `WAVE ${n} — ${bossDef.name}`, sub: bossDef.taunt, t: 2.6 };
    } else {
      this.boss = null;
      this.banner = { text: `WAVE ${n} — ${this.realm.name}`, sub: this.realm.tag, t: 2.2 };
    }
    if (this.ownedRelics.includes('sun-ingot')) {
      this.chain = 3;
      this.chainColor = 'copper';
    }
    // Every path into a wave lands in play: startRun, a draft pick, a click.
    this.screen = 'play';
  }

  rebuildCrucible() {
    const oldX = this.crucible ? this.crucible.x : VIEW_W / 2;
    this.crucible = makeCrucible(this.workshop.levels, this.ownedRelics);
    this.crucible.x = oldX;
  }

  hasRelic(id) {
    return this.ownedRelics.includes(id);
  }

  // --- per-frame ---------------------------------------------------------------
  update(dt, input) {
    // A frozen staged scene renders exactly as staged: no falling, no
    // catching, no heat decay — the cover keeps its chain, lives and heat.
    // The screens still answer input, so a staged game-over restarts with R
    // and a staged draft still takes a pick (which unfreezes the game).
    if (this.frozen) {
      if (this.screen === 'draft') this.updateDraft(dt, input);
      else if (this.screen === 'title') this.updateTitle(dt, input);
      else if (this.screen === 'over') this.updateOver(dt, input);
      this.particles.update(dt);
      for (const f of this.floats) stepFloatText(f, dt);
      this.floats = this.floats.filter((f) => !f.dead);
      return;
    }
    if (this.banner) {
      this.banner.t -= dt;
      if (this.banner.t <= 0) this.banner = null;
    }
    this.shake = Math.max(0, this.shake - dt * 2.4);
    if (this.screen === 'play') this.updatePlay(dt, input);
    else if (this.screen === 'draft') this.updateDraft(dt, input);
    else if (this.screen === 'title') this.updateTitle(dt, input);
    else if (this.screen === 'over') this.updateOver(dt, input);
    this.particles.update(dt);
    for (const f of this.floats) stepFloatText(f, dt);
    this.floats = this.floats.filter((f) => !f.dead);
  }

  updateTitle(dt, input) {
    if (input.wasPressed('1')) this.selectedDiff = 0;
    if (input.wasPressed('2')) this.selectedDiff = 1;
    if (input.wasPressed('3')) this.selectedDiff = 2;
    if (input.wasPressed('1', '2', '3')) {
      this.audio.ensure();
      this.audio.uiClick();
    }
    if (input.wasPressed('enter', ' ')) {
      this.audio.ensure();
      this.startRun(this.selectedDiff);
    }
  }

  updateDraft(dt, input) {
    const idx = ['1', '2', '3'].findIndex((k) => input.wasPressed(k));
    if (idx >= 0) {
      const relic = this.draft.pick(idx, this);
      if (relic) {
        this.audio.draftPick();
        this.frozen = false;
        this.startWave(this.wave + 1);
      }
    }
  }

  updateOver(dt, input) {
    if (input.wasPressed('r', 'enter')) {
      this.audio.uiClick();
      this.screen = 'title';
      this.workshop = loadWorkshop();
    }
  }

  // --- play --------------------------------------------------------------------
  updatePlay(dt, input) {
    if (input.wasPressed('p')) this.paused = !this.paused;
    if (input.wasPressed('m')) this.audio.toggleMute();
    if (this.paused) return;
    this.timePlayed += dt;

    // Move the crucible: keys drive it, the mouse guides it.
    const c = this.crucible;
    let vx = 0;
    if (input.left()) vx -= c.speed;
    if (input.right()) vx += c.speed;
    if (vx !== 0) {
      c.x += vx * dt;
      c.tilt = vx > 0 ? 0.1 : -0.1;
    } else if (input.mouseActive) {
      const dx = input.mouseX - c.x;
      c.x += dx * Math.min(1, dt * 16);
      c.tilt = Math.max(-0.12, Math.min(0.12, dx * 0.0012));
    } else {
      c.tilt *= 0.9;
    }
    c.x = Math.max(c.w / 2 + 8, Math.min(VIEW_W - c.w / 2 - 8, c.x));

    // Vent on Space.
    if (input.wasPressed(' ')) this.vent();

    // Heat always cools a little; faster with HOT HANDS.
    const coolRate = this.hasRelic('hot-hands') ? 9 : 4.5;
    this.heat = Math.max(0, this.heat - coolRate * dt);

    // Spawn.
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = this.spawnInterval();
      this.spawnOne();
    }

    // Boss.
    if (this.boss) {
      this.boss.update(dt, (spec) => this.spawnBossEmber(spec));
      if (this.boss.dead) {
        this.stats.bossKills += 1;
        this.addScore(1500, this.boss.x, 300, '#ffd23e', true);
        this.floats.push(makeFloatText(this.boss.x, 330, `${this.boss.def.name} SHATTERED  +1500`, '#ffd23e', true));
        this.particles.bossFlash(this.boss.x, this.boss.y);
        this.audio.bossDown();
        this.boss = null;
        this.clearWave();
      }
    }

    // Falling things.
    for (const e of this.embers) {
      const landed = stepFall(e, dt);
      if (landed === 'floor') {
        e.dead = true;
        if (e.kind === 'ember') this.missEmber(e);
        continue;
      }
      if (caughtBy(e, c)) {
        e.dead = true;
        if (e.kind === 'slag') this.hitSlag(e);
        else this.catchEmber(e);
      }
    }
    this.embers = this.embers.filter((e) => !e.dead);

    // Ambient motes + wave countdown (normal waves only).
    this.particles.ambient(dt);
    if (!this.boss) {
      this.waveTime -= dt;
      if (this.waveTime <= 0) this.clearWave();
    }
  }

  spawnInterval() {
    const base = Math.max(0.34, 0.92 - this.wave * 0.045);
    const bellows = this.hasRelic('bellows') ? 0.75 : 1;
    return (base / this.difficulty.spawn) * bellows * this.rng.range(0.8, 1.25);
  }

  spawnOne() {
    const slagChance = Math.min(0.16, 0.05 + this.wave * 0.004);
    if (this.rng.chance(slagChance)) {
      this.embers.push(makeSlag(this.rng, this.wave));
    } else {
      this.embers.push(makeEmber(this.rng, this.wave));
    }
  }

  spawnBossEmber(spec) {
    if (spec.slag) {
      const s = makeSlag(this.rng, this.wave);
      s.x = spec.x;
      s.y = spec.y;
      this.embers.push(s);
      return;
    }
    const e = makeEmber(this.rng, this.wave, { big: spec.big });
    e.x = spec.x;
    e.y = spec.y;
    e.vx = spec.vx || 0;
    this.embers.push(e);
  }

  // --- scoring, chains, alloys ---------------------------------------------------
  catchEmber(e) {
    const colorId = e.color.id;
    this.stats.caught += 1;
    // Chain: same colour grows it, a new colour restarts it at 1.
    if (this.chainColor === colorId) this.chain += 1;
    else {
      this.chain = 1;
      this.chainColor = colorId;
    }
    this.stats.bestChain = Math.max(this.stats.bestChain, this.chain);

    // Score: weight x chain, plus forge bonus on alloy tiers.
    let pts = catchScore(colorId, this.chain);
    if (this.hasRelic('golden-touch') && (colorId === 'brass' || colorId === 'star')) pts = Math.round(pts * 1.5);
    if (this.hasRelic('bellows')) pts = Math.round(pts * 1.25);
    if (this.hasRelic('heavy-crucible')) pts = Math.round(pts * 1.4);
    // Forge an alloy when the chain crosses a tier.
    if (ALLOY_TIERS.some((t) => t.min === this.chain)) {
      const name = alloyName(colorId, this.chain);
      this.alloys[name] = (this.alloys[name] || 0) + 1;
      this.stats.forged += 1;
      let bonus = 100 * ALLOY_TIERS.findIndex((t) => t.min === this.chain) + 100;
      bonus = Math.round(bonus * (1 + 0.15 * this.workshop.levels.press));
      if (this.hasRelic('double-alloy')) bonus *= 2;
      pts += bonus;
      this.floats.push(makeFloatText(e.x, e.y - 30, `FORGED ${name}  +${bonus}`, '#ffd23e', true));
      this.particles.burst(e.x, e.y, '#ffd23e', 16);
      this.audio.alloyChord();
    } else {
      this.audio.catchBlip(this.chain);
    }
    this.addScore(pts, e.x, e.y, e.color.core, false);
    this.particles.burst(e.x, e.y - 8, e.color.color, this.chain >= 5 ? 10 : 5);

    // Heat: every catch stokes the furnace. Faster chains run hotter.
    let heatGain = (5 + this.chain * 0.35) * this.difficulty.heat;
    if (this.hasRelic('coolant-coil')) heatGain *= 0.7;
    if (this.hasRelic('heavy-crucible')) heatGain *= 0.9;
    this.heat += heatGain;
    if (this.heat >= 100) this.crack();

    // Boss weak-point hit?
    if (this.boss) {
      const hit = this.boss.tryHit(colorId);
      if (hit) {
        const wp = this.boss.weakPos();
        this.addScore(200, wp.x, wp.y, '#ffffff', false);
        this.floats.push(makeFloatText(wp.x, wp.y - 40, 'WEAK POINT!  +200', '#ffffff', true));
        this.particles.bossFlash(wp.x, wp.y);
        this.audio.bossHit();
      }
    }
  }

  missEmber(e) {
    this.stats.missed += 1;
    if (!this.hasRelic('chain-keeper')) {
      this.chain = 0;
      this.chainColor = null;
    }
  }

  hitSlag(e) {
    this.stats.slagHits += 1;
    this.particles.shatter(e.x, e.y);
    this.audio.slagHit();
    if (this.slagPlateReady) {
      this.slagPlateReady = false;
      this.heat = Math.min(99, this.heat + 25);
      this.floats.push(makeFloatText(e.x, e.y - 30, 'SLAG PLATING HELD!', '#c9f2ff', true));
      return;
    }
    this.loseLife('SLAG TO THE CRUCIBLE');
  }

  // --- heat, vent, crack ---------------------------------------------------------
  vent() {
    if (this.screen !== 'play' || this.paused) return;
    const lastSecond = this.heat >= 80;
    this.stats.vents += 1;
    if (lastSecond) {
      this.stats.perfectVents += 1;
      const bonus = 400 + 100 * this.chain;
      this.addScore(bonus, this.crucible.x, this.crucible.y - 60, '#ffd23e', true);
      this.floats.push(makeFloatText(this.crucible.x, this.crucible.y - 90, `LAST-SECOND VENT!  +${bonus}`, '#ffd23e', true));
    } else {
      this.floats.push(makeFloatText(this.crucible.x, this.crucible.y - 60, 'VENTED', '#c9f2ff', false));
    }
    if (!this.hasRelic('quick-vent')) {
      this.chain = Math.floor(this.chain / 2);
      if (this.chain === 0) this.chainColor = null;
    }
    this.heat = 0;
    this.particles.ventJet(this.crucible.x, this.crucible.y);
    this.audio.vent(lastSecond);
  }

  crack() {
    this.stats.cracks += 1;
    this.heat = 40;
    this.chain = 0;
    this.chainColor = null;
    this.shake = 0.7;
    this.particles.shatter(this.crucible.x, this.crucible.y);
    this.audio.crack();
    if (this.crackShieldReady) {
      this.crackShieldReady = false;
      this.floats.push(makeFloatText(this.crucible.x, this.crucible.y - 80, 'CRACK SHIELD HELD!', '#c9f2ff', true));
      return;
    }
    this.loseLife('THE CRUCIBLE CRACKED');
  }

  loseLife(reason) {
    this.lives -= 1;
    this.shake = 0.9;
    if (this.lives <= 0) this.gameOver(reason);
  }

  // --- waves, draft, game over -----------------------------------------------------
  addScore(pts, x, y, color, big) {
    this.score += pts;
    if (!big) this.floats.push(makeFloatText(x, y - 14, `+${pts}`, color, false));
  }

  clearWave() {
    if (this.screen !== 'play') return;
    const bonus = 250 + this.wave * 50;
    this.score += bonus;
    this.audio.waveClear();
    this.embers = [];
    this.draft.open(this.rng, this.ownedRelics, this.wave);
    this.screen = 'draft';
  }

  gameOver(reason) {
    this.screen = 'over';
    this.overReason = reason;
    this.grade = gradeFor(this.score);
    this.audio.gameOver();
    const ws = bankIngots(this.score);
    this.ingotsBanked = Math.floor(this.score / 10000);
    this.workshop = ws;
  }

  // Rows for the end screen: full run stats, nothing hidden.
  overStats() {
    const acc = this.stats.caught + this.stats.missed;
    return [
      ['FINAL SCORE', this.score.toLocaleString('en-US')],
      ['GRADE', this.grade],
      ['WAVE REACHED', `WAVE ${this.wave} — ${this.realm ? this.realm.name : ''}`],
      ['EMBERS CAUGHT', `${this.stats.caught}  (${acc ? Math.round((100 * this.stats.caught) / acc) : 100}% caught)`],
      ['BEST CHAIN', `×${this.stats.bestChain}`],
      ['ALLOYS FORGED', `${this.stats.forged}`],
      ['BOSSES SHATTERED', `${this.stats.bossKills}`],
      ['LAST-SECOND VENTS', `${this.stats.perfectVents} / ${this.stats.vents} vents`],
      ['CRACKS', `${this.stats.cracks}`],
      ['TIME IN THE FORGE', `${Math.floor(this.timePlayed / 60)}:${String(Math.floor(this.timePlayed % 60)).padStart(2, '0')}`],
      ['INGOTS BANKED', `+${this.ingotsBanked}  (workshop)`],
    ];
  }
}
