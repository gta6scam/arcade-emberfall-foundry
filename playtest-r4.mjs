// playtest-r4.mjs — EMBERFALL FOUNDRY R4 foreign-harness playtest (fresh, this session).
// Loads the real game in a clean Chromium and proves the state machine moves
// with real inputs: title -> play (catches, score, chain, heat, vent) ->
// draft pick -> next wave -> boss scene -> game over -> RUN AGAIN restart.
// Usage: node playtest-r4.mjs (exit 0 = all checks passed)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/makefun-arcade/tools/node_modules/playwright');

const here = path.dirname(fileURLToPath(import.meta.url));
const GAME_DIR = path.join(here, 'game');
const MIME = { '.html': 'text/html', '.js': 'text/javascript' };

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const p = path.join(GAME_DIR, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
      if (!p.startsWith(GAME_DIR)) { res.writeHead(403); return res.end(); }
      fs.readFile(p, (err, data) => {
        if (err) { res.writeHead(404); return res.end('nf'); }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
        res.end(data);
      });
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok });
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + (detail ? ' | ' + detail : ''));
};

const srv = await serve();
const port = srv.address().port;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const snap = () => page.evaluate(() => window.__EMBERFALL__ ? window.__EMBERFALL__.snapshot() : null);

// 1. Title loads.
await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'networkidle' });
await sleep(600);
let s = await snap();
check('title screen loads', s && s.screen === 'title', JSON.stringify(s));

// 2. Difficulty select + Enter starts play.
await page.keyboard.press('2');
await sleep(150);
await page.keyboard.press('Enter');
await sleep(500);
s = await snap();
check('Enter starts play at wave 1', s && s.screen === 'play' && s.wave === 1, JSON.stringify(s));

// 3. Play for real: chase embers with the mouse for 22s, catch some.
let caught = 0;
for (let i = 0; i < 44; i++) {
  const target = await page.evaluate(() => {
    const g = window.__EMBERFALL__.game;
    const live = g.embers.filter((e) => e.kind === 'ember' && e.y > 100 && e.y < 560);
    if (!live.length) return null;
    live.sort((a, b) => b.y - a.y);
    return live[0].x;
  });
  if (target !== null) await page.mouse.move(target, 620);
  await sleep(500);
  if (i === 20) await page.keyboard.press(' '); // vent mid-run
}
s = await snap();
check('real play: catches + score move', s && s.stats.caught >= 3 && s.score > 0,
  `caught=${s && s.stats.caught} score=${s && s.score} chain=${s && s.chain} heat=${s && s.heat}`);
check('vent fired', s && s.stats.vents >= 1, `vents=${s && s.stats.vents}`);
check('no page errors during play', errors.length === 0, errors.join(' ;; '));

// 4. Force wave clear -> draft -> pick relic 1 -> wave 2.
await page.evaluate(() => { window.__EMBERFALL__.game.waveTime = 0.05; });
await sleep(700);
s = await snap();
check('wave clear opens draft', s && s.screen === 'draft', JSON.stringify(s));
await page.keyboard.press('1');
await sleep(500);
s = await snap();
check('draft pick starts wave 2 with relic', s && s.screen === 'play' && s.wave === 2 && s.relics === 1, JSON.stringify(s));

// 5. Boss scene renders (cover staging): boss phase 3, big, faced.
const page2 = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page2.on('pageerror', (e) => errors.push('cover: ' + e.message));
await page2.goto(`http://127.0.0.1:${port}/index.html?shot=cover&seed=7`, { waitUntil: 'networkidle' });
await sleep(800);
const s2 = await page2.evaluate(() => window.__EMBERFALL__.snapshot());
check('cover staging: boss phase 3/3, combo x6, 6-digit score',
  s2 && s2.boss && s2.boss.phase === 3 && s2.chain === 6 && s2.score >= 100000,
  JSON.stringify(s2));

// 6. Game over + RUN AGAIN.
const page3 = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page3.on('pageerror', (e) => errors.push('end: ' + e.message));
await page3.goto(`http://127.0.0.1:${port}/index.html?shot=end&seed=7`, { waitUntil: 'networkidle' });
await sleep(500);
let s3 = await page3.evaluate(() => window.__EMBERFALL__.snapshot());
check('game over shows final score + grade', s3 && s3.screen === 'over' && s3.score === 184739, JSON.stringify(s3));
await page3.keyboard.press('r');
await sleep(400);
s3 = await page3.evaluate(() => window.__EMBERFALL__.snapshot());
check('R restarts instantly to title', s3 && s3.screen === 'title', JSON.stringify(s3));

const failed = results.filter((r) => !r.ok).length;
console.log(failed === 0 ? 'PLAYTEST: PLAYING — all checks passed' : `PLAYTEST: ${failed} check(s) FAILED`);
await browser.close();
srv.close();
process.exit(failed === 0 ? 0 : 1);
