// main.js — EMBERFALL FOUNDRY: boot, frame loop, and staged screenshot scenes.
// One job: wire the modules together and run the game. All rules live in game.js,
// all drawing in render.js/hud.js/screens.js — this file only starts the loop,
// routes the frame to the right screen, and builds the four staged scenes
// (?shot=cover|coverB|title|choice|end&seed=N) that the screenshots are taken from.

import { Game } from './game.js';
import { Input, VIEW_W, VIEW_H } from './input.js';
import { AudioSys } from './audio.js';
import { drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { drawTitle, drawDraft, drawOver } from './screens.js';
import { makeRng, hashSeed } from './rng.js';
import { makeEmber, makeSlag, makeFloatText } from './entities.js';
import { realmForWave } from './data-realms.js';
import { bossForWave } from './data-bosses.js';
import { Boss } from './boss.js';
import { gradeFor } from './game.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const audio = new AudioSys();
const game = new Game(audio);

// First gesture unlocks audio (browser autoplay rule) — any key or click.
const unlock = () => audio.ensure();
window.addEventListener('keydown', unlock, { once: false });
window.addEventListener('mousedown', unlock, { once: false });

// --- staged scenes -------------------------------------------------------------
// ?shot=cover   wave-8 climax: SUNFORGE TITAN phase 3/3, combo ×6, 6-digit score.
// ?shot=coverB  wave-11 variant: SLAG GOLEM tier 2 phase 3/3, different realm.
// ?shot=title   the title screen with GOAL / WIN / LOSE / HOW TO PLAY.
// ?shot=choice  the relic draft after wave 5 (a real choice, three cards).
// ?shot=end     game over: grade + full stats + RUN AGAIN.
// &seed=N pins the scene's RNG so the same URL renders the same frame.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = params.has('seed') ? Number(params.get('seed')) || 7 : 7;

function denseEmberField(rng, count, yMin, yMax, slagCount) {
  const field = [];
  for (let i = 0; i < count; i++) {
    const e = makeEmber(rng, 8);
    e.x = rng.range(90, VIEW_W - 90);
    e.y = rng.range(yMin, yMax);
    field.push(e);
  }
  for (let i = 0; i < slagCount; i++) {
    const s = makeSlag(rng, 8);
    s.x = rng.range(120, VIEW_W - 120);
    s.y = rng.range(yMin + 60, yMax);
    field.push(s);
  }
  return field;
}

function stageBossClimax(wave, bossHp, score, chain, chainColor, heat, alloys, relics, seedN) {
  const rng = makeRng(seedN);
  game.startRun(1, seedN);
  game.wave = wave;
  game.realm = realmForWave(wave);
  game.score = score;
  game.chain = chain;
  game.chainColor = chainColor;
  game.heat = heat;
  game.alloys = alloys;
  game.ownedRelics = relics.slice();
  game.relicLevels = {};
  for (const id of relics) game.relicLevels[id] = 1;
  game.rebuildCrucible();
  game.crucible.x = VIEW_W / 2 - 40;
  const def = bossForWave(wave);
  def.hp = Math.round(def.hp * 1.0) + (def.tier - 1) * 4;
  const boss = new Boss(def, rng);
  boss.hp = bossHp;
  boss.phase = 3;
  boss.weak.open = 4.2;
  boss.weakTimer = 3.1;
  boss.throwTimer = 0.9;
  game.boss = boss;
  game.embers = denseEmberField(rng, 42, 120, 560, 3);
  game.waveTime = 999;
  game.banner = null;
  game.stats.caught = 214;
  game.stats.forged = Object.values(alloys).reduce((a, b) => a + b, 0);
  game.stats.bestChain = chain;
  game.floats.push(makeFloatText(640, 420, 'FORGED BRASS ALLOY  +200', '#ffd23e', true));
  game.floats.push(makeFloatText(430, 500, '+240', '#ffc233', false));
  // Staged floats never fade: the cover is a frozen frame, not a live moment.
  for (const f of game.floats) f.life = 99;
  game.particles.burst(640, 300, '#ffc233', 18);
  game.particles.burst(430, 430, '#ff6a00', 12);
  game.screen = 'play';
  game.frozen = true;
}

function stageCover() {
  stageBossClimax(
    8, 6, 284130, 6, 'brass', 82,
    { 'BRASS ALLOY': 4, 'COPPER BOND': 2, 'GLASS STEEL': 1, 'STAR MASTERWORK': 1 },
    ['wide-magnet', 'coolant-coil', 'double-alloy'],
    seed,
  );
}

function stageCoverB() {
  stageBossClimax(
    11, 5, 412870, 8, 'glass', 64,
    { 'GLASS STEEL': 3, 'BRASS ALLOY': 3, 'COPPER BOND': 2 },
    ['wide-magnet', 'hot-hands', 'phase-lens'],
    seed + 101,
  );
}

function stageTitle() {
  game.screen = 'title';
  game.frozen = true;
  game.selectedDiff = 1;
  const rng = makeRng(seed);
  game.embers = denseEmberField(rng, 22, 60, 660, 0);
  for (let i = 0; i < 40; i++) game.particles.ambient(0.5);
}

function stageChoice() {
  const rng = makeRng(seed);
  game.startRun(1, seed);
  game.wave = 5;
  game.realm = realmForWave(5);
  game.score = 96420;
  game.lives = 2;
  game.chain = 4;
  game.chainColor = 'brass';
  game.heat = 47;
  game.alloys = { 'COPPER BOND': 1, 'BRASS ALLOY': 2 };
  game.ownedRelics = ['wide-magnet', 'coolant-coil'];
  game.relicLevels = { 'wide-magnet': 1, 'coolant-coil': 1 };
  game.rebuildCrucible();
  game.draft.open(rng, game.ownedRelics, 5);
  game.embers = denseEmberField(rng, 30, 100, 560, 2);
  game.banner = null;
  game.screen = 'draft';
  game.frozen = true;
}

function stageEnd() {
  game.startRun(1, seed);
  game.wave = 11;
  game.realm = realmForWave(11);
  game.score = 184739;
  game.lives = 0;
  game.chain = 0;
  game.chainColor = null;
  game.heat = 100;
  game.alloys = { 'BRASS ALLOY': 5, 'COPPER BOND': 3, 'GLASS STEEL': 2, 'STAR MASTERWORK': 1 };
  game.ownedRelics = ['wide-magnet', 'coolant-coil', 'double-alloy', 'phase-lens'];
  game.stats = { caught: 412, missed: 58, forged: 11, vents: 19, perfectVents: 6, cracks: 2, slagHits: 1, bossKills: 3, bestChain: 10 };
  game.timePlayed = 512;
  game.overReason = 'THE CRUCIBLE CRACKED — WAVE 11';
  game.grade = gradeFor(game.score);
  game.ingotsBanked = 18;
  game.banner = null;
  game.embers = denseEmberField(makeRng(seed), 30, 100, 560, 2);
  game.screen = 'over';
  game.frozen = true;
}

if (shot === 'cover') stageCover();
else if (shot === 'coverB') stageCoverB();
else if (shot === 'title') stageTitle();
else if (shot === 'choice') stageChoice();
else if (shot === 'end') stageEnd();

// --- debug handle --------------------------------------------------------------
// A foreign harness (playtest / screenshot driver) reads the live state here.
// It is a window into the running game, not a cheat: nothing here changes the game.
window.__EMBERFALL__ = {
  game,
  snapshot() {
    return {
      screen: game.screen,
      score: game.score,
      lives: game.lives,
      wave: game.wave,
      chain: game.chain,
      heat: Math.round(game.heat),
      embers: game.embers.length,
      alloys: Object.keys(game.alloys).length,
      relics: game.ownedRelics.length,
      boss: game.boss ? { name: game.boss.def.name, hp: game.boss.hp, phase: game.boss.phase } : null,
      stats: game.stats,
      paused: game.paused,
    };
  },
};

// --- frame loop ------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt, input);
  // Mouse click on a draft card picks it (same as keys 1/2/3).
  if (game.screen === 'draft' && input.mouseClicked) {
    const cw = 300;
    const gap = 36;
    const total = cw * 3 + gap * 2;
    const x0 = (VIEW_W - total) / 2;
    const mx = input.mouseX;
    const my = input.mouseY;
    if (my >= 196 && my <= 526) {
      for (let i = 0; i < 3; i++) {
        if (mx >= x0 + i * (cw + gap) && mx <= x0 + i * (cw + gap) + cw) {
          const relic = game.draft.pick(i, game);
          if (relic) {
            audio.draftPick();
            game.frozen = false;
            game.startWave(game.wave + 1);
          }
          break;
        }
      }
    }
  }
  if (game.screen === 'title') game.particles.ambient(dt);
  draw(dt);
  input.endFrame();
  requestAnimationFrame(frame);
}

function draw(dt) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (game.screen === 'title') {
    drawTitle(ctx, game);
  } else if (game.screen === 'draft') {
    drawWorld(ctx, game);
    drawHud(ctx, game);
    drawDraft(ctx, game);
  } else if (game.screen === 'over') {
    drawWorld(ctx, game);
    drawOver(ctx, game);
  } else {
    drawWorld(ctx, game);
    drawHud(ctx, game);
  }
}

requestAnimationFrame(frame);
