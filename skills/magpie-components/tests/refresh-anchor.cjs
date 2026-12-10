const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

async function visible(view, exclude = []) {
  return view.evaluate((el, skip) => {
    const top = el.getBoundingClientRect().top + el.clientTop;
    const bottom = top + el.clientHeight;
    return Array.from(el.querySelectorAll('[data-row]')).flatMap(row => {
      const { top: y, bottom: end } = row.getBoundingClientRect();
      return end > top && y < bottom && !skip.includes(row.dataset.row)
        ? [{ id: row.dataset.row, y: y - top }] : [];
    });
  }, exclude);
}

async function settle(view) {
  // WebKit may consume a real wheel over several frames rather than in one jump.
  await view.evaluate(el => new Promise((done, reject) => {
    const started = performance.now();
    let previous = el.scrollTop;
    let unchangedFrames = 0;
    function frame(now) {
      const y = el.scrollTop;
      unchangedFrames = y === previous ? unchangedFrames + 1 : 0;
      previous = y;
      if (unchangedFrames >= 8) return done();
      if (now - started > 1800) return reject(new Error('wheel did not settle'));
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }));
}

async function unchanged(view, before, label) {
  const [first] = await visible(view);
  assert.ok(first && first.id === before.id && Math.abs(first.y - before.y) <= 2,
    label + ': expected ' + JSON.stringify(before) + ' but saw ' + JSON.stringify(first));
}

(async () => {
  for (const engine of (process.argv.length > 2 ? process.argv.slice(2) : ['chromium'])) {
    const type = { chromium, webkit }[engine];
    if (!type) throw new Error('Expected chromium or webkit');
    const browser = await type.launch({ executablePath: engine === 'chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined });
    try {
      for (const width of [320, 900]) {
        const page = await browser.newPage({ viewport: { width, height: 680 } });
        page.setDefaultTimeout(4000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(pathToFileURL(resolve(process.env.REFRESH_ANCHOR_FIXTURE ||
          join(__dirname, '../examples/refresh-anchor.html'))).href);
        const view = page.getByRole('region', { name: 'Activity log' });
        const stage = page.getByRole('button', { name: 'Stage incoming events' });
        const apply = page.getByRole('button', { name: 'Apply update' });
        await view.evaluate(el => { el.scrollTop = 440; });
        await stage.click();
        const [before] = await visible(view);
        const oldList = await page.locator('#event-list').elementHandle();
        await apply.click();
        assert.equal(await oldList.evaluate(el => el.isConnected), false, 'inner list genuinely replaced');
        await unchanged(view, before, 'stationary reader stays on the same row');

        await stage.click();
        const [whenStaged] = await visible(view);
        const bounds = await view.boundingBox();
        await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
        const beforeWheel = await view.evaluate(el => el.scrollTop);
        await page.mouse.wheel(0, 258);
        await page.waitForFunction(y => document.querySelector('#viewport').scrollTop > y + 220, beforeWheel);
        await settle(view);
        const [owned] = await visible(view);
        assert.notEqual(whenStaged.id, owned.id, 'real wheel establishes a new anchor');
        await apply.click();
        await unchanged(view, owned, 'commit uses current anchor, not the one staged earlier');
        const afterCommit = await view.evaluate(el => el.scrollTop);
        await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
        await page.mouse.wheel(0, 180);
        await page.waitForFunction(y => document.querySelector('#viewport').scrollTop > y + 145, afterCommit);
        // Check that no next-frame compensation rewrites the browser's wheel result.
        await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        assert.ok(await view.evaluate(el => el.scrollTop) > afterCommit + 145, 'wheel after commit retains its scroll');

        await settle(view);
        await page.getByLabel('Remove first visible event when staging').check();
        const [removed, fallback] = await visible(view);
        await stage.click();
        await apply.click();
        assert.equal(await view.locator('[data-row="' + removed.id + '"]').count(), 0);
        const survivor = (await visible(view)).find(row => row.id === fallback.id);
        assert.ok(survivor && Math.abs(survivor.y - fallback.y) <= 2, 'visible surviving neighbor keeps its offset');
        assert.deepEqual(errors, []);
        await page.close();
      }
      console.log('PASS ' + engine + ' ' + browser.version() + ': 320/900px, replaced DOM, latest wheel anchor, surviving neighbor');
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
