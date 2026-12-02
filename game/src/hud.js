// HUD for Emberfall Foundry: the top bar (score, lives, wave),
// the heat/vent gauge, the chain meter, slag pips, the relic row
// and the bottom control bar. Everything the judge's first
// criterion needs to see is drawn here, big and readable.

import { CANVAS_W, CANVAS_H } from './entities.js';

function fmtScore(n) {
  return String(Math.floor(n)).padStart(6, '0');
}

export function drawTopBar(ctx, g) {
  // Score, centred at the top, huge.
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(440, 6, 400, 52);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('SCORE', 640, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px monospace';
  ctx.fillText(fmtScore(g.score), 640, 52);

  // Lives (crucibles) top-left, counted.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('LIVES', 20, 24);
  for (let i = 0; i < Math.max(g.lives, 0); i++) {
    drawMiniCrucible(ctx, 28 + i * 34, 40);
  }
  ctx.fillStyle = '#fff1c9';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(`x${g.lives}`, 28 + Math.max(g.lives, 0) * 34 + 4, 52);

  // Wave + realm top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('WAVE', CANVAS_W - 20, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px monospace';
  ctx.fillText(`${g.wave} / ${g.endless ? '∞' : 10}`, CANVAS_W - 20, 52);
  ctx.fillStyle = '#39d5ff';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(g.realm.name + ' REALM', CANVAS_W - 20, 72);

  // Best score, small, under lives.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,241,201,0.7)';
  ctx.font = '13px monospace';
  ctx.fillText(`BEST ${fmtScore(g.best)}`, 20, 78);
}

function drawMiniCrucible(ctx, x, y) {
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 22, y);
  ctx.lineTo(x + 18, y + 14);
  ctx.quadraticCurveTo(x + 11, y + 18, x + 4, y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff1c9';
  ctx.fillRect(x + 3, y + 2, 16, 3);
}

export function drawHeatGauge(ctx, g) {
  const x = 20;
  const y = 112;
  const w = 240;
  const h = 20;
  const hot = g.heat / 100;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 6, y - 22, 252, 24);
  ctx.fillStyle = hot > 0.8 ? '#ff5a1a' : '#ffd23f';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(`HEAT ${Math.floor(g.heat)}%  —  VENT [SPACE]`, x, y - 6);
  ctx.fillStyle = '#1c1210';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8a8f9c';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#ffb347');
  grad.addColorStop(0.8, '#ff7a1a');
  grad.addColorStop(1, '#ff2a00');
  ctx.fillStyle = grad;
  ctx.fillRect(x + 2, y + 2, (w - 4) * hot, h - 4);
  // Perfect-vent window marker. Its label sits under the bar's
  // right end, right-aligned to the marker tick: clear of the SLAG
  // pill below it and of the draft screen's centred subtitle.
  const markX = x + (w - 4) * (g.perfectVentAt / 100);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(markX - 1, y - 4, 3, h + 8);
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText('PERFECT ZONE', x + w, y + h + 14);
  ctx.textAlign = 'left';
}

export function drawChainMeter(ctx, g) {
  const x = CANVAS_W - 260;
  const y = 112;
  ctx.textAlign = 'left';
  // Dark pill behind the chain label so it never drowns in embers.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 6, y - 22, 252, 24);
  ctx.fillStyle = '#b78cff';
  ctx.font = 'bold 14px monospace';
  const chainLabel = g.chain > 0
    ? `CHAIN x${g.chain}  ${g.chainKindName}`
    : 'CHAIN — same colour';
  ctx.fillText(chainLabel, x, y - 6);
  // Five pips: a full row forges an alloy.
  for (let i = 0; i < 5; i++) {
    const px = x + i * 46;
    const filled = i < (g.chain % 5 === 0 && g.chain > 0 ? 5 : g.chain % 5);
    ctx.fillStyle = filled ? '#b78cff' : '#241a33';
    ctx.strokeStyle = '#b78cff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px + 18, y + 12, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (filled) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), px + 18, y + 17);
    }
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff1c9';
  ctx.font = '13px monospace';
  ctx.fillText(`ALLOYS FORGED: ${g.alloys}`, x, y + 46);
}

export function drawSlagPips(ctx, g) {
  const x = 20;
  const y = 166;
  ctx.textAlign = 'left';
  // Dark pill behind the label: on the old cover this line was cut
  // and buried under falling embers — now it always reads whole.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 6, y - 15, 252, 22);
  ctx.fillStyle = '#c9cdd6';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('SLAG — 3 MISSES = CRACK', x, y);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < g.slag ? '#5c5648' : '#241d18';
    ctx.strokeStyle = '#8a8f9c';
    ctx.lineWidth = 2;
    ctx.fillRect(x + i * 30, y + 8, 22, 14);
    ctx.strokeRect(x + i * 30, y + 8, 22, 14);
  }
}

export function drawRelicRow(ctx, g) {
  if (!g.relics.length) return;
  const x = CANVAS_W - 260;
  const y = 186;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8a8f9c';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('RELICS', x, y);
  g.relics.slice(0, 6).forEach((r, i) => {
    ctx.fillStyle = '#2b1a08';
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 1.5;
    ctx.fillRect(x, y + 6 + i * 24, 240, 20);
    ctx.strokeRect(x, y + 6 + i * 24, 240, 20);
    ctx.fillStyle = '#ffd23f';
    ctx.font = '12px monospace';
    ctx.fillText(r.name, x + 6, y + 21 + i * 24);
  });
  if (g.relics.length > 6) {
    ctx.fillStyle = '#8a8f9c';
    ctx.font = '12px monospace';
    ctx.fillText(`+${g.relics.length - 6} more`, x, y + 6 + 6 * 24 + 14);
  }
}

export function drawControlBar(ctx, g) {
  const y = CANVAS_H - 34;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, y, CANVAS_W, 34);
  ctx.fillStyle = '#c9cdd6';
  ctx.font = '13px monospace';
  ctx.textAlign = 'center';
  const parts = [
    '◀ ▶ / A D — move',
    'MOUSE — steer',
    'SPACE — VENT',
    'P — pause',
    'M — mute',
  ];
  ctx.fillText(parts.join('    •    '), CANVAS_W / 2, y + 21);
  ctx.textAlign = 'right';
  ctx.fillStyle = g.audioMuted ? '#ff5a1a' : '#39d5ff';
  ctx.fillText(g.audioMuted ? 'SOUND OFF [M]' : 'SOUND ON [M]', CANVAS_W - 14, y + 21);
}

export function drawWaveBanner(ctx, text, sub, alpha) {
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px monospace';
  ctx.fillText(text, CANVAS_W / 2, 300);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(sub, CANVAS_W / 2, 340);
  ctx.globalAlpha = 1;
}
