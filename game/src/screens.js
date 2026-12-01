// Full screens for Emberfall Foundry: title (GOAL / WIN / LOSE /
// HOW TO PLAY in plain text), the between-wave relic draft, the
// game-over screen with grade + full run statistics + RUN AGAIN,
// and the pause overlay.

import { CANVAS_W, CANVAS_H } from './entities.js';
import { DIFFICULTIES, gradeForScore } from './data.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,4,2,0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ff7a1a';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
}

export function drawTitle(ctx, g, time) {
  ctx.fillStyle = 'rgba(5,2,1,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  ctx.textAlign = 'center';
  const flicker = 0.85 + 0.15 * Math.sin(time * 3);
  ctx.fillStyle = `rgba(255,122,26,${flicker})`;
  ctx.font = 'bold 64px monospace';
  ctx.fillText('EMBERFALL', CANVAS_W / 2, 108);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 64px monospace';
  ctx.fillText('FOUNDRY', CANVAS_W / 2, 172);
  ctx.fillStyle = '#fff1c9';
  ctx.font = '18px monospace';
  ctx.fillText('catch molten embers  •  chain alloys  •  vent before you crack', CANVAS_W / 2, 204);

  panel(ctx, 190, 232, 900, 300);
  ctx.textAlign = 'left';
  let y = 266;
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('GOAL', 220, y);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px monospace';
  ctx.fillText('Catch falling embers in the crucible. Same colour in a row builds a', 320, y);
  ctx.fillText('chain — 5 in a row forges an ALLOY worth a big bonus.', 320, y + 20);
  y += 52;
  ctx.fillStyle = '#39d5ff';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('WIN', 220, y);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px monospace';
  ctx.fillText('Clear wave 10 and beat the Slag Golem. Endless mode keeps going.', 320, y);
  y += 34;
  ctx.fillStyle = '#ff5a1a';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('LOSE', 220, y);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px monospace';
  ctx.fillText('3 cracks break the crucible. Heat at 100% cracks it too — VENT!', 320, y);
  y += 52;
  ctx.fillStyle = '#b78cff';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('HOW TO PLAY', 220, y);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px monospace';
  ctx.fillText('◀ ▶ / A D or MOUSE to move.  SPACE / V to VENT heat.', 340, y);
  ctx.fillText('Between waves, draft 1 of 3 relics (keys 1 / 2 / 3 or click).', 340, y + 20);
  ctx.fillText('Catch the golem’s white CORE embers to damage the boss.', 340, y + 40);

  // Difficulty tiers.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('PICK A TIER — PRESS 1 / 2 / 3', CANVAS_W / 2, 566);
  DIFFICULTIES.forEach((d, i) => {
    const bx = 330 + i * 220;
    const by = 580;
    const selected = g.difficulty.id === d.id;
    ctx.fillStyle = selected ? '#3d2205' : 'rgba(8,4,2,0.8)';
    ctx.strokeStyle = selected ? '#ffd23f' : '#8a8f9c';
    ctx.lineWidth = selected ? 3 : 2;
    ctx.fillRect(bx, by, 200, 64);
    ctx.strokeRect(bx, by, 200, 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`${i + 1}  ${d.name}`, bx + 100, by + 26);
    ctx.fillStyle = '#c9cdd6';
    ctx.font = '12px monospace';
    ctx.fillText(d.desc, bx + 100, by + 48);
  });

  ctx.fillStyle = '#c9cdd6';
  ctx.font = '14px monospace';
  ctx.fillText('ENTER — start run     •     4 — endless mode     •     M — mute', CANVAS_W / 2, 668);
  ctx.fillStyle = '#8a8f9c';
  ctx.font = '13px monospace';
  ctx.fillText(`BEST ${String(Math.floor(g.best)).padStart(6, '0')}   •   WORKSHOP LV ${g.workshopLevel}   •   ${g.totalIngots} ingots banked`, CANVAS_W / 2, 692);
}

export function drawDraft(ctx, g) {
  ctx.fillStyle = 'rgba(5,2,1,0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 40px monospace';
  ctx.fillText(`WAVE ${g.wave} CLEAR`, CANVAS_W / 2, 96);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px monospace';
  ctx.fillText('The forge cools. Choose one relic to carry into the next wave.', CANVAS_W / 2, 130);

  g.draftOptions.forEach((r, i) => {
    const bx = 190 + i * 310;
    const by = 180;
    const hover = g.draftHover === i;
    ctx.fillStyle = hover ? '#3d2205' : 'rgba(8,4,2,0.85)';
    ctx.strokeStyle = hover ? '#ffd23f' : '#ff7a1a';
    ctx.lineWidth = hover ? 4 : 2;
    ctx.fillRect(bx, by, 280, 260);
    ctx.strokeRect(bx, by, 280, 260);
    ctx.fillStyle = '#39d5ff';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(r.tag, bx + 140, by + 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    // Wrap the relic name onto two lines if needed.
    const words = r.name.split(' ');
    if (words.length > 1 && r.name.length > 12) {
      ctx.fillText(words.slice(0, -1).join(' '), bx + 140, by + 66);
      ctx.fillText(words[words.length - 1], bx + 140, by + 92);
    } else {
      ctx.fillText(r.name, bx + 140, by + 72);
    }
    ctx.fillStyle = '#fff1c9';
    ctx.font = '15px monospace';
    wrapText(ctx, r.desc, bx + 140, by + 130, 240, 22);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`PRESS ${i + 1}  /  CLICK`, bx + 140, by + 228);
  });

  ctx.fillStyle = '#c9cdd6';
  ctx.font = '15px monospace';
  ctx.fillText('Draft wisely — relics stack and shape the whole run.', CANVAS_W / 2, 500);
  ctx.fillStyle = '#8a8f9c';
  ctx.font = '14px monospace';
  ctx.fillText(`SCORE ${String(Math.floor(g.score)).padStart(6, '0')}   •   LIVES ${g.lives}   •   ALLOYS ${g.alloys}`, CANVAS_W / 2, 528);
}

function wrapText(ctx, text, cx, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, cx, yy);
      line = w;
      yy += lineH;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, cx, yy);
}

export function drawGameOver(ctx, g) {
  ctx.fillStyle = 'rgba(5,2,1,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, 290, 70, 700, 560);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5a1a';
  ctx.font = 'bold 52px monospace';
  ctx.fillText('GAME OVER', CANVAS_W / 2, 140);
  ctx.fillStyle = '#c9cdd6';
  ctx.font = '16px monospace';
  ctx.fillText(g.endReason, CANVAS_W / 2, 168);

  const grade = gradeForScore(g.score);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 96px monospace';
  ctx.fillText(grade.grade, CANVAS_W / 2, 268);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(grade.label, CANVAS_W / 2, 296);

  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('FINAL SCORE', CANVAS_W / 2, 332);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px monospace';
  ctx.fillText(String(Math.floor(g.score)).padStart(6, '0'), CANVAS_W / 2, 374);

  const s = g.stats;
  ctx.textAlign = 'left';
  ctx.font = '16px monospace';
  // The relic list is cut to fit the panel: names are added one by
  // one until the line would run past the panel's right edge.
  const names = g.relics.map((r) => r.name);
  let relicText = '';
  let more = 0;
  for (let i = 0; i < names.length; i++) {
    const trial = relicText ? relicText + ', ' + names[i] : names[i];
    if (ctx.measureText(trial).width > 320 && relicText) { more = names.length - i; break; }
    relicText = trial;
  }
  if (more > 0) relicText += ` +${more} more`;
  if (!relicText) relicText = 'none';
  const rows = [
    ['WAVES CLEARED', String(s.wavesCleared)],
    ['EMBERS CAUGHT', String(s.embersCaught)],
    ['BEST CHAIN', `x${s.bestChain}`],
    ['ALLOYS FORGED', String(s.alloys)],
    ['PERFECT VENTS', String(s.perfectVents)],
    ['BOSS DAMAGE', String(s.bossDamage)],
    ['TIME IN FORGE', `${Math.floor(s.timeSec / 60)}:${String(Math.floor(s.timeSec % 60)).padStart(2, '0')}`],
    ['RELICS HELD', relicText],
  ];
  let y = 412;
  for (const [k, v] of rows) {
    ctx.fillStyle = '#8a8f9c';
    ctx.fillText(k, 360, y);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(v, 640, y);
    y += 24;
  }

  const blink = 0.7 + 0.3 * Math.sin(g.time * 4);
  ctx.textAlign = 'center';
  ctx.fillStyle = `rgba(255,210,63,${blink})`;
  ctx.font = 'bold 22px monospace';
  ctx.fillText('RUN AGAIN  —  PRESS ENTER  /  CLICK', CANVAS_W / 2, 606);
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(5,2,1,0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px monospace';
  ctx.fillText('PAUSED', CANVAS_W / 2, 330);
  ctx.fillStyle = '#c9cdd6';
  ctx.font = '18px monospace';
  ctx.fillText('Press P to resume — the embers wait for no one.', CANVAS_W / 2, 366);
}
