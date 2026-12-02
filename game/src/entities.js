// Entities for Emberfall Foundry: falling embers, the Slag Golem
// boss, sparks and floating score popups. Factories build plain
// objects; update functions move them; nothing here draws.

import { range, pick, intRange } from './rng.js';
import { emberKindById } from './data.js';

export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const FLOOR_Y = 648;
export const CRUCIBLE_Y = 612;

// A falling ember. kind is an EMBER_KINDS id; z is its depth
// (0.55 far .. 1.0 near) — the presentation layer turns z into
// size and perspective, the logic treats every ember the same.
export function makeEmber(rng, wave, realm, opts = {}) {
  const kindId = opts.kind || pick(rng, realm.kinds);
  const kind = emberKindById(kindId);
  const z = opts.z !== undefined ? opts.z : range(rng, 0.6, 1.0);
  const speed = (95 + wave * 9 + range(rng, 0, 45)) * (0.65 + z * 0.5);
  return {
    type: 'ember',
    kind: kindId,
    x: opts.x !== undefined ? opts.x : range(rng, 40, CANVAS_W - 40),
    y: opts.y !== undefined ? opts.y : range(rng, -140, -20),
    z,
    vy: speed,
    vx: range(rng, -14, 14),
    radius: (kindId === 'sun' ? 21 : 17) * z + 6,
    spin: range(rng, -1.6, 1.6),
    angle: range(rng, 0, Math.PI * 2),
    core: !!opts.core,
    bossMade: !!opts.bossMade,
    wobble: range(rng, 0, Math.PI * 2),
    points: kind.points,
    dead: false,
  };
}

// The golem's core ember: bright, slow, worth boss damage on catch.
export function makeCoreEmber(rng, x, y) {
  const e = makeEmber(rng, 1, { kinds: ['sun'] }, { kind: 'sun', x, y, z: 1 });
  e.type = 'core';
  e.core = true;
  e.vy = 70;
  e.radius = 28;
  return e;
}

export function updateEmber(e, dt, slowFactor) {
  e.y += e.vy * slowFactor * dt;
  e.x += e.vx * dt + Math.sin(e.wobble + e.y * 0.01) * 12 * dt;
  e.angle += e.spin * dt;
  if (e.x < 16) { e.x = 16; e.vx = Math.abs(e.vx); }
  if (e.x > CANVAS_W - 16) { e.x = CANVAS_W - 16; e.vx = -Math.abs(e.vx); }
}

// A spark particle: short-lived, purely visual.
export function makeSpark(rng, x, y, color, count = 1) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = range(rng, 0, Math.PI * 2);
    const sp = range(rng, 60, 320);
    out.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 60,
      life: range(rng, 0.3, 0.8),
      maxLife: 0.8,
      size: range(rng, 2, 5),
      color,
    });
  }
  return out;
}

export function updateSpark(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.vy += 420 * dt;
  p.life -= dt;
}

// A floating "+250" popup that rises and fades.
export function makePopup(x, y, text, color) {
  return { x, y, text, color, life: 1.1, maxLife: 1.1 };
}

export function updatePopup(p, dt) {
  p.y -= 42 * dt;
  p.life -= dt;
}

// The Slag Golem boss. It hovers above the furnace, throws patterned
// embers, and exposes a glowing weak core. Three phases; each phase
// ends when its core embers are caught.
export function makeBoss(rng, wave) {
  const phase = Math.min(3, Math.floor((wave - 1) / 3) + 1);
  return {
    type: 'boss',
    name: 'SLAG GOLEM',
    x: CANVAS_W / 2,
    y: 150,
    baseY: 150,
    phase,
    maxPhase: 3,
    hp: 3,
    maxHp: 3,
    throwTimer: 1.2,
    drift: 0,
    driftDir: 1,
    coreGlow: 0,
    weakX: CANVAS_W / 2,
    weakY: 150,
    enraged: false,
    dead: false,
  };
}

export function updateBoss(boss, dt, rng) {
  boss.drift += boss.driftDir * dt * (30 + boss.phase * 12);
  if (boss.drift > 260) boss.driftDir = -1;
  if (boss.drift < -260) boss.driftDir = 1;
  boss.x = CANVAS_W / 2 + boss.drift;
  boss.y = boss.baseY + Math.sin(boss.drift * 0.02) * 14;
  boss.weakX = boss.x + Math.sin(boss.drift * 0.05) * 60;
  boss.weakY = boss.y + 30;
  boss.coreGlow += dt;
  boss.throwTimer -= dt;
}

// Where the golem's next throw lands: a fan, a spiral or a rain,
// by phase. Returns an array of spawn points.
export function bossThrowPattern(boss, rng) {
  const phase = boss.phase;
  const pts = [];
  if (phase === 1) {
    // Fan of five across the crucible's reach; the middle one is a core.
    for (let i = -2; i <= 2; i++) {
      pts.push({ x: boss.x + i * 90, y: boss.y + 40, kind: i === 0 ? 'sun' : 'copper', core: i === 0 });
    }
  } else if (phase === 2) {
    // Spiral: staggered column sweeping sideways, core in the middle.
    for (let i = 0; i < 6; i++) {
      pts.push({ x: boss.x + Math.sin(i * 1.1) * 220, y: boss.y + 40 + i * 26, kind: i === 3 ? 'sun' : (i % 2 ? 'glass' : 'brass'), core: i === 3 });
    }
  } else {
    // Rain: a wide sheet with one core ember hidden in it.
    const coreSlot = intRange(rng, 0, 7);
    for (let i = 0; i < 8; i++) {
      pts.push({ x: 90 + i * 155, y: boss.y + 30, kind: i === coreSlot ? 'sun' : pick(rng, ['copper', 'brass', 'star']), core: i === coreSlot });
    }
  }
  return pts;
}
