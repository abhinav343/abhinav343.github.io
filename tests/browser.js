// Checks the figurine in a real Chrome. `npm run test:browser` (Chrome must be installed). Takes about half a minute.
// Every check gets its own page and shares nothing with the others, so they run a few at a time.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import assert from 'node:assert/strict';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (q, r) => {
  const path = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname));
  try {
    const file = join(ROOT, path.endsWith('\\') || path.endsWith('/') ? path + 'index.html' : path), body = await readFile(file);
    r.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(body);
  } catch { r.writeHead(404).end('not found'); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const SITE = `http://127.0.0.1:${server.address().port}/`;

const GPU = ['--use-angle=d3d11', '--ignore-gpu-blocklist'];
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const checks = [];
const check = (name, options, run) => checks.push({ name, options, run });
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

/* Opens the page, scrolls to the figurine and returns helpers for reading what it is doing. */
async function open(browser, { context = {}, init, live = true, scroll = true } = {}) {
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...context });
  const problems = [], requests = [];
  await c.route('**visitor-counter**', (r) => r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } }));   // tests are not visitors
  if (init) await c.addInitScript(init);
  const page = await c.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('request', (r) => requests.push(r.url()));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
  await page.goto(SITE);
  if (scroll) await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('.props__frame').scrollIntoView({ block: 'center' }); });
  if (live) await page.waitForFunction(() => document.querySelector('#props.is-live'), null, { timeout: 15000 });
  const read = () => page.evaluate(async () => { const { figurine: f } = await import('/assets/js/figurine/index.js'); return { ...f.performer.pose, ...f.state, following: !!f.performer.target }; });
  /* Waits for the pose or state to satisfy `test`, so a busy machine makes a check slower, not wrong. */
  const until = async (what, test, ms = 8000) => {
    for (const end = Date.now() + ms; ;) { const p = await read(); if (test(p)) return p; if (Date.now() > end) assert.fail(`${what}; still ${JSON.stringify(p)}`); await sleep(60); }
  };
  const face = () => page.evaluate(() => { const b = document.querySelector('.props__frame').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height * 0.36, w: b.width, h: b.height }; });
  return { page, c, problems, requests, read, until, face, got3d: () => requests.some((u) => u.includes('three.subset')) };
}

check('follows the mouse in every direction, inside its limits', {}, async (t) => {
  const f = await t.face();
  for (const [x, y, k, sign] of [[20, f.y, 'headYaw', -1], [1420, f.y, 'headYaw', 1], [f.x, 75, 'headPitch', 1], [f.x, 890, 'headPitch', -1]]) {
    await t.page.mouse.move(x, y); 
    const p = await t.until(`head and eyes should turn to ${x},${y}`, (q) => q[k] * sign > 0.08 && q[k.replace('head', 'eye')] * sign > 0.03);
    assert.ok(Math.abs(p.headYaw) <= 0.62 && Math.abs(p.headPitch) <= 0.34 && Math.abs(p.bodyYaw) <= 0.16);
  }
});

check('racing round the edges of the window never makes it snap', {}, async (t) => {
  // speeds are measured with the time steps the figure itself was given, so a dropped frame does not look like a snap
  await t.page.evaluate(async () => {
    const { figurine: f } = await import('/assets/js/figurine/index.js'), own = f.performer.step; window.worst = { head: 0, eye: 0, frames: 0 };
    f.performer.step = function (dt) {
      const was = { ...this.pose }, now = own.call(this, dt), real = Math.max(0.004, Math.min(0.1, dt));
      worst.head = Math.max(worst.head, Math.abs(now.headYaw - was.headYaw) / real); worst.eye = Math.max(worst.eye, Math.abs(now.eyeYaw - was.eyeYaw) / real); worst.frames++;
      return now;
    };
  });
  for (let i = 0; i < 6; i++) for (const [x, y] of [[0, 0], [1439, 899], [1439, 0], [0, 899]]) { await t.page.mouse.move(x, y); await sleep(70); }
  const worst = await t.page.evaluate(() => window.worst);
  assert.ok(worst.frames > 20 && worst.head < 4 && worst.eye < 9, `fastest head ${worst.head.toFixed(1)} rad/s, eyes ${worst.eye.toFixed(1)} rad/s`);
});

check('goes back to idling when the pointer leaves the window', {}, async (t) => {
  await t.page.mouse.move(30, 100); await t.until('follows first', (p) => p.following && p.headYaw < -0.2);
  await t.page.evaluate(() => document.documentElement.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' })));
  await t.until('lets go', (p) => !p.following);
  await t.until('turns back towards the front', (p) => Math.abs(p.headYaw) < 0.15 || p.headYaw > 0);
});

check('does not get in the way: wheel, clicks and links still work over the scene', {}, async (t) => {
  const f = await t.face();
  assert.equal(await t.page.evaluate(([x, y]) => document.elementFromPoint(x, y).tagName, [f.x, f.y]), 'IMG');
  await t.page.mouse.move(f.x, f.y);
  const before = await t.page.evaluate(() => scrollY); await t.page.mouse.wheel(0, 300); await sleep(400);
  assert.ok(await t.page.evaluate(() => scrollY) > before + 200, 'wheel scrolls the page');
  await t.page.click('.props__links a[href="#contact"]'); await sleep(300);
  assert.equal(await t.page.evaluate(() => location.hash), '#contact');
});

check('keyboard: focus is followed, Space holds it still, and drawing really stops', {}, async (t) => {
  await t.page.focus('.props__links a'); await t.page.keyboard.press('Tab');
  await t.until('looks at the focused link on its left', (p) => p.headYaw < -0.1);
  await t.page.keyboard.press('Tab');
  assert.equal(await t.page.evaluate(() => document.activeElement.textContent), 'Hold still');
  await t.page.keyboard.press('Space');
  const p = await t.until('comes to rest', (q) => !q.drawing);
  assert.equal(await t.page.getAttribute('[data-hold]', 'aria-pressed'), 'true');
  assert.ok(Math.abs(p.headYaw) < 0.01);
  await t.page.mouse.move(10, 10); await sleep(300);
  assert.equal((await t.read()).drawing, false, 'a held figure ignores the mouse');
  await t.page.keyboard.press('Space'); await t.page.mouse.move(12, 12);
  await t.until('wakes up again', (q) => q.headYaw < -0.1);
});

check('stops drawing off screen and starts again when it comes back', {}, async (t) => {
  await t.until('draws while visible', (p) => p.drawing);
  await t.page.evaluate(() => scrollTo(0, 0)); await t.until('stops off screen', (p) => !p.drawing);
  await t.page.evaluate(() => document.querySelector('.props__frame').scrollIntoView()); await t.until('starts again', (p) => p.drawing);
});

check('draws at about half speed while idle, and at full speed while following', {}, async (t) => {
  const count = (follow) => t.page.evaluate(async (follow) => {
    const { figurine: f } = await import('/assets/js/figurine/index.js'), own = f.performer.step; let drawn = 0, frames = 0;
    f.performer.step = function (dt) { drawn++; return own.call(this, dt); };
    const end = performance.now() + 1500;
    while (performance.now() < end) { await new Promise(requestAnimationFrame); frames++; if (follow) dispatchEvent(new PointerEvent('pointermove', { clientX: 200 + frames, clientY: 300, pointerType: 'mouse' })); }
    delete f.performer.step; return drawn / frames;
  }, follow);
  const idle = await count(false), busy = await count(true);
  assert.ok(idle < 0.75 && busy > 0.9, `idle draws ${idle.toFixed(2)} of frames, following ${busy.toFixed(2)}`);
});

check('resizes with the layout and caps the pixel ratio at 2', { context: { deviceScaleFactor: 3 } }, async (t) => {
  for (const [width, height] of [[1440, 900], [700, 900], [320, 640], [1920, 1080]]) {
    await t.page.setViewportSize({ width, height });
    await t.page.waitForFunction(() => { const c = document.querySelector('.props canvas'), f = document.querySelector('.props__frame'); return Math.abs(c.width - f.clientWidth * 2) <= 2 && Math.abs(c.height - f.clientHeight * 2) <= 2; }, null, { timeout: 8000 });
    const over = await t.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(over <= 0, `page is ${over}px too wide at ${width}`);
  }
});

check('reduced motion: shows the still, downloads no 3D, and lets you opt in', { live: false, context: { reducedMotion: 'reduce' } }, async (t) => {
  await sleep(1200);
  assert.equal(t.got3d(), false);
  assert.equal(await t.page.getAttribute('[data-hold]', 'aria-pressed'), 'true');
  assert.equal(await t.page.textContent('[data-hint]'), 'One star, nearly finished.');
  assert.ok(await t.page.evaluate(() => document.querySelector('.props__frame img').naturalWidth > 0));
  await t.page.click('[data-hold]');
  await t.page.waitForFunction(() => document.querySelector('#props.is-live'));
  await t.page.mouse.move(20, 400); await t.until('follows after opting in', (p) => p.headYaw < -0.1);
});

check('switching to reduced motion while it is running makes it rest', {}, async (t) => {
  await t.page.mouse.move(20, 400); await t.until('follows first', (p) => p.headYaw < -0.1);
  await t.page.emulateMedia({ reducedMotion: 'reduce' }); await t.until('comes to rest', (p) => p.held && !p.drawing);
});

check('no WebGL: a finished picture, no button, no 3D download', { live: false, args: ['--disable-3d-apis'] }, async (t) => {
  await sleep(1200);
  const s = await t.page.evaluate(() => ({ gl: !!document.createElement('canvas').getContext('webgl2'), live: document.querySelector('#props').classList.contains('is-live'), hidden: document.querySelector('[data-hold]').hidden, img: document.querySelector('.props__frame img').naturalWidth, hint: document.querySelector('[data-hint]').textContent }));
  assert.deepEqual(s, { gl: false, live: false, hidden: true, img: 960, hint: 'One star, nearly finished.' });
  assert.equal(t.got3d(), false);
});

check('no JavaScript: the picture and the links are still there', { live: false, scroll: false, context: { javaScriptEnabled: false } }, async (t) => {
  await t.page.locator('.props__frame img').scrollIntoViewIfNeeded(); await sleep(300);
  assert.ok(await t.page.locator('.props__frame img').isVisible());
  assert.ok(await t.page.locator('.props__links a').first().isVisible());
  assert.ok(await t.page.locator('[data-hold]').isHidden());
});

check('losing the graphics context falls back to the picture, then recovers', { allow: /context/i }, async (t) => {
  await t.page.evaluate(() => { window.ext = document.querySelector('.props canvas').getContext('webgl2').getExtension('WEBGL_lose_context'); ext.loseContext(); });
  await sleep(400);
  assert.equal(await t.page.evaluate(() => document.querySelector('#props').classList.contains('is-live')), false);
  await t.page.evaluate(() => ext.restoreContext());
  await t.page.waitForFunction(() => document.querySelector('#props.is-live'), null, { timeout: 8000 });
  await t.page.mouse.move(20, 400); await t.until('follows again', (p) => p.headYaw < -0.1);
});

check('touch: looks at a tap, lingers, then returns; swiping still scrolls', { context: phone }, async (t) => {
  assert.equal(await t.page.textContent('[data-hint]'), 'Tap. The builder looks.');
  const f = await t.face();
  await t.page.touchscreen.tap(12, f.y); await t.until('looks at the tap', (p) => p.headYaw < -0.08 && p.following);
  await t.until('loses interest', (p) => !p.following);
  const before = await t.page.evaluate(() => scrollY), cdp = await t.c.newCDPSession(t.page);
  const x = Math.round(f.x), y = Math.round(f.y + 60);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * 20 }] }); await sleep(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(400);
  assert.ok(await t.page.evaluate(() => scrollY) > before + 150, 'a swipe that starts on the scene scrolls the page');
});

check('destroy() lets go of everything', {}, async (t) => {
  const s = await t.page.evaluate(async () => {
    const { figurine: f } = await import('/assets/js/figurine/index.js'), gl = document.querySelector('.props canvas').getContext('webgl2');
    f.destroy(); f.destroy(); dispatchEvent(new PointerEvent('pointermove', { clientX: 5, clientY: 5 })); document.querySelector('[data-hold]').click();
    await new Promise((ok) => setTimeout(ok, 300)); return { ...f.state, lost: gl.isContextLost(), cls: document.querySelector('#props').className };
  });
  assert.ok(!s.live && !s.drawing && s.lost && !s.cls.includes('is-live'), JSON.stringify(s));
});

check('loads late: nothing 3D is fetched until the section is near', { live: false, scroll: false }, async (t) => {
  await sleep(1200); assert.equal(t.got3d(), false);
});

check('every link and file on the page resolves', { live: false }, async (t) => {
  const bad = await t.page.evaluate(async () => {
    const out = [];
    for (const a of document.querySelectorAll('a[href^="#"]')) if (!document.querySelector(a.getAttribute('href'))) out.push(a.getAttribute('href'));
    const files = new Set([...document.querySelectorAll('a[href], img[src], link[href], script[src]')].map((n) => n.href || n.src).filter((u) => u.startsWith(location.origin)));
    for (const u of files) if (!(await fetch(u)).ok) out.push(u);
    return out;
  });
  assert.deepEqual(bad, []);
});

const only = process.argv[2], list = checks.filter((c) => !only || c.name.includes(only));
const shared = await chromium.launch({ channel: 'chrome', args: GPU });
let failed = 0;
async function worker() {
  for (let c; (c = list.shift());) {
    const own = c.options.args && await chromium.launch({ channel: 'chrome', args: c.options.args });
    let t;
    try {
      t = await open(own || shared, c.options); await c.run(t);
      const problems = t.problems.filter((p) => !c.options.allow?.test(p));
      assert.deepEqual(problems, [], 'console problems');
      console.log(`ok    ${c.name}`);
    } catch (e) { failed++; console.log(`FAIL  ${c.name}\n      ${e.message.split('\n').slice(0, 12).join('\n      ')}`); if (t?.problems.length) console.log('      console:', t.problems.slice(0, 4)); }
    await t?.c.close(); await own?.close();
  }
}
await Promise.all([worker(), worker(), worker(), worker()]);
await shared.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exitCode = failed ? 1 : 0;
