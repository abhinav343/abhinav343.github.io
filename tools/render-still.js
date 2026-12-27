// Renders the fallback picture (assets/img/figurine/still.webp) from the live 3D scene. Needs `npm start` running and Chrome installed.
import { chromium } from 'playwright-core';
import { writeFile } from 'node:fs/promises';
const url = process.env.SITE || 'http://localhost:5510/';
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.route('**visitor-counter**', (r) => r.abort());
await page.goto(url);
await page.locator('#props').scrollIntoViewIfNeeded();
await page.waitForFunction(() => document.querySelector('#props.is-live'), null, { timeout: 20000 });
const data = await page.evaluate(async () => {
  const { figurine } = await import('/assets/js/figurine/index.js');
  const img = new Image(); img.src = figurine.snapshot(1920, 2400, { eyeYaw: 0.04 }); await img.decode();
  const c = document.createElement('canvas'); c.width = 960; c.height = 1200;      // half size, so the edges come out smooth
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, 960, 1200);
  return c.toDataURL('image/webp', 0.86);
});
const bytes = Buffer.from(data.split(',')[1], 'base64');
await writeFile('assets/img/figurine/still.webp', bytes);
console.log(`still.webp: ${Math.round(bytes.length / 1024)} KB`);
await browser.close();
