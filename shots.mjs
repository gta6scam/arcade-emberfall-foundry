// Screenshot + sheetcheck tool for Emberfall Foundry (maker's own).
// Captures real renders from the game in headless Chromium and
// measures the cover's density and contrast from live pixels.
//
//   node shots.mjs duel            — cover per presentation, metrics table
//   node shots.mjs final <present> — writes screenshots/1-cover.jpg ..
//                                    2-title.jpg, 3-choice.jpg, 4-end.jpg
//
// Density = share of sampled pixels clearly different from the dark
// furnace background (any channel differs by > 14 from the modal
// background colour). Contrast = standard deviation of luminance
// across sampled pixels (0-255 scale).

import { chromium } from 'playwright';
import { writeFileSync, mkdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('.', import.meta.url).pathname;
const BASE = 'http://127.0.0.1:8931/index.html';
const SHOTS_DIR = join(ROOT, 'screenshots');

async function measure(page) {
  return await page.evaluate(() => {
    const c = document.getElementById('game');
    const ctx = c.getContext('2d');
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    const step = 4; // sample every 4th pixel in both axes
    let n = 0, sum = 0, sum2 = 0, dense = 0;
    // Modal background colour from the four corners.
    const corners = [];
    const at = (x, y) => { const i = (y * c.width + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
    corners.push(at(4, 4), at(c.width - 5, 4), at(4, c.height - 5), at(c.width - 5, c.height - 5));
    const bg = [0, 1, 2].map((k) => Math.round(corners.reduce((a, p) => a + p[k], 0) / 4));
    for (let y = 0; y < c.height; y += step) {
      for (let x = 0; x < c.width; x += step) {
        const i = (y * c.width + x) * 4;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        sum += lum; sum2 += lum * lum; n++;
        const diff = Math.max(Math.abs(r - bg[0]), Math.abs(g - bg[1]), Math.abs(b - bg[2]));
        if (diff > 14) dense++;
      }
    }
    const mean = sum / n;
    const sd = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
    return { density: dense / n, contrast: sd, meanLum: mean };
  });
}

async function shoot(page, url, outPath) {
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(1100);
  await page.screenshot({ path: outPath, type: 'jpeg', quality: 92 });
  const m = await measure(page);
  const bytes = statSync(outPath).size;
  return { ...m, bytes };
}

const mode = process.argv[2] || 'duel';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGEERROR:', String(e)));

if (mode === 'duel') {
  mkdirSync('/tmp/duel', { recursive: true });
  for (const p of ['3da', '3db', '2da', '2db']) {
    const r = await shoot(page, `${BASE}?shot=cover&present=${p}`, `/tmp/duel/${p}.jpg`);
    console.log(`${p}  density=${r.density.toFixed(3)}  contrast=${r.contrast.toFixed(1)}  meanLum=${r.meanLum.toFixed(1)}  bytes=${r.bytes}`);
  }
} else if (mode === 'final') {
  const present = process.argv[3] || '2da';
  mkdirSync(SHOTS_DIR, { recursive: true });
  const jobs = [
    ['1-cover.jpg', `${BASE}?shot=cover&present=${present}`],
    ['2-title.jpg', `${BASE}?shot=title&present=${present}`],
    ['3-choice.jpg', `${BASE}?shot=choice&present=${present}`],
    ['4-end.jpg', `${BASE}?shot=end&present=${present}`],
  ];
  for (const [name, url] of jobs) {
    const r = await shoot(page, url, join(SHOTS_DIR, name));
    console.log(`${name}  density=${r.density.toFixed(3)}  contrast=${r.contrast.toFixed(1)}  bytes=${r.bytes}  ${r.bytes <= 262144 ? 'OK' : 'OVER 256KiB'}`);
  }
}
await browser.close();
