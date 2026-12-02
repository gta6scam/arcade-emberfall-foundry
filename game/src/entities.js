// entities.js — EMBERFALL FOUNDRY: the falling things and the crucible.
// One job: build and move embers, slag chunks and floating score texts.
// No scoring, no heat, no waves here — game.js decides what a catch MEANS;
// this file only knows how things fall, drift and land.

import { EMBER_COLORS, SLAG } from './data-realms.js';
import { VIEW_W } from './input.js';

// Spawn one ember at the top. Speed and drift grow with the wave; the colour
// is weighted (star embers are rare and rich). Boss waves throw bigger embers.
export function makeEmber(rng, wave, opts = {}) {
  const roll = rng.next();
  let acc = 0;
  let color = EMBER_COLORS[0];
  for (const c of EMBER_COLORS) {
    acc += c.odds;
    if (roll <= acc) {
      color = c;
      break;
    }
  }
  const big = !!opts.big;
  return {
    kind: 'ember',
    color,
    x: rng.range(70, VIEW_W - 70),
    y: -30,
    r: big ? rng.range(20, 26) : rng.range(11, 16),
    vy: rng.range(150, 210) + wave * 9 + (big ? -30 : 0),
    vx: rng.range(-26, 26),
    spin: rng.range(-2.4, 2.4),
    angle: rng.range(0, Math.PI * 2),
    wobble: rng.range(0, Math.PI * 2),
    wobbleSpeed: rng.range(1.2, 2.6),
    big,
    dead: false,
  };
}

// Slag: the hazard. Grey, jagged, slow — it must be DODGED, never caught.
export function makeSlag(rng, wave) {
  return {
    kind: 'slag',
    color: SLAG,
    x: rng.range(70, VIEW_W - 70),
    y: -30,
    r: rng.range(15, 20),
    vy: rng.range(120, 170) + wave * 6,
    vx: rng.range(-18, 18),
    spin: rng.range(-1.6, 1.6),
    angle: rng.range(0, Math.PI * 2),
    wobble: rng.range(0, Math.PI * 2),
    wobbleSpeed: rng.range(0.8, 1.6),
    big: false,
    dead: false,
  };
}

// One falling thing's motion for a frame. Returns 'floor' when it hits the floor.
export function stepFall(e, dt) {
  e.wobble += e.wobbleSpeed * dt;
  e.angle += e.spin * dt;
  e.x += (e.vx + Math.sin(e.wobble) * 22) * dt;
  e.y += e.vy * dt;
  if (e.x < e.r) e.x = e.r;
  if (e.x > VIEW_W - e.r) e.x = VIEW_W - e.r;
  if (e.y > 668) return 'floor';
  return 'falling';
}

// The crucible: what the player moves. Width grows with relics + workshop;
// speed is tuned so crossing the screen takes about 1.1 seconds.
export function makeCrucible(workshopLevels, ownedRelics) {
  const baseW = 118;
  const magnet = workshopLevels.magnet * 0.12;
  const wide = ownedRelics.includes('wide-magnet') ? 0.46 : 0;
  const heavy = ownedRelics.includes('heavy-crucible') ? 0.12 : 0;
  return {
    x: VIEW_W / 2,
    y: 632,
    w: baseW * (1 + magnet + wide + heavy),
    h: 34,
    speed: ownedRelics.includes('heavy-crucible') ? 520 : 640,
    tilt: 0,
  };
}

// Does this ember land inside the crucible's mouth?
export function caughtBy(e, crucible) {
  return (
    e.y + e.r >= crucible.y - 6 &&
    e.y < crucible.y + crucible.h &&
    Math.abs(e.x - crucible.x) <= crucible.w / 2 + e.r * 0.4
  );
}

// Floating score text: rises, fades, then dies. Pure presentation.
export function makeFloatText(x, y, text, color, big) {
  return { x, y, text, color, big: !!big, age: 0, life: 1.1, dead: false };
}

export function stepFloatText(f, dt) {
  f.age += dt;
  f.y -= 42 * dt;
  if (f.age >= f.life) f.dead = true;
}
