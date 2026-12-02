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
  // The cover is the run's climax: the LAST boss phase on the final
  // wave, 10/10, with a six-digit score and a full set of lives.
  game.wave = 10;
  game.realm = realmForWave(10);
  game.score = 486250;
  game.lives = 3;
  game.chain = 7;
  game.chainKind = 'star';
  game.heat = 82;
  game.slag = 1;
  game.alloys = 6;
  game.stats = { wavesCleared: 9, embersCaught: 342, bestChain: 11, alloys: 6, perfectVents: 4, bossDamage: 8, timeSec: 512 };
  game.relics = [RELICS[0], RELICS[1], RELICS[2], RELICS[5]];
  game.boss = makeBoss(rng, 10);
  game.boss.phase = 3;
  game.boss.hp = 1;
  game.boss.x = 640;
  game.boss.y = 260;
  // A readable rain, not a soup: twelve large embers placed by hand
  // in the open mid/lower field. None enters the HUD bands (top
  // 200px, the relic column, the slag corner), so every label on
  // the sheet stays whole and the verb "catch the ember" reads.
  const placed = [
    [150, 330, 'copper'], [255, 455, 'brass'], [360, 350, 'glass'],
    [905, 360, 'star'], [1085, 470, 'copper'], [1180, 330, 'brass'],
    [820, 520, 'glass'], [180, 545, 'star'], [700, 548, 'brass'],
    [985, 548, 'sun'], [330, 562, 'copper'], [1120, 578, 'glass'],
  ];
  for (const [ex, ey, kind] of placed) {
    const e = makeEmber(rng, 10, game.realm, { kind, x: ex, y: ey, z: 1 });
    game.embers.push(e);
  }
  // One CORE ember, falling straight toward the crucible: the
  // boss-fight verb in a single glance.
  const core = makeCoreEmber(rng, 520, 508);
  game.embers.push(core);
  // The crucible, staged 1.5x wide (the Wide Magnet it carries made
  // real), parked under the falling core so the catch reads.
  game.crucibleW = 225;
  game.crucibleX = 520;
  for (let i = 0; i < 10; i++) {
    game.sparks.push(...makeSpark(rng, range(rng, 240, 1040), range(rng, 430, 610), '#ff7a1a', 1));
  }
  // Staged sparks must still be alive when the shutter falls (~1.1 s in).
  for (const p of game.sparks) { p.life = 99; p.maxLife = 99; }
  // Two floaters only, both in open field with dark outlines —
  // the old PERFECT VENT floater collided with the crucible label.
  game.popups.push(
    { x: 330, y: 415, text: '+1,250  x7', color: '#ffd23f', life: 99, maxLife: 99 },
    { x: 985, y: 445, text: 'ALLOY!', color: '#b78cff', life: 99, maxLife: 99 },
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
