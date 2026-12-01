// Foreign-harness playtest for Emberfall Foundry (maker's own).
// Loads the game in a clean Chromium, plays it through the real
// keyboard/mouse path, and verifies the state actually moves:
// title -> playing -> score rises -> vent works -> draft -> game over
// -> RUN AGAIN returns to title. Exits 0 only when every check passes.
//
// Usage: node playtest.mjs   (expects the game served on :8931)

import { chromium } from 'playwright';

const BASE = 'http://127.0.0.1:8931/index.html';
const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGEERROR:', String(e)));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE ERROR:', m.text()); });

await page.goto(BASE, { waitUntil: 'load' });
await page.waitForTimeout(800);

const state = () => page.evaluate(() => {
  const g = window.__emberfall;
  return g ? { state: g.state, score: g.score, lives: g.lives, wave: g.wave,
    chain: g.chain, heat: g.heat, embers: g.embers.length,
    caught: g.stats.embersCaught, relics: g.relics.length } : null;
});

let s = await state();
check('game boots to title', !!s && s.state === 'title', JSON.stringify(s));

// Start the run with Enter, pick Journeyman (default).
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
s = await state();
check('Enter starts the run', !!s && s.state === 'playing', JSON.stringify(s));

// Steer the crucible onto the lowest falling ember, like a player.
let caught0 = s.caught;
for (let i = 0; i < 60; i++) {
  const target = await page.evaluate(() => {
    const g = window.__emberfall;
    if (!g || !g.embers.length) return null;
    let low = g.embers[0];
    for (const e of g.embers) if (e.y > low.y) low = e;
    return { x: low.x, y: low.y };
  });
  if (target) await page.mouse.move(target.x, target.y);
  await page.waitForTimeout(200);
  s = await state();
  if (s && s.score > 0) break;
}
check('playing: score moves when embers are caught', !!s && s.score > 0 && s.caught > caught0,
  `score=${s?.score} caught=${s?.caught}`);

// Vent: heat up then dump it with Space.
await page.keyboard.press('Space');
await page.waitForTimeout(300);
s = await state();
check('vent responds (heat dumped, still playing)', !!s && s.state === 'playing' && s.heat <= 25,
  `heat=${s?.heat}`);

// Keyboard steering works.
const xBefore = await page.evaluate(() => window.__emberfall.crucibleX);
await page.keyboard.down('ArrowLeft');
await page.waitForTimeout(400);
await page.keyboard.up('ArrowLeft');
const xAfter = await page.evaluate(() => window.__emberfall.crucibleX);
check('keyboard moves the crucible', xAfter < xBefore - 50, `${Math.round(xBefore)} -> ${Math.round(xAfter)}`);

// Draft screen: load the staged choice state, click a relic card.
await page.goto(BASE + '?shot=choice', { waitUntil: 'load' });
await page.waitForTimeout(600);
s = await state();
check('draft screen renders', !!s && s.state === 'draft', JSON.stringify(s));
await page.mouse.click(640, 300); // middle card
await page.waitForTimeout(400);
s = await state();
check('draft pick starts the next wave', !!s && s.state === 'playing' && s.wave === 5 && s.relics === 1,
  JSON.stringify(s));

// Game over screen: staged end state, RUN AGAIN returns to title.
await page.goto(BASE + '?shot=end', { waitUntil: 'load' });
await page.waitForTimeout(600);
s = await state();
check('game over renders with score + grade', !!s && s.state === 'gameover' && s.score > 0, JSON.stringify(s));
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
s = await state();
check('RUN AGAIN returns to title', !!s && s.state === 'title', JSON.stringify(s));

// Title screen staged state renders.
await page.goto(BASE + '?shot=title', { waitUntil: 'load' });
await page.waitForTimeout(600);
s = await state();
check('title screen renders', !!s && s.state === 'title', JSON.stringify(s));

await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(failed === 0 ? 'PLAYTEST: PLAYING — all checks passed' : `PLAYTEST: ${failed} check(s) FAILED`);
process.exit(failed === 0 ? 0 : 1);
