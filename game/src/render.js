// Canvas rendering for Emberfall Foundry: furnace background,
// embers, crucible, boss, sparks and popups. All drawing lives
// here; game state lives in game.js.

import { emberKindById } from './data.js';
import { projectEmber, floorShadow } from './present.js';
import { CANVAS_W, CANVAS_H, FLOOR_Y } from './entities.js';

export function drawBackground(ctx, realm, present, time, heat) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, realm.bgTop);
  g.addColorStop(0.55, realm.bgMid);
  g.addColorStop(1, realm.bgBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Furnace glow: a breathing radial bloom behind the playfield.
  // Kept tight to the grate so the upper frame stays dark: a wide
  // mid-tone wash would flatten the whole picture's contrast.
  const pulse = 0.5 + 0.5 * Math.sin(time * 1.4);
  const glowR = 380 + pulse * 50 + heat * 0.8;
  const rg = ctx.createRadialGradient(640, 690, 40, 640, 690, glowR);
  rg.addColorStop(0, `rgba(255,130,30,${0.66 + heat * 0.002})`);
  rg.addColorStop(0.5, 'rgba(255,90,15,0.30)');
  rg.addColorStop(1, 'rgba(255,80,10,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Molten veins running down the walls: bright, readable texture
  // that keeps the upper half of the frame from going empty.
  ctx.strokeStyle = 'rgba(255,150,50,0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 13; i++) {
    const vx = 60 + i * 100 + Math.sin(i * 7.3) * 30;
    ctx.beginPath();
    ctx.moveTo(vx, 60);
    ctx.lineTo(vx + Math.sin(i * 3.1) * 26, 300);
    ctx.stroke();
  }

  // Distant ember rain: small bright streaks drifting down behind
  // the playfield, so the sky never reads as flat black.
  for (let i = 0; i < 90; i++) {
    const sx = (i * 97 + 53) % CANVAS_W;
    const sy = ((i * 61 + time * 55) % 560) + 60;
    const bright = 0.35 + 0.45 * ((i * 37) % 10) / 10;
    ctx.fillStyle = `rgba(255,${140 + ((i * 53) % 60)},40,${bright})`;
    ctx.fillRect(sx, sy, 3, 16);
    ctx.fillStyle = `rgba(255,220,120,${bright * 0.9})`;
    ctx.fillRect(sx, sy - 3, 3, 4);
  }

  // Brick courses on the upper walls.
  ctx.strokeStyle = 'rgba(255,140,50,0.22)';
  ctx.lineWidth = 2;
  for (let y = 96; y < 300; y += 34) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_W, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,140,50,0.14)';
  for (let x = 0; x < CANVAS_W; x += 86) {
    ctx.beginPath();
    ctx.moveTo(x, 90);
    ctx.lineTo(x, 300);
    ctx.stroke();
  }

  // Floor: a molten river under a dark grate — a wide bright band
  // at the bottom of the frame that lifts the whole picture's
  // contrast while the grate bars keep it readable.
  const floorGrad = ctx.createLinearGradient(0, FLOOR_Y, 0, CANVAS_H);
  floorGrad.addColorStop(0, '#ff9a2a');
  floorGrad.addColorStop(0.5, '#e85d04');
  floorGrad.addColorStop(1, '#7a2d05');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, FLOOR_Y, CANVAS_W, CANVAS_H - FLOOR_Y);
  // A bright molten strip along the grate lip.
  const strip = ctx.createLinearGradient(0, FLOOR_Y, 0, FLOOR_Y + 14);
  strip.addColorStop(0, 'rgba(255,190,80,0.85)');
  strip.addColorStop(1, 'rgba(255,110,20,0.15)');
  ctx.fillStyle = strip;
  ctx.fillRect(0, FLOOR_Y, CANVAS_W, 14);
  ctx.fillStyle = 'rgba(255,120,30,0.25)';
  ctx.fillRect(0, FLOOR_Y, CANVAS_W, 4);
  if (present.floorGrid) {
    ctx.strokeStyle = 'rgba(255,150,60,0.20)';
    ctx.lineWidth = 1.5;
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(640 + i * 46, FLOOR_Y);
      ctx.lineTo(640 + i * 150, CANVAS_H);
      ctx.stroke();
    }
    for (let y = FLOOR_Y + 12; y < CANVAS_H; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_W, y);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (let x = 20; x < CANVAS_W; x += 64) {
      ctx.fillRect(x, FLOOR_Y + 16, 34, 8);
    }
  }

  // Side pillars: near-black furnace columns framing the playfield,
  // each with a hot rim — dark mass plus bright edge lifts contrast.
  ctx.fillStyle = '#0a0503';
  ctx.fillRect(0, 0, 26, CANVAS_H);
  ctx.fillRect(CANVAS_W - 26, 0, 26, CANVAS_H);
  ctx.fillStyle = 'rgba(255,170,80,0.75)';
  ctx.fillRect(26, 0, 3, CANVAS_H);
  ctx.fillRect(CANVAS_W - 29, 0, 3, CANVAS_H);

  // Rising heat shimmer dots above the grate.
  ctx.fillStyle = 'rgba(255,170,80,0.35)';
  for (let i = 0; i < 14; i++) {
    const sx = ((i * 173 + time * 30) % CANVAS_W);
    const sy = FLOOR_Y - ((time * 24 + i * 47) % 90);
    ctx.beginPath();
    ctx.arc(sx, sy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawEmber(ctx, e, present) {
  const kind = emberKindById(e.kind);
  const p = projectEmber(present, e.x, e.y, e.z);
  const r = e.radius * p.scale;
  const shadow = floorShadow(present, e.x, e.y);
  if (shadow) {
    ctx.fillStyle = `rgba(0,0,0,${shadow.alpha})`;
    ctx.beginPath();
    ctx.ellipse(shadow.x, shadow.y, shadow.rx, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (present.glow > 0.1) {
    const gg = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, r * 3.4);
    gg.addColorStop(0, kind.glow);
    gg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.7 * present.glow;
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Molten droplet: teardrop body with a hot core.
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(e.angle * 0.4);
  ctx.fillStyle = kind.color;
  if (present.outline > 0) {
    ctx.strokeStyle = '#fff6e0';
    ctx.lineWidth = present.outline;
  }
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.35);
  ctx.quadraticCurveTo(r * 1.05, -r * 0.2, r * 0.8, r * 0.55);
  ctx.quadraticCurveTo(0, r * 1.15, -r * 0.8, r * 0.55);
  ctx.quadraticCurveTo(-r * 1.05, -r * 0.2, 0, -r * 1.35);
  ctx.fill();
  if (present.outline > 0) ctx.stroke();
  ctx.fillStyle = kind.glow;
  ctx.beginPath();
  ctx.arc(0, r * 0.15, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (e.core) {
    // Core ember: pulsing white ring marks the boss weak point.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 8 + Math.sin(e.wobble * 3) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('CORE', p.x, p.y - r - 14);
  }
}

export function drawCrucible(ctx, x, y, width, heat, present, time) {
  const w = width;
  const h = 44;
  const hot = heat / 100;

  // Glow under the crucible grows with heat.
  const gg = ctx.createRadialGradient(x, y + 10, 4, x, y + 10, w);
  gg.addColorStop(0, `rgba(255,${Math.floor(120 + hot * 100)},30,${0.35 + hot * 0.4})`);
  gg.addColorStop(1, 'rgba(255,90,10,0)');
  ctx.fillStyle = gg;
  ctx.beginPath();
  ctx.arc(x, y + 10, w, 0, Math.PI * 2);
  ctx.fill();

  // Crucible body: dark steel bowl with a molten fill line.
  ctx.fillStyle = '#2c2f36';
  ctx.strokeStyle = hot > 0.8 ? '#ff5a1a' : '#8a8f9c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - h / 2);
  ctx.lineTo(x + w / 2, y - h / 2);
  ctx.lineTo(x + w / 2 - 12, y + h / 2);
  ctx.quadraticCurveTo(x, y + h / 2 + 12, x - w / 2 + 12, y + h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Molten fill: height follows the chain, colour follows heat.
  const fillH = 10 + Math.min(1, hot) * 12;
  ctx.fillStyle = hot > 0.85 ? '#fff1c9' : '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 6, y - h / 2 + 4);
  ctx.lineTo(x + w / 2 - 6, y - h / 2 + 4);
  ctx.lineTo(x + w / 2 - 12, y - h / 2 + 4 + fillH);
  ctx.lineTo(x - w / 2 + 12, y - h / 2 + 4 + fillH);
  ctx.closePath();
  ctx.fill();

  // Rim handles.
  ctx.fillStyle = '#565b66';
  ctx.fillRect(x - w / 2 - 10, y - h / 2 - 2, 12, 8);
  ctx.fillRect(x + w / 2 - 2, y - h / 2 - 2, 12, 8);

  if (hot > 0.8) {
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.strokeText('VENT!  [SPACE]', x, y - h / 2 - 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('VENT!  [SPACE]', x, y - h / 2 - 12);
  }
}

export function drawBoss(ctx, boss, present, time) {
  const bob = Math.sin(time * 2) * 6;
  const x = boss.x;
  const y = boss.y + bob;
  const scale = 1 + (boss.phase - 1) * 0.18;

  // Depth haze in 3D-B.
  if (present.haze > 0) {
    ctx.fillStyle = `rgba(20,8,4,${present.haze * 0.4})`;
    ctx.beginPath();
    ctx.ellipse(x, y + 150, 150, 30, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (present.tilt) ctx.rotate(present.tilt * Math.sin(time * 0.7));

  // Body: stacked slag plates, lit hot at the edges.
  ctx.fillStyle = '#54402c';
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-95, 60);
  ctx.lineTo(-80, -70);
  ctx.lineTo(-40, -105);
  ctx.lineTo(40, -105);
  ctx.lineTo(80, -70);
  ctx.lineTo(95, 60);
  ctx.quadraticCurveTo(0, 95, -95, 60);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Molten cracks across the plates — wide and bright.
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-60, -60);
  ctx.lineTo(-20, -10);
  ctx.lineTo(-45, 40);
  ctx.moveTo(55, -65);
  ctx.lineTo(15, -5);
  ctx.lineTo(50, 45);
  ctx.moveTo(-75, 10);
  ctx.lineTo(-30, 55);
  ctx.moveTo(75, 5);
  ctx.lineTo(30, 60);
  ctx.stroke();

  // Eyes: two burning slits.
  ctx.fillStyle = '#ff2a00';
  ctx.fillRect(-42, -78, 26, 10);
  ctx.fillRect(16, -78, 26, 10);

  // Weak core: the glowing circle the player must hit.
  const pulse = 0.6 + 0.4 * Math.sin(boss.coreGlow * 5);
  const cg = ctx.createRadialGradient(0, 10, 2, 0, 10, 34);
  cg.addColorStop(0, `rgba(255,255,255,${pulse})`);
  cg.addColorStop(0.5, 'rgba(255,200,60,0.9)');
  cg.addColorStop(1, 'rgba(255,90,10,0)');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(0, 10, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff1c9';
  ctx.beginPath();
  ctx.arc(0, 10, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Boss nameplate + phase pips BELOW the body, on a dark pill so
  // they stay readable over the ember rain (above is hidden by the
  // top bar when the golem looms large).
  const plateY = y + 128 * scale;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 195, plateY - 24, 390, 30);
  ctx.fillStyle = '#fff1c9';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${boss.name}  —  PHASE ${boss.phase}/3`, x, plateY);
  for (let i = 0; i < boss.maxHp; i++) {
    ctx.fillStyle = i < boss.hp ? '#ff5a1a' : '#3a3230';
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x - 28 + i * 28, plateY + 22, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

export function drawSpark(ctx, p) {
  ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function drawPopup(ctx, p) {
  ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
  ctx.fillStyle = p.color;
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(p.text, p.x, p.y);
  ctx.globalAlpha = 1;
}
