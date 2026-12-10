const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

// Sample visible hit points, checking actual scroll ownership, not only rectangles.
async function wheelPoint(scroller) {
  return scroller.evaluate(target => {
    const r = target.getBoundingClientRect();
    const left = Math.max(r.left + target.clientLeft, 0);
    const top = Math.max(r.top + target.clientTop, 0);
    const right = Math.min(r.left + target.clientLeft + target.clientWidth, innerWidth);
    const bottom = Math.min(r.top + target.clientTop + target.clientHeight, innerHeight);
    const canScroll = el => el.scrollHeight > el.clientHeight &&
      ['auto', 'scroll'].includes(getComputedStyle(el).overflowY);
    for (const fy of [.5, .2, .8, .08, .93]) for (const fx of [.5, .2, .05, .8, .95]) {
      const x = Math.round(left + (right - left) * fx);
      const y = Math.round(top + (bottom - top) * fy);
      let hit = document.elementFromPoint(x, y);
      if (!target.contains(hit)) continue;
      while (hit && !canScroll(hit)) hit = hit.parentElement;
      if (hit === target) return { x, y };
    }
    return null; // Layout may occlude a scrollport; do not blindly wheel elsewhere.
  });
}

async function setup(browser, url, width) {
  const page = await browser.newPage({ viewport: { width, height: 700 } });
  page.setDefaultTimeout(4000);
  await page.goto(url);
  await page.evaluate(() => {
    window.lastRealWheel = null;
    document.addEventListener('wheel', event => {
      if (event.isTrusted) window.lastRealWheel = event.target.closest('#preview,#workspace')?.id;
    }, { passive: true, capture: true });
  });
  return { page,
    outer: page.getByRole('region', { name: 'Incident workspace' }),
    inner: page.getByRole('region', { name: 'Trace preview' }) };
}
const scrollTop = el => el.evaluate(node => node.scrollTop);
const frames = page => page.evaluate(() => new Promise(done => {
  let count = 0;
  function tick() { if (++count === 10) done(); else requestAnimationFrame(tick); }
  requestAnimationFrame(tick);
}));

async function wheel(page, point, expected) {
  assert.ok(point, 'a visible and unoccluded wheel target exists for ' + expected);
  await page.evaluate(() => { window.lastRealWheel = null; });
  await page.mouse.move(point.x, point.y);
  await page.mouse.wheel(0, 170);
  await page.waitForFunction(() => window.lastRealWheel !== null);
  const received = await page.evaluate(() => ({
    receiver: window.lastRealWheel, outer: document.querySelector('#workspace').scrollTop,
    inner: document.querySelector('#preview').scrollTop
  }));
  assert.ok(expected === received.receiver || (expected === 'preview' && received.receiver === 'workspace'),
    JSON.stringify({ point, expected, received }));
  return received.receiver;
}

(async () => {
  const url = pathToFileURL(resolve(process.env.NESTED_SCROLL_FIXTURE ||
    join(__dirname, '../examples/nested-scroll.html'))).href;
  for (const engine of (process.argv.length > 2 ? process.argv.slice(2) : ['chromium'])) {
    const type = { chromium, webkit }[engine];
    if (!type) throw new Error('Expected chromium or webkit');
    const browser = await type.launch({ executablePath: engine === 'chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined });
    try {
      for (const width of [360, 960]) {
        let { page, outer, inner } = await setup(browser, url, width);
        const r = await outer.boundingBox();
        assert.equal(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('#preview')?.id,
          { x: r.x + r.width / 2, y: r.y + r.height / 2 }), 'preview', 'outer midpoint is really owned by the inner region');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
        assert.equal(await wheel(page, await wheelPoint(inner), 'preview'), 'preview');
        await page.waitForFunction(() => document.querySelector('#preview').scrollTop > 40);
        assert.equal(await scrollTop(outer), 0, 'outer does not move when the preview still has room');
        await page.close();

        // A fresh page per edge case avoids carrying wheel momentum/latching between gestures.
        for (const mode of ['contain', 'auto']) {
          ({ page, outer, inner } = await setup(browser, url, width));
          if (mode === 'auto') await page.getByLabel('Keep preview scrolling inside its panel').uncheck();
          await inner.evaluate(el => { el.scrollTop = el.scrollHeight; });
          await frames(page);
          const innerEnd = await scrollTop(inner);
          await wheel(page, await wheelPoint(inner), 'preview');
          if (mode === 'contain') {
            await frames(page);
            assert.equal(await scrollTop(outer), 0, 'contained preview does not chain at the edge');
          } else {
            await page.waitForFunction(() => document.querySelector('#workspace').scrollTop > 40);
          }
          assert.equal(await scrollTop(inner), innerEnd, 'preview is still at its edge');
          await page.close();
        }

        ({ page, outer, inner } = await setup(browser, url, width));
        assert.equal(await wheel(page, await wheelPoint(outer), 'workspace'), 'workspace');
        await page.waitForFunction(() => document.querySelector('#workspace').scrollTop > 40);
        assert.equal(await scrollTop(inner), 0, 'a correctly targeted outer wheel does not move the preview');
        await page.close();

        ({ page, outer, inner } = await setup(browser, url, width));
        await outer.focus();
        await page.keyboard.press('Tab');
        assert.equal(await inner.evaluate(el => document.activeElement === el), true, 'preview can be reached by Tab');
        await page.keyboard.press('Shift+Tab');
        assert.equal(await outer.evaluate(el => document.activeElement === el), true, 'keyboard can leave the preview');
        await page.close();
      }
      console.log('PASS ' + engine + ' ' + browser.version() + ': 360/960px, nearest wheel target, edge containment/chaining, independent keyboard focus');
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
