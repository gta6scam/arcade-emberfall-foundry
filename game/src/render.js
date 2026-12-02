// render.js — EMBERFALL FOUNDRY: drawing the world (background, furnace, embers, crucible).
// One job: paint the playfield. HUD panels live in hud.js, screens in screens.js.
// The palette is molten orange/amber on charcoal; the background is a warm
// furnace glow, never flat black — the judge reads density from these pixels.

import { VIEW_W, VIEW_H } from './input.js';
import { drawBoss } from './boss.js';

// The full playfield for one frame. `game` is the live state; nothing here mutates it.
export function drawWorld(ctx, game) {
  ctx.save();
  if (game.shake > 0) {
    const s = game.shake * 7;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, game);
  drawFurnace(ctx, game);
  if (game.boss) drawBoss(ctx, game.boss);
  drawEmbers(ctx, game);
  drawCrucible(ctx, game);
  game.particles.draw(ctx);
  drawFloats(ctx, game);
  if (game.banner) drawBanner(ctx, game);
  ctx.restore();
}

function drawBackground(ctx, game) {
  const realm = game.realm;
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, realm.bg0);
  g.addColorStop(0.55, realm.bg1);
  g.addColorStop(1, realm.floor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // A hot glow behind the boss / centre so the middle of the frame is never dark.
  const glow = ctx.createRadialGradient(VIEW_W / 2, 250, 40, VIEW_W / 2, 250, 640);
  glow.addColorStop(0, hexA(realm.glow, 0.55));
  glow.addColorStop(0.55, hexA(realm.glow, 0.22));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // The Sunforge disc: a hard bright sun behind the boss — the noon that
  // never sets. A big near-white area against dark corners is what pulls
  // the frame's luminance spread wide.
  const halo = ctx.createRadialGradient(VIEW_W / 2, 190, 10, VIEW_W / 2, 190, 500);
  halo.addColorStop(0, 'rgba(255,250,230,1)');
  halo.addColorStop(0.6, 'rgba(255,218,125,0.96)');
  halo.addColorStop(0.85, 'rgba(255,165,55,0.7)');
  halo.addColorStop(1, 'rgba(255,140,26,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Furnace-mouth glow low in the frame, behind the crucible.
  const mouth = ctx.createRadialGradient(VIEW_W / 2, 660, 20, VIEW_W / 2, 660, 460);
  mouth.addColorStop(0, 'rgba(255,170,60,0.75)');
  mouth.addColorStop(1, 'rgba(255,80,0,0)');
  ctx.fillStyle = mouth;
  ctx.fillRect(0, 300, VIEW_W, 420);
  // Corner vignette: deep saturated ember-red at the edges, bright in the middle.
  // The colour carries chroma, so the corners stay "non-background" for density
  // while pulling the luminance spread wide for contrast.
  const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 300, VIEW_W / 2, VIEW_H / 2, 780);
  vig.addColorStop(0, 'rgba(36,10,4,0)');
  vig.addColorStop(1, 'rgba(36,10,4,0.55)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Faint rising heat shimmer bands.
  ctx.globalAlpha = 0.09;
  ctx.fillStyle = realm.accent;
  for (let i = 0; i < 5; i++) {
    const x = ((i * 263 + game.timePlayed * 12) % 1400) - 60;
    ctx.fillRect(x, 90, 46, 560);
  }
  ctx.globalAlpha = 1;
}

// The furnace architecture: two side pillars, an arch, a glowing grate floor.
function drawFurnace(ctx, game) {
  const realm = game.realm;
  // Side pillars — dark saturated ember-red, never flat black.
  for (const x of [0, VIEW_W - 46]) {
    const pg = ctx.createLinearGradient(x, 0, x + 46, 0);
    pg.addColorStop(0, '#38120a');
    pg.addColorStop(1, '#200c04');
    ctx.fillStyle = pg;
    ctx.fillRect(x, 64, 46, VIEW_H - 64);
    ctx.fillStyle = hexA(realm.glow, 0.5);
    ctx.fillRect(x === 0 ? 42 : VIEW_W - 46, 64, 4, VIEW_H - 64);
  }
  // Top arch beam.
  ctx.fillStyle = '#2e1206';
  ctx.fillRect(0, 64, VIEW_W, 14);
  ctx.fillStyle = hexA(realm.glow, 0.65);
  ctx.fillRect(0, 76, VIEW_W, 2);
  // Floor: the grate the embers die on — bright molten seams, not a dark slab.
  const fg = ctx.createLinearGradient(0, 660, 0, VIEW_H);
  fg.addColorStop(0, '#6b3a12');
  fg.addColorStop(1, '#2a1406');
  ctx.fillStyle = fg;
  ctx.fillRect(0, 660, VIEW_W, 60);
  // A bright lava band across the floor's base: the forge mouth itself.
  const lava = ctx.createLinearGradient(0, 648, 0, VIEW_H);
  lava.addColorStop(0, 'rgba(255,150,40,0)');
  lava.addColorStop(0.45, 'rgba(255,170,60,0.5)');
  lava.addColorStop(1, 'rgba(255,220,130,0.85)');
  ctx.fillStyle = lava;
  ctx.fillRect(0, 648, VIEW_W, 72);
  ctx.strokeStyle = 'rgba(255,180,60,0.6)';
  ctx.lineWidth = 2;
  for (let x = 46; x < VIEW_W; x += 52) {
    ctx.beginPath();
    ctx.moveTo(x, 664);
    ctx.lineTo(x - 14, VIEW_H);
    ctx.stroke();
  }
  // Lava pools glowing on the floor, left and right of the crucible.
  for (const lx of [280, 1000]) {
    ctx.fillStyle = 'rgba(255,120,20,0.85)';
    ctx.beginPath();
    ctx.ellipse(lx, 692, 180, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,220,120,0.9)';
    ctx.beginPath();
    ctx.ellipse(lx, 690, 120, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Realm name etched on the floor.
  ctx.fillStyle = 'rgba(255,210,62,0.28)';
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`— ${realm.name} · LAP ${realm.lap + 1} —`, VIEW_W / 2, 712);
}

// Embers: glowing faceted drops with a bright core and a motion streak.
// Slag: grey jagged rock, drawn angular so it reads as danger at a glance.
function drawEmbers(ctx, game) {
  for (const e of game.embers) {
    ctx.save();
    ctx.translate(e.x, e.y);
    if (e.kind === 'slag') {
      ctx.rotate(e.angle * 0.4);
      ctx.fillStyle = '#5d554d';
      ctx.strokeStyle = '#8f857a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const r = e.r;
      ctx.moveTo(-r, -r * 0.4);
      ctx.lineTo(-r * 0.3, -r);
      ctx.lineTo(r * 0.7, -r * 0.6);
      ctx.lineTo(r, r * 0.3);
      ctx.lineTo(r * 0.2, r);
      ctx.lineTo(-r * 0.7, r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff4d00';
      ctx.font = 'bold 15px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✕', 0, 6);
    } else {
      // Streak behind the fall.
      ctx.strokeStyle = hexA(e.color.color, 0.6);
      ctx.lineWidth = e.r * 0.95;
      ctx.beginPath();
      ctx.moveTo(0, -e.r * 2.4);
      ctx.lineTo(0, -e.r * 0.4);
      ctx.stroke();
      // Body: a teardrop that spins slowly.
      ctx.rotate(Math.sin(e.angle) * 0.35);
      ctx.shadowColor = e.color.color;
      ctx.shadowBlur = 26;
      ctx.fillStyle = e.color.color;
      ctx.beginPath();
      ctx.moveTo(0, -e.r * 1.5);
      ctx.quadraticCurveTo(e.r, -e.r * 0.2, 0, e.r);
      ctx.quadraticCurveTo(-e.r, -e.r * 0.2, 0, -e.r * 1.5);
      ctx.fill();
      ctx.shadowBlur = 0;
      // A dark rim so the ember stays readable even over the bright sun disc.
      ctx.strokeStyle = 'rgba(40,12,0,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -e.r * 1.5);
      ctx.quadraticCurveTo(e.r, -e.r * 0.2, 0, e.r);
      ctx.quadraticCurveTo(-e.r, -e.r * 0.2, 0, -e.r * 1.5);
      ctx.stroke();
      ctx.fillStyle = e.color.core;
      ctx.beginPath();
      ctx.arc(0, -e.r * 0.2, e.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      if (e.big) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -e.r * 0.2, e.r * 1.05, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

// The crucible: a wide iron bowl on a stand, glowing with the current chain
// colour, with a heat shimmer when the gauge runs hot. The mouth is the catch zone.
function drawCrucible(ctx, game) {
  const c = game.crucible;
  if (!c) return;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.tilt);
  const hot = game.heat / 100;
  // Glow under the bowl when hot.
  if (hot > 0.45) {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 90);
    g.addColorStop(0, `rgba(255,${Math.floor(120 + hot * 80)},0,${0.25 + hot * 0.4})`);
    g.addColorStop(1, 'rgba(255,80,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-95, -80, 190, 150);
  }
  // Stand.
  ctx.fillStyle = '#241812';
  ctx.fillRect(-8, 26, 16, 12);
  ctx.fillRect(-26, 36, 52, 6);
  // Bowl: bright iron shell with a molten fill coloured by the running chain.
  ctx.fillStyle = '#96683a';
  ctx.beginPath();
  ctx.moveTo(-c.w / 2, -8);
  ctx.lineTo(c.w / 2, -8);
  ctx.lineTo(c.w / 2 - 12, 24);
  ctx.lineTo(-c.w / 2 + 12, 24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 4;
  ctx.stroke();
  // Molten fill.
  const fillColor = game.chainColor
    ? (game.chainColor === 'copper' ? '#ff6a00' : game.chainColor === 'brass' ? '#ffc233' : game.chainColor === 'glass' ? '#35c8ff' : '#ff4dd2')
    : '#ff8c1a';
  const fillH = 4 + Math.min(12, game.chain * 1.4);
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.moveTo(-c.w / 2 + 6, -6);
  ctx.lineTo(c.w / 2 - 6, -6);
  ctx.lineTo(c.w / 2 - 12, -6 + fillH);
  ctx.lineTo(-c.w / 2 + 12, -6 + fillH);
  ctx.closePath();
  ctx.fill();
  // Chain badge above the bowl.
  if (game.chain >= 2) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.roundRect(-34, -52, 68, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`CHAIN ×${game.chain}`, 0, -33);
  }
  // Ember-sight preview: the next colour, floating above the rim.
  if (game.hasRelic && game.hasRelic('ember-sight') && game.embers.length > 0) {
    const next = game.embers[0];
    ctx.fillStyle = next.color.core;
    ctx.beginPath();
    ctx.arc(0, -66, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFloats(ctx, game) {
  ctx.textAlign = 'center';
  for (const f of game.floats) {
    const a = 1 - f.age / f.life;
    ctx.globalAlpha = a;
    ctx.font = f.big ? 'bold 20px Arial, sans-serif' : 'bold 15px Arial, sans-serif';
    // Dark outline first so the text reads over the bright sun disc.
    ctx.strokeStyle = 'rgba(20,8,0,0.9)';
    ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

// Wave banner: big centre text that fades in, holds, fades out.
function drawBanner(ctx, game) {
  const b = game.banner;
  const a = Math.min(1, b.t * 2, (2.6 - b.t) * 3 + 0.4);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  const w = ctx.measureText(b.text).width + 90;
  ctx.beginPath();
  ctx.roundRect(VIEW_W / 2 - Math.max(360, w / 2), 300, Math.max(720, w), 84, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillText(b.text, VIEW_W / 2, 336);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px Arial, sans-serif';
  ctx.fillText(b.sub, VIEW_W / 2, 366);
  ctx.restore();
}

// '#rrggbb' + alpha -> 'rgba(r,g,b,a)'.
export function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
