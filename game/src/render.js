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
  // the playfield, so the sky never reads as flat black. Kept sparse
  // (36, not 90): the staged cover must read as a scene, not soup.
  for (let i = 0; i < 36; i++) {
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
  for (let i = 0; i < 8; i++) {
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
  const h = 56;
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
  ctx.strokeStyle = hot > 0.8 ? '#ff5a1a' : '#c9cdd6';
  ctx.lineWidth = 4.5;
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
  // The golem is the cover's dominant subject: the body alone spans
  // 370 units before phase scaling, so at phase 3 it covers well
  // over a third of the 1280-wide frame, arms included far more.
  const scale = 1 + (boss.phase - 1) * 0.08;

  // Depth haze in 3D-B.
  if (present.haze > 0) {
    ctx.fillStyle = `rgba(20,8,4,${present.haze * 0.4})`;
    ctx.beginPath();
    ctx.ellipse(x, y + 150, 210, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (present.tilt) ctx.rotate(present.tilt * Math.sin(time * 0.7));

  // Arms first, behind the body: the left hangs heavy, the right is
  // cocked back mid-throw — the pose that rains embers on the player.
  // Each arm is drawn twice: a wide hot rim, then the slag core, so
  // the limbs stay visible against the dark furnace wall.
  ctx.lineCap = 'round';
  const armPaths = [
    [[-150, -52], [-214, 22], [-196, 92]],
    [[150, -52], [222, -22], [244, -92]],
  ];
  for (const pass of [0, 1]) {
    ctx.strokeStyle = pass === 0 ? '#ffb347' : '#4a3423';
    ctx.lineWidth = pass === 0 ? 43 : 34;
    for (const path of armPaths) {
      ctx.beginPath();
      ctx.moveTo(path[0][0], path[0][1]);
      for (let i = 1; i < path.length; i++) ctx.lineTo(path[i][0], path[i][1]);
      ctx.stroke();
    }
  }
  // Fists: cracked slag boulders at each arm's end.
  for (const [fx, fy] of [[-196, 98], [246, -98]]) {
    ctx.fillStyle = '#5d4128';
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(fx, fy, 31, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(fx - 18, fy - 10);
    ctx.lineTo(fx + 2, fy + 4);
    ctx.lineTo(fx - 6, fy + 18);
    ctx.stroke();
  }

  // Crown spikes: three rock teeth along the top of the head.
  ctx.fillStyle = '#3d2a1a';
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 3;
  for (const sx of [-58, 0, 58]) {
    ctx.beginPath();
    ctx.moveTo(sx - 17, -118);
    ctx.lineTo(sx, -148);
    ctx.lineTo(sx + 17, -118);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Body: a broad slag torso, shaded dark at the base and hot at
  // the shoulders, with a thick hot rim so it reads at 768px.
  const bodyGrad = ctx.createLinearGradient(0, -125, 0, 120);
  bodyGrad.addColorStop(0, '#6b4c2f');
  bodyGrad.addColorStop(0.55, '#54402c');
  bodyGrad.addColorStop(1, '#332416');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-185, 95);
  ctx.lineTo(-165, -85);
  ctx.lineTo(-95, -125);
  ctx.lineTo(95, -125);
  ctx.lineTo(165, -85);
  ctx.lineTo(185, 95);
  ctx.quadraticCurveTo(0, 122, -185, 95);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Shoulder pauldrons: two plated boulders framing the head.
  for (const sx of [-163, 163]) {
    ctx.fillStyle = '#5d4128';
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, -78, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Plate seams across the torso.
  ctx.strokeStyle = 'rgba(20,10,4,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-172, 30);
  ctx.lineTo(172, 30);
  ctx.moveTo(-150, 78);
  ctx.lineTo(150, 78);
  ctx.stroke();

  // Molten cracks: a hot orange underlay with a bright yellow core,
  // thick enough to stay visible on the contact sheet.
  const crackPaths = [
    [[-120, -40], [-60, 6], [-88, 58]],
    [[118, -44], [58, 2], [92, 62]],
    [[-40, 84], [0, 52], [38, 88]],
    [[-168, -6], [-110, 26]],
    [[168, -10], [112, 30]],
  ];
  for (const pass of [0, 1]) {
    ctx.strokeStyle = pass === 0 ? 'rgba(255,90,10,0.55)' : '#ffd23f';
    ctx.lineWidth = pass === 0 ? 11 : 4.5;
    ctx.beginPath();
    for (const path of crackPaths) {
      ctx.moveTo(path[0][0], path[0][1]);
      for (let i = 1; i < path.length; i++) ctx.lineTo(path[i][0], path[i][1]);
    }
    ctx.stroke();
  }

  // Face: a heavy brow ridge, two slanted burning eyes with white
  // cores, and a molten jaw-grille — a face, not two red dashes.
  ctx.fillStyle = '#2e2013';
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 3;
  ctx.fillRect(-98, -120, 196, 34);
  ctx.strokeRect(-98, -120, 196, 34);
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#ff3d00';
    ctx.beginPath();
    ctx.moveTo(s * 80, -96);
    ctx.lineTo(s * 28, -86);
    ctx.lineTo(s * 33, -70);
    ctx.lineTo(s * 76, -78);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff1c9';
    ctx.beginPath();
    ctx.moveTo(s * 66, -90);
    ctx.lineTo(s * 40, -85);
    ctx.lineTo(s * 43, -77);
    ctx.lineTo(s * 63, -81);
    ctx.closePath();
    ctx.fill();
  }
  // Jaw: an open grille mouth with molten teeth.
  ctx.fillStyle = '#1a0d04';
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 3;
  ctx.fillRect(-58, -40, 116, 32);
  ctx.strokeRect(-58, -40, 116, 32);
  ctx.fillStyle = '#ff7a1a';
  for (let i = 0; i < 5; i++) ctx.fillRect(-48 + i * 22, -40, 7, 13);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(-58, -17, 116, 4);

  // Weak core: a big glowing heart of slag in the chest — the
  // circle the player must feed with caught CORE embers.
  const pulse = 0.6 + 0.4 * Math.sin(boss.coreGlow * 5);
  const cg = ctx.createRadialGradient(0, 38, 2, 0, 38, 48);
  cg.addColorStop(0, `rgba(255,255,255,${pulse})`);
  cg.addColorStop(0.5, 'rgba(255,200,60,0.9)');
  cg.addColorStop(1, 'rgba(255,90,10,0)');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(0, 38, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff6e0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 38, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff1c9';
  ctx.beginPath();
  ctx.arc(0, 38, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Boss nameplate + phase pips BELOW the body, on a dark pill so
  // they stay readable over the ember rain (above is hidden by the
  // top bar when the golem looms large).
  const plateY = y + 152 * scale;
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
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'center';
  // Dark outline first: a floater must stay readable over embers,
  // relic rows and the boss instead of colliding into the noise.
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(0,0,0,0.88)';
  ctx.strokeText(p.text, p.x, p.y);
  ctx.fillStyle = p.color;
  ctx.fillText(p.text, p.x, p.y);
  ctx.globalAlpha = 1;
}
