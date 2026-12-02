// boss.js — EMBERFALL FOUNDRY: the boss fight (SLAG GOLEM / CINDER WARDEN / SUNFORGE TITAN).
// One job: run one boss encounter — phases, weak point, throw patterns — and draw it.
// The boss hangs at the top centre, huge and faced, throwing patterned embers.
// Its weak point is a glowing core that drifts around its body and shows one
// ember colour: catch THAT colour while the core is open and the boss takes a hit.
// Catching any other colour still scores, but never hurts the boss.

import { EMBER_COLORS } from './data-realms.js';
import { phaseFor, throwInterval } from './data-bosses.js';
import { VIEW_W } from './input.js';

export class Boss {
  constructor(def, rng) {
    this.def = def;
    this.rng = rng;
    this.maxHp = def.hp;
    this.hp = def.hp;
    this.phase = 1;
    this.x = VIEW_W / 2;
    this.y = 212;
    this.w = 620;
    this.h = 250;
    this.t = 0;
    this.throwTimer = 1.1;
    this.weak = { angle: 0.5, radiusX: 196, radiusY: 56, color: EMBER_COLORS[0], open: 1 };
    this.weakTimer = 0;
    this.flash = 0;
    this.slam = 0;
    this.dead = false;
    this.pickWeakColor();
  }

  pickWeakColor() {
    const id = this.rng.pick(this.def.weakColors);
    this.weak.color = EMBER_COLORS.find((c) => c.id === id) || EMBER_COLORS[0];
    // Phase 3 keeps the point open longer — the last phase is a race, not a hunt.
    this.weak.open = this.phase === 3 ? 4.2 : this.phase === 2 ? 3.2 : 2.6;
    this.weakTimer = this.weak.open;
  }

  // Where the weak-point core sits right now. It orbits a WIDE flat ellipse
  // around the body so it never covers the face — the face stays readable
  // while the core stays visible at the body's edge.
  weakPos() {
    return {
      x: this.x + Math.cos(this.weak.angle) * this.weak.radiusX,
      y: this.y + 8 + Math.sin(this.weak.angle) * this.weak.radiusY,
    };
  }

  // Called when the player catches an ember during a boss wave.
  // Returns true when the catch was a weak-point hit.
  tryHit(colorId) {
    if (this.dead || this.weakTimer <= 0) return false;
    if (colorId !== this.weak.color.id) return false;
    this.hp -= 1;
    this.flash = 0.35;
    this.slam = 0.3;
    const nextPhase = phaseFor(this.def, this.hp);
    if (nextPhase !== this.phase) {
      this.phase = nextPhase;
      this.throwTimer = Math.min(this.throwTimer, 0.4);
    }
    if (this.hp <= 0) this.dead = true;
    return true;
  }

  // Per-frame: drift, orbit the weak point, throw patterned embers.
  // spawn(ember) is the game's callback that drops an ember into the world.
  update(dt, spawn) {
    this.t += dt;
    this.flash = Math.max(0, this.flash - dt);
    this.slam = Math.max(0, this.slam - dt);
    // Slow hover-bob so the boss feels alive, not pasted on.
    this.y = 212 + Math.sin(this.t * 0.9) * 7;
    // The weak point orbits faster in later phases.
    const orbitSpeed = [0.55, 0.85, 1.25][this.phase - 1];
    this.weak.angle += orbitSpeed * dt;
    this.weakTimer -= dt;
    if (this.weakTimer <= 0) this.pickWeakColor();
    // Throwing.
    this.throwTimer -= dt;
    if (this.throwTimer <= 0 && !this.dead) {
      this.throwTimer = throwInterval(this.phase);
      this.throwPattern(spawn);
    }
  }

  // One throw, by pattern. Fan = a spread of three; spiral = a rotating stream
  // with a slag chunk hidden in it; rain = a wide shower of big embers.
  throwPattern(spawn) {
    const r = this.rng;
    const px = this.x;
    const py = this.y + 84;
    if (this.def.pattern === 'fan') {
      for (const dx of [-150, 0, 150]) {
        spawn({ x: px + dx + r.range(-20, 20), y: py, big: this.phase === 3, vx: dx * 0.5 });
      }
    } else if (this.def.pattern === 'spiral') {
      const n = this.phase === 1 ? 2 : 3;
      for (let i = 0; i < n; i++) {
        spawn({ x: px + Math.sin(this.t * 2 + i * 2.1) * 190, y: py, big: false, vx: 0 });
      }
      if (this.phase >= 2) spawn({ x: px + r.range(-220, 220), y: py, slag: true });
    } else {
      // rain
      const n = this.phase === 1 ? 4 : this.phase === 2 ? 5 : 7;
      for (let i = 0; i < n; i++) {
        spawn({ x: px + r.range(-260, 260), y: py + r.range(-10, 30), big: r.chance(0.3), vx: r.range(-30, 30) });
      }
    }
  }
}

// --- drawing ----------------------------------------------------------------
// A big faced boss: layered rock slabs for a body, a glowing face (brow, eyes,
// furnace mouth), cracks that light up with the phase, and the weak-point core
// orbiting visibly. At ~500px wide it owns the centre of the frame.
export function drawBoss(ctx, boss) {
  const { x, y, w, h } = boss;
  const slamY = boss.slam > 0 ? Math.sin((boss.slam / 0.3) * Math.PI) * -10 : 0;
  ctx.save();
  ctx.translate(x, y + slamY);

  // Shadow under the boss.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, h / 2 + 26, w * 0.42, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body: a dark backing slab, then stacked plates with visible seams —
  // bright, layered, unmistakably a golem, not flat rectangles.
  ctx.fillStyle = '#160c05';
  ctx.beginPath();
  ctx.roundRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12, 22);
  ctx.fill();
  const slab = (sy, sw, sh, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-sw / 2, sy, sw, sh, 18);
    ctx.fill();
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.stroke();
  };
  slab(-h / 2, w, h * 0.40, shade(boss.def.color, 1.25));
  slab(-h / 2 + h * 0.38, w * 0.86, h * 0.32, shade(boss.def.color, 1.5));
  slab(-h / 2 + h * 0.64, w * 0.66, h * 0.28, shade(boss.def.color, 1.75));

  // Shoulder horns / slag spikes — bright-tipped.
  ctx.fillStyle = shade(boss.def.color, 1.1);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * w * 0.42, -h * 0.32);
    ctx.lineTo(s * w * 0.58, -h * 0.56);
    ctx.lineTo(s * w * 0.3, -h * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(s * w * 0.55, -h * 0.52, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(boss.def.color, 1.1);
  }

  // Face: heavy brow, two big burning eyes, a furnace-grate mouth.
  const faceY = -h * 0.16;
  ctx.fillStyle = '#1a0f06';
  ctx.beginPath();
  ctx.roundRect(-w * 0.26, faceY - 30, w * 0.52, 92, 16);
  ctx.fill();
  // Eyes — wide and angry, brighter in later phases.
  const eyeGlow = boss.phase === 3 ? '#fff3c4' : boss.def.face;
  ctx.shadowColor = eyeGlow;
  ctx.shadowBlur = 26;
  ctx.fillStyle = eyeGlow;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * w * 0.2 - 44, faceY - 12);
    ctx.lineTo(s * w * 0.2 + 44, faceY - 18);
    ctx.lineTo(s * w * 0.2 + 34, faceY + 10);
    ctx.lineTo(s * w * 0.2 - 34, faceY + 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  // Mouth: glowing grate bars.
  ctx.fillStyle = boss.def.face;
  for (let i = 0; i < 5; i++) {
    const mx = -w * 0.14 + i * (w * 0.07);
    ctx.fillRect(mx, faceY + 36, w * 0.035, 20);
  }

  // Phase cracks: glowing fissures that multiply as the boss weakens.
  ctx.strokeStyle = boss.def.face;
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = 0.35 + boss.phase * 0.2;
  const cracks = boss.phase === 1 ? 1 : boss.phase === 2 ? 2 : 3;
  for (let i = 0; i < cracks; i++) {
    const cx = -w * 0.3 + i * w * 0.3;
    ctx.beginPath();
    ctx.moveTo(cx, -h * 0.42);
    ctx.lineTo(cx + 14, -h * 0.2);
    ctx.lineTo(cx - 8, h * 0.02);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Weak point: a glowing core orbiting the body, ringed, labelled by colour.
  const wp = boss.weakPos();
  const lx = wp.x - x;
  const ly = wp.y - (y + slamY);
  const pulse = 1 + Math.sin(boss.t * 6) * 0.12;
  const wr = 26 * pulse;
  ctx.shadowColor = boss.weak.color.color;
  ctx.shadowBlur = 30;
  ctx.fillStyle = boss.weak.color.core;
  ctx.beginPath();
  ctx.arc(lx, ly, wr, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(lx, ly, wr + 7, 0, Math.PI * 2);
  ctx.stroke();
  // Countdown ring: how long the point stays open.
  ctx.strokeStyle = boss.weak.color.color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(lx, ly, wr + 13, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * boss.weakTimer) / boss.weak.open);
  ctx.stroke();
  // Colour label so the rule is readable at a glance.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(boss.weak.color.name, lx, ly + wr + 30);

  // Boss name + phase bar, drawn under the body.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(-w * 0.3, h / 2 + 2, w * 0.6, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${boss.def.name}  ·  PHASE ${boss.phase}/3`, 0, h / 2 + 22);

  // HP bar.
  const barW = w * 0.56;
  ctx.fillStyle = '#2a1408';
  ctx.fillRect(-barW / 2, h / 2 + 36, barW, 9);
  ctx.fillStyle = boss.hp / boss.maxHp > 0.5 ? '#ff8c1a' : '#ff4d00';
  ctx.fillRect(-barW / 2, h / 2 + 36, barW * (boss.hp / boss.maxHp), 9);
  ctx.strokeStyle = 'rgba(255,210,62,0.7)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-barW / 2, h / 2 + 36, barW, 9);

  // Hit flash.
  if (boss.flash > 0) {
    ctx.globalAlpha = boss.flash * 1.6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 18);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// Darken/lighten a hex colour by a factor (0.5 = half bright, 1.2 = brighter).
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}
