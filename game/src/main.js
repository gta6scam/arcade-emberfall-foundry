// Bootstrap for Emberfall Foundry: canvas setup, the fixed-timestep
// loop, and the deterministic screenshot states used by the maker's
// own capture script (?shot=cover|title|choice|end). The shot hooks
// only arrange state — they never change how the game plays.

import { Game } from './game.js';
import { makeEmber, makeCoreEmber, makeBoss, makeSpark } from './entities.js';
import { makeRng, range } from './rng.js';
import { DIFFICULTIES, RELICS, realmForWave } from './data.js';
import { presentationById } from './present.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
const presentId = params.get('present') || '3da'; // duel winner: 3D-A deep perspective
const shot = params.get('shot') || '';

const game = new Game(canvas, { present: presentId });
game.present = presentationById(presentId);
// Exposed for the maker's own playtest harness only.
window.__emberfall = game;

// Deterministic staged states for the maker's screenshots. Each one
// builds the same scene every time from the fixed seed.
function stageCover() {
  const rng = makeRng(20261201);
  game.startRun();
  game.difficulty = DIFFICULTIES[1];
  game.wave = 8;
  game.realm = realmForWave(8);
  game.score = 284750;
  game.lives = 3;
  game.chain = 6;
  game.chainKind = 'brass';
  game.heat = 87;
  game.alloys = 4;
  game.stats = { wavesCleared: 7, embersCaught: 214, bestChain: 9, alloys: 4, perfectVents: 3, bossDamage: 7, timeSec: 342 };
  game.relics = [RELICS[0], RELICS[1], RELICS[2], RELICS[5]];
  game.boss = makeBoss(rng, 9);
  game.boss.phase = 3;
  game.boss.hp = 1;
  game.boss.x = 640;
  game.boss.y = 215;
  // A dense late-phase rain: boss patterns plus the wave's own embers.
  const kinds = ['copper', 'brass', 'glass', 'star', 'sun'];
  for (let i = 0; i < 42; i++) {
    const e = makeEmber(rng, 8, game.realm, { kind: kinds[i % kinds.length], z: range(rng, 0.6, 1) });
    e.y = range(rng, 100, 580);
    e.x = range(rng, 40, 1240);
    game.embers.push(e);
  }
  const core = makeCoreEmber(rng, 640, 300);
  game.embers.push(core);
  const core2 = makeCoreEmber(rng, 420, 210);
  game.embers.push(core2);
  for (let i = 0; i < 40; i++) {
    game.sparks.push(...makeSpark(rng, range(rng, 200, 1080), range(rng, 200, 600), '#ff7a1a', 1));
  }
  // Staged sparks must still be alive when the shutter falls (~1.1 s in).
  for (const p of game.sparks) { p.life = 99; p.maxLife = 99; }
  game.popups.push(
    { x: 420, y: 300, text: '+1,250  x6', color: '#ffd23f', life: 99, maxLife: 99 },
    { x: 880, y: 260, text: 'ALLOY!', color: '#b78cff', life: 99, maxLife: 99 },
    { x: 640, y: 520, text: '+500 PERFECT VENT!', color: '#39d5ff', life: 99, maxLife: 99 },
  );
  // No wave banner on the cover: the HUD already says WAVE 8 and
  // STARMETAL, and a giant banner would hide the golem's weak core
  // and the score popups behind it.
  game.banner = null;
  game.bannerT = 0;
  game.state = 'playing';
  // Freeze: the cover is a photograph of a climax, not a live run —
  // no ember may fall, no chain may break, no crack may fire.
  game.frozen = true;
}

function stageChoice() {
  game.startRun();
  game.wave = 4;
  game.score = 48250;
  game.lives = 3;
  game.banner = null;
  game.bannerT = 0;
  game.draftOptions = [RELICS[0], RELICS[3], RELICS[7]];
  game.draftHover = 1;
  game.state = 'draft';
}

function stageEnd() {
  game.startRun();
  game.score = 152480;
  game.lives = 0;
  game.wave = 9;
  game.stats = { wavesCleared: 8, embersCaught: 296, bestChain: 11, alloys: 6, perfectVents: 4, bossDamage: 9, timeSec: 486 };
  game.relics = [RELICS[0], RELICS[1], RELICS[2], RELICS[5], RELICS[8]];
  game.endReason = 'The crucible overheated and cracked!';
  game.banner = null;
  game.bannerT = 0;
  game.state = 'gameover';
}

function stageTitle() {
  game.state = 'title';
  game.best = 152480;
  game.totalIngots = 312;
  game.workshopLevel = 6;
}

if (shot === 'cover') stageCover();
else if (shot === 'choice') stageChoice();
else if (shot === 'end') stageEnd();
else if (shot === 'title') stageTitle();

// Fixed-step loop: 60 updates a second, dt clamped so a slow frame
// can never fling an ember across the screen.
let last = performance.now();
let acc = 0;
function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.1) dt = 0.1;
  acc += dt;
  const step = 1 / 60;
  let guard = 0;
  if (game.frozen) {
    // Staged screenshot state: hold every ember, spark and popup
    // exactly where the staging put it; only the clock breathes.
    game.time += dt;
    acc = 0;
  } else {
    while (acc >= step && guard < 5) {
      game.update(step);
      // Edge-triggered presses belong to exactly one update step: a
      // key that flips game-over back to title must not be re-read by
      // the title screen in the same frame and start a run at once.
      game.input.endFrame();
      acc -= step;
      guard++;
    }
  }
  game.draw();
  game.input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Pause when the tab hides, so a run never dies off-screen.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.state === 'playing') {
    game.pausedFrom = 'playing';
    game.state = 'paused';
  }
});
window.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'p' && game.state === 'paused') {
    game.state = game.pausedFrom || 'playing';
  }
});
