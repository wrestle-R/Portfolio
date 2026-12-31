// Run `npx playwright install chromium --only-shell` once, then `npm run test:intro`.
import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { chromium } from 'playwright';
import { preview } from 'vite';

let server, browser;
const origin = 'http://127.0.0.1:4175';
before(async () => {
  server = await preview({ preview: { host: '127.0.0.1', port: 4175, strictPort: true }, logLevel: 'silent' });
  browser = await chromium.launch({ headless: true });
});
after(async () => {
  await browser?.close();
  if (server) await new Promise((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve()));
});

async function holdBundle(page) {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/assets/*.js', async route => {
    await gate;
    await route.continue().catch(() => {}); // The page may close during test cleanup.
  });
  return release;
}
async function contentVisibility(page) {
  return page.locator('.nb-hero-copy').evaluate(node => getComputedStyle(node).visibility);
}

for (const width of [390, 1440]) for (const colorScheme of ['light', 'dark']) {
  test(`${width}px ${colorScheme}: no portfolio flash before intro, including reload`, async () => {
    const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme });
    const page = await context.newPage();
    let release = await holdBundle(page);
    try {
      await page.goto(origin, { waitUntil: 'commit' });
      await page.waitForSelector('.nb-hero-copy', { state: 'attached' });
      assert.equal(await contentVisibility(page), 'hidden', 'prerendered portfolio must be hidden while the bundle loads');
      assert.equal(await page.locator('.portfolio-intro').count(), 0, 'React has not mounted the intro yet');
      release();
      await page.waitForSelector('.portfolio-intro');
      assert.equal(await contentVisibility(page), 'hidden', 'the intro must take over without exposing the page');
      assert.equal(await page.locator('html[data-intro-pending]').count(), 0);
      await page.waitForSelector('.portfolio-intro', { state: 'detached' });
      assert.equal(await contentVisibility(page), 'visible', 'the existing intro must finish and reveal the page');

      await page.unroute('**/assets/*.js');
      release = await holdBundle(page);
      await page.reload({ waitUntil: 'commit' });
      await page.waitForSelector('.nb-hero-copy', { state: 'attached' });
      assert.equal(await contentVisibility(page), 'hidden', 'a reload must also be gated before React starts');
      release();
      await page.waitForSelector('.portfolio-intro');
      await page.keyboard.press('Escape');
      await page.waitForSelector('.portfolio-intro', { state: 'detached' });
      assert.equal(await contentVisibility(page), 'visible', 'Escape must still reveal the page');

      const timeOrigin = await page.evaluate(() => performance.timeOrigin);
      await page.locator('.nb-nav nav a[href="#projects"]').click();
      await page.waitForURL('**/#projects');
      await page.goBack();
      await page.waitForSelector('.nb-hero-copy');
      assert.equal(await page.evaluate(() => performance.timeOrigin), timeOrigin, 'section navigation must stay in the same document');
      assert.equal(await page.locator('.portfolio-intro').count(), 0, 'client navigation must not replay the intro');
      assert.equal(await contentVisibility(page), 'visible');
    } finally { release(); await context.close(); }
  });
}

test('reduced motion shows the homepage even while JavaScript loads', async () => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  const release = await holdBundle(page);
  try {
    await page.goto(origin, { waitUntil: 'commit' });
    await page.waitForSelector('.nb-hero-copy');
    assert.equal(await contentVisibility(page), 'visible');
    assert.equal(await page.locator('html[data-intro-pending]').count(), 0);
    release();
    await page.waitForSelector('.portfolio-pond[data-ready=true]');
    assert.equal(await page.locator('.portfolio-intro').count(), 0);
  } finally { release(); await context.close(); }
});

test('a direct resume visit is never gated', async () => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const release = await holdBundle(page);
  try {
    await page.goto(`${origin}/resume`, { waitUntil: 'commit' });
    await page.waitForSelector('h1');
    assert.equal(await page.locator('html[data-intro-pending]').count(), 0);
    assert.equal(await page.locator('h1').evaluate(node => getComputedStyle(node).visibility), 'visible');
  } finally { release(); await context.close(); }
});

test('the prerendered portfolio remains visible without JavaScript', async () => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(origin);
    assert.equal(await contentVisibility(page), 'visible');
  } finally { await context.close(); }
});

test('a failed app bundle releases the gate and exposes the static portfolio', async () => {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.route('**/assets/*.js', route => route.abort());
    await page.goto(origin);
    assert.equal(await contentVisibility(page), 'visible');
    assert.equal(await page.locator('html[data-intro-pending]').count(), 0);
  } finally { await context.close(); }
});

test('a background arrival waits for the tab to become visible before starting', async () => {
  const context = await browser.newContext();
  await context.addInitScript(() => {
    window.testTabHidden = true;
    Object.defineProperty(document, 'hidden', { get: () => window.testTabHidden });
  });
  try {
    const page = await context.newPage();
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3400);
    assert.equal(await contentVisibility(page), 'hidden', 'a background arrival must not consume the intro before it is seen');
    await page.evaluate(() => { window.testTabHidden = false; document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForSelector('.portfolio-intro');
    assert.equal(await page.locator('.portfolio-intro').getAttribute('data-phase'), 'name');
    await page.waitForSelector('.portfolio-intro', { state: 'detached' });
    assert.equal(await contentVisibility(page), 'visible');
  } finally { await context.close(); }
});

for (const width of [390, 1440]) {
  test(`koi swim in from the edges at ${width}px without appearing over the copy`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    try {
      await page.addInitScript(() => {
        const observer = new MutationObserver(() => {
          const pond = document.querySelector('.portfolio-pond[data-ready=true]');
          if (!pond) return;
          observer.disconnect();
          window.entryPositions = Array.from(pond.querySelectorAll('.pond-swimmer'), node => {
            const rect = node.getBoundingClientRect();
            return rect.left + rect.width / 2;
          });
        });
        observer.observe(document, { subtree: true, attributes: true, attributeFilter: ['data-ready'] });
      });
      await page.goto(origin, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.portfolio-intro');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => window.entryPositions);
      const positions = await page.evaluate(() => window.entryPositions);
      assert.equal(positions.length, 3);
      assert.ok(positions.some(x => x < 0) && positions.some(x => x > width), JSON.stringify(positions));
      await page.waitForFunction(() => {
        const first = document.querySelector('.pond-swimmer');
        const rect = first.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        return x > 40 && x < innerWidth - 40 && Number(getComputedStyle(first).opacity) > .5;
      }, null, { timeout: 5000 });
    } finally {
      await page.close();
    }
  });
}

test('two koi race for a tap and only the first to the crumbs grows', async () => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 900 }, hasTouch: true, reducedMotion: 'reduce',
  });
  try {
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.portfolio-pond[data-ready=true]');
    const target = { x: 195, y: 452 };
    const hasCrumbs = ({ x, y }) => {
      const water = document.querySelector('.pond-water');
      const pixels = water.getContext('2d').getImageData(x - 18, y - 18, 36, 36).data;
      // Look for warm flakes on the water, ignoring grey dots and ripples.
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] - pixels[i + 2] > 70 && pixels[i + 3] > 120) return true;
      }
      return false;
    };
    await page.touchscreen.tap(target.x, target.y);
    assert.equal(await page.evaluate(hasCrumbs, target), false, 'reduced motion keeps the water still');
    const swimmers = () => page.locator('.pond-swimmer').evaluateAll((nodes, point) =>
      nodes.map(node => {
        const pose = new DOMMatrix(getComputedStyle(node).transform);
        return {
          size: Math.hypot(pose.a, pose.b),
          distance: Math.hypot(pose.e - point.x, pose.f - point.y),
        };
      }), target);
    const start = await swimmers();
    assert.equal(new Set(start.map(f => f.size.toFixed(2))).size, 3);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.touchscreen.tap(target.x, target.y);
    await page.waitForFunction(hasCrumbs, target, { timeout: 1500 });
    await page.waitForFunction(({ x, y }) =>
      [...document.querySelectorAll('.pond-swimmer')].some(node => {
        const rect = node.getBoundingClientRect();
        return Math.hypot(rect.left + rect.width / 2 - x, rect.top + rect.height / 2 - y) < 14;
      }), target, { timeout: 5000 });
    const finish = await swimmers();
    assert.equal(finish.filter((f, i) => f.distance < start[i].distance * .75).length, 2);
    await page.waitForTimeout(600);
    assert.equal(await page.evaluate(hasCrumbs, target), false, 'the koi ate the flakes');
    const after = await swimmers();
    const grew = after.map((f, i) => f.size / start[i].size > 1.05);
    assert.equal(grew.filter(Boolean).length, 1);
    assert.ok(finish[grew.indexOf(true)].distance < 20, 'winner reached the food');
  } finally {
    await page.close();
  }
});

test('a koi stops growing after five meals', async () => {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce',
  });
  try {
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.portfolio-pond[data-ready=true]');
    const koi = page.locator('.pond-swimmer').first();
    const pose = () => koi.evaluate(node => {
      const m = new DOMMatrix(getComputedStyle(node).transform);
      return { x: m.e, y: m.f, size: Math.hypot(m.a, m.b) };
    });
    const start = await pose();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    // Feed at the mouth while this fish is still in the open margin.
    for (let meal = 1; meal <= 6; meal++) {
      const { x, y } = await pose();
      await page.mouse.click(x, y);
      if (meal <= 5) {
        await page.waitForFunction(minimum => {
          const m = new DOMMatrix(getComputedStyle(document.querySelector('.pond-swimmer')).transform);
          return Math.hypot(m.a, m.b) >= minimum;
        }, start.size * (1 + meal * .08 - .04), { timeout: 2000 });
      }
    }
    await page.waitForTimeout(900);
    assert.ok(Math.abs((await pose()).size / start.size - 1.4) < .01);
  } finally {
    await page.close();
  }
});
