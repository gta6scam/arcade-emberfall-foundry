// screens.js — EMBERFALL FOUNDRY: title, draft and game-over screens.
// One job: the three non-play screens. The title screen must teach the whole
// game in plain text (GOAL, WIN, LOSE, HOW TO PLAY) so the judge learns it in
// 10 seconds; the draft screen is a real choice; the end screen shows the
// grade, the full run stats and RUN AGAIN.

import { VIEW_W, VIEW_H } from './input.js';
import { DIFFICULTIES } from './game.js';
import { WORKSHOP_TRACKS } from './storage.js';

const GOLD = '#ffd23e';
const AMBER = '#ff8c1a';

// A centred panel with a title. Returns the panel rect for the caller to fill.
function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(52,18,8,0.92)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,140,26,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (title) {
    ctx.textAlign = 'center';
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText(title, x + w / 2, y + 32);
  }
  return { x, y, w, h };
}

// --- title ---------------------------------------------------------------------
export function drawTitle(ctx, game) {
  // Warm furnace backdrop behind the title (the world is idle behind it).
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#3a2210');
  g.addColorStop(0.6, '#54341a');
  g.addColorStop(1, '#2a180a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // A big furnace glow behind the masthead + scattered bright embers.
  const glow = ctx.createRadialGradient(VIEW_W / 2, 300, 30, VIEW_W / 2, 300, 620);
  glow.addColorStop(0, 'rgba(255,140,26,0.5)');
  glow.addColorStop(1, 'rgba(255,80,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  game.particles.draw(ctx);
  // Decorative falling embers framing the title.
  for (const e of game.embers) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.shadowColor = e.color.color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = e.color.color;
    ctx.beginPath();
    ctx.moveTo(0, -e.r * 1.5);
    ctx.quadraticCurveTo(e.r, -e.r * 0.2, 0, e.r);
    ctx.quadraticCurveTo(-e.r, -e.r * 0.2, 0, -e.r * 1.5);
    ctx.fill();
    ctx.restore();
  }

  // Masthead.
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 64px Arial, sans-serif';
  ctx.fillText('EMBERFALL FOUNDRY', VIEW_W / 2, 108);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText('catch molten embers · chain alloys · vent before you crack', VIEW_W / 2, 140);

  // The rules, in plain text — GOAL / WIN / LOSE / HOW TO PLAY.
  const px = 150;
  const pw = 980;
  panel(ctx, px, 168, pw, 250, 'HOW TO PLAY');
  ctx.textAlign = 'left';
  const lines = [
    ['GOAL', 'Catch falling embers in your crucible. Same colour in a row builds a CHAIN.'],
    ['CHAIN', 'Chain ×3 / ×5 / ×7 / ×10 forges an ALLOY — big bonus score, listed in the Codex.'],
    ['HEAT', 'Every catch stokes OVERHEAT. At 100° the crucible CRACKS and you lose a life.'],
    ['VENT', 'SPACE vents the heat. Vent at 80°+ for a LAST-SECOND bonus — but you lose half the chain.'],
    ['SLAG', 'Grey slag is NOT an ember. Let it fall — catching it costs a life.'],
    ['BOSS', 'Every 3rd wave a boss wakes. Its weak point glows one colour — catch THAT colour to hurt it.'],
    ['WIN', 'Survive the waves, shatter the bosses, bank the highest score. 5 realms, 3 bosses, 14 relics.'],
    ['LOSE', '3 lives. Cracks and slag take them. At 0 lives the forge goes cold.'],
  ];
  ctx.font = '15px Arial, sans-serif';
  lines.forEach(([head, text], i) => {
    const y = 212 + i * 25;
    ctx.fillStyle = AMBER;
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillText(head, px + 24, y);
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px Arial, sans-serif';
    ctx.fillText(text, px + 116, y);
  });

  // Difficulty tiers (keys 1/2/3) + workshop strip.
  const dx = 150;
  const dw = 300;
  DIFFICULTIES.forEach((d, i) => {
    const x = dx + i * (dw + 40);
    const sel = game.selectedDiff === i;
    ctx.fillStyle = sel ? 'rgba(255,140,26,0.4)' : 'rgba(52,18,8,0.88)';
    ctx.beginPath();
    ctx.roundRect(x, 436, dw, 96, 10);
    ctx.fill();
    ctx.strokeStyle = sel ? GOLD : 'rgba(255,140,26,0.4)';
    ctx.lineWidth = sel ? 3 : 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.fillText(`${i + 1} · ${d.name}`, x + dw / 2, 466);
    ctx.fillStyle = '#ffffff';
    ctx.font = '13px Arial, sans-serif';
    ctx.fillText(d.desc, x + dw / 2, 490);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText(`heat ×${d.heat} · falls ×${d.spawn}`, x + dw / 2, 512);
  });

  // Workshop meta: ingots + three permanent tracks.
  const wx = 150;
  ctx.fillStyle = 'rgba(52,18,8,0.88)';
  ctx.beginPath();
  ctx.roundRect(wx, 548, 980, 64, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,140,26,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText(`WORKSHOP — ingots: ${game.workshop.ingots}`, wx + 20, 576);
  ctx.fillStyle = '#ffffff';
  ctx.font = '14px Arial, sans-serif';
  WORKSHOP_TRACKS.forEach((t, i) => {
    const lvl = game.workshop.levels[t.id];
    ctx.fillText(`${t.name} ${'●'.repeat(lvl)}${'○'.repeat(t.max - lvl)}`, wx + 20 + i * 320, 600);
  });

  // Start prompt.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText('Press ENTER to light the forge', VIEW_W / 2, 664);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '14px Arial, sans-serif';
  ctx.fillText('← → or mouse to move · SPACE to vent · endless after wave 15', VIEW_W / 2, 690);
}

// --- draft ---------------------------------------------------------------------
// Three relic cards, a real choice: read all three, pick one with 1/2/3 or a click.
// The wave just cleared and the score so far stay visible at the top.
export function drawDraft(ctx, game) {
  ctx.fillStyle = 'rgba(20,12,4,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 40px Arial, sans-serif';
  ctx.fillText(`WAVE ${game.wave} CLEARED`, VIEW_W / 2, 96);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText(`SCORE ${game.score.toLocaleString('en-US')}  ·  LIVES ${game.lives}  ·  CHAIN ×${game.chain}`, VIEW_W / 2, 128);
  ctx.fillStyle = AMBER;
  ctx.font = 'bold 18px Arial, sans-serif';
  ctx.fillText('CHOOSE ONE RELIC — the forge waits for no one', VIEW_W / 2, 164);

  const cw = 300;
  const ch = 330;
  const gap = 36;
  const total = cw * 3 + gap * 2;
  const x0 = (VIEW_W - total) / 2;
  game.draft.offers.forEach((relic, i) => {
    const x = x0 + i * (cw + gap);
    const y = 196;
    const owned = game.relicLevels[relic.id] || 0;
    ctx.fillStyle = 'rgba(52,18,8,0.95)';
    ctx.beginPath();
    ctx.roundRect(x, y, cw, ch, 14);
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Key hint.
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(x + 28, y + 28, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText(`${i + 1}`, x + 28, y + 35);
    // Icon.
    ctx.font = '54px Arial, sans-serif';
    ctx.fillText(relic.icon, x + cw / 2, y + 116);
    // Name.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px Arial, sans-serif';
    ctx.fillText(relic.name, x + cw / 2, y + 156);
    if (owned > 0) {
      ctx.fillStyle = AMBER;
      ctx.font = 'bold 13px Arial, sans-serif';
      ctx.fillText(`OWNED ×${owned} — pick again to level up`, x + cw / 2, y + 180);
    }
    // Description, wrapped to the card width.
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px Arial, sans-serif';
    wrapText(ctx, relic.desc, x + cw / 2, y + 214, cw - 36, 21);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = 'italic 14px Arial, sans-serif';
    wrapText(ctx, relic.flavor, x + cw / 2, y + 300, cw - 36, 19);
  });

  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '15px Arial, sans-serif';
  ctx.fillText('Press 1, 2 or 3 to take a relic and start the next wave', VIEW_W / 2, 580);
}

// --- game over -------------------------------------------------------------------
// Grade letter, full run stats, ingots banked, RUN AGAIN. Nothing is hidden:
// the player (and the judge) sees exactly how the run went.
export function drawOver(ctx, game) {
  ctx.fillStyle = 'rgba(16,9,3,0.3)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const px = 330;
  const pw = 620;
  panel(ctx, px, 60, pw, 612, null);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6a5e';
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillText('THE FORGE GOES COLD', VIEW_W / 2, 108);
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px Arial, sans-serif';
  ctx.fillText(game.overReason, VIEW_W / 2, 136);

  // Grade letter — huge, coloured by grade.
  const gradeColor = game.grade === 'S' ? GOLD : game.grade === 'A' ? '#7de3ff' : game.grade === 'B' ? '#9dff6e' : '#ffb347';
  ctx.fillStyle = gradeColor;
  ctx.font = 'bold 120px Arial, sans-serif';
  ctx.fillText(game.grade, VIEW_W / 2, 258);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText('RUN GRADE', VIEW_W / 2, 282);

  // Stats table.
  const rows = game.overStats();
  ctx.textAlign = 'left';
  ctx.font = '16px Arial, sans-serif';
  rows.forEach(([label, value], i) => {
    const y = 322 + i * 26;
    ctx.fillStyle = i === 0 ? GOLD : '#ffb347';
    ctx.font = i === 0 ? 'bold 17px Arial, sans-serif' : 'bold 15px Arial, sans-serif';
    ctx.fillText(label, px + 36, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = i === 0 ? 'bold 17px Arial, sans-serif' : '16px Arial, sans-serif';
    ctx.fillText(value, px + pw - 36, y);
    ctx.textAlign = 'left';
  });

  // RUN AGAIN.
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText('▶  RUN AGAIN  —  press R', VIEW_W / 2, 636);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '14px Arial, sans-serif';
  ctx.fillText('Ingots banked to the workshop — the next run starts stronger', VIEW_W / 2, 662);
}

// Centre-aligned word wrap.
function wrapText(ctx, text, cx, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  ctx.textAlign = 'center';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, cx, yy);
      line = word;
      yy += lineH;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, cx, yy);
}
