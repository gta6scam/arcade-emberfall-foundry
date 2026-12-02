// shots-r4.mjs — EMBERFALL FOUNDRY R4 screenshot driver (fresh, written this session).
// Serves game/ over local HTTP, opens each staged scene (?shot=…) in a real
// Chromium at 1280×720, and writes the four screenshots. No kit CLI, no submit —
// the coordinator bundles and submits. Usage: node shots-r4.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/makefun-arcade/tools/node_modules/playwright');

const here = path.dirname(fileURLToPath(import.meta.url));
const GAME_DIR = path.join(here, 'game');
const OUT_DIR = path.join(here, 'screenshots');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };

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

async function shot(browser, port, query, outfile) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto(`http://127.0.0.1:${port}/index.html${query}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1400);
  await page.screenshot({ path: outfile, type: 'jpeg', quality: 90 });
  const state = await page.evaluate(() => {
    const G = window.__EMBERFALL__;
    return G ? G.snapshot() : null;
  });
  await page.close();
  return { errors, state };
}

const jobs = [
  { query: '?shot=cover&seed=7', out: path.join(OUT_DIR, '1-cover.jpg') },
  { query: '?shot=title&seed=7', out: path.join(OUT_DIR, '2-title.jpg') },
  { query: '?shot=choice&seed=7', out: path.join(OUT_DIR, '3-choice.jpg') },
  { query: '?shot=end&seed=7', out: path.join(OUT_DIR, '4-end.jpg') },
  // R4 revision: coverB REMOVED — its boss was less readable and it carried
  // the same nameplate/float collision. The cover is 1-cover.jpg only.
];

const srv = await serve();
const port = srv.address().port;
const browser = await chromium.launch();
for (const j of jobs) {
  const r = await shot(browser, port, j.query, j.out);
  const sz = fs.statSync(j.out).size;
  console.log(path.basename(j.out), '| bytes:', sz, '| state:', JSON.stringify(r.state), '| errors:', r.errors.length ? r.errors.join(' ;; ') : 'none');
}
await browser.close();
srv.close();
