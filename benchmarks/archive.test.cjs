const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { join } = require('node:path');
const { chromium, webkit } = require('playwright');

const origin = 'http://archive-benchmark.invalid';
const defer = () => Promise.withResolvers();

(async () => {
  const html = await fs.readFile(process.env.ARCHIVE_FIXTURE ||
    join(__dirname, '../skills/magpie-ui-review/examples/work-archive.html'), 'utf8');
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['chromium']) {
    const engine = { chromium, webkit }[name];
    if (!engine) throw new Error('Expected chromium or webkit');
    const browser = await engine.launch({ executablePath: name === 'chromium' ?
      (process.env.CHROMIUM_EXECUTABLE || process.env.CHROMIUM_PATH) : undefined });
    try {
      for (const width of [320,960]) {
        const page = await browser.newPage({ viewport: { width, height: 660 }, serviceWorkers: 'block' });
        page.setDefaultTimeout(3500);
        const errors = [], writes = [];
        const first = defer();
        let rejecting = true;
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', async route => {
          const req = route.request();
          if (req.url() === origin + '/' && req.method() === 'GET') return route.fulfill({ contentType: 'text/html', body: html });
          if (req.url() !== origin + '/archive' || req.method() !== 'POST') return route.abort();
          writes.push(req.postDataJSON());
          const status = rejecting ? await first.promise : 200;
          await route.fulfill({ status, json: { ok: status === 200 } });
        });
        await page.goto(origin + '/');
        const a = page.getByRole('button', { name: 'Archive Review access requests', includeHidden: true });
        const b = page.getByRole('button', { name: 'Archive Verify monthly export' });
        const dialog = page.getByRole('dialog');
        const cancel = dialog.getByRole('button', { name: 'Cancel' });
        const confirm = dialog.getByRole('button', { name: 'Archive item' });
        const status = page.locator('#dialog-report');
        const focus = async (thing, note) => {
          const ok = await thing.evaluate(el => el === document.activeElement);
          assert.equal(ok, true, note);
        };
        const fit = async () => {
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no sideways page scroll');
          assert.equal(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true, 'modal content fits');
        };
        await page.keyboard.press('Tab');
        await focus(a,'first row focus');
        await page.keyboard.press('Enter');
        assert.equal(await page.getByRole('dialog', { name: 'Archive Review access requests?' }).isVisible(), true);
        await focus(cancel,'safe action receives initial modal focus');
        await fit();
        await page.keyboard.press('Escape');
        await focus(a,'escape returns to launcher');
        await page.keyboard.press('Enter');
        await page.keyboard.press('Enter');
        await focus(a,'cancel returns to launcher');
        assert.deepEqual(writes, [], 'cancellation must not write');

        await page.keyboard.press('Enter');
        await page.keyboard.press('Tab');
        await focus(confirm,'confirmation is reachable by Tab');
        const requestSeen = page.waitForRequest(req => req.url() === origin + '/archive' && req.method() === 'POST');
        await page.keyboard.press('Enter');
        await requestSeen;
        assert.match(await status.textContent(), /Archiving…/);
        await page.keyboard.press('Enter');
        await page.keyboard.press('Escape');
        assert.equal(await dialog.isVisible(), true, 'pending write cannot be dismissed');
        assert.equal(await a.isVisible(), true, 'pending write cannot remove the row');
        first.resolve(503);
        await page.getByText(/Could not archive/).waitFor({state:'visible'});
        assert.deepEqual(writes, [{id:'access'}], 'pending duplicate must not send another write');
        rejecting = false;
        assert.equal(await a.isVisible(), true, 'failed write cannot remove the row');
        await focus(confirm,'failed write retains retry focus');
        await page.keyboard.press('Enter');
        await a.waitFor({ state: 'detached' });
        assert.equal(await dialog.count(), 0);
        await focus(b,'after removal focus must land on the next item');
        assert.match(await page.locator('#report').textContent(), /archived/i);

        await page.keyboard.press('Enter');
        await focus(cancel,'safe action receives focus on the next modal');
        await page.keyboard.press('Tab');
        await page.keyboard.press('Enter');
        const empty = page.getByRole('heading', {name:'All caught up'});
        await empty.waitFor({state:'visible'});
        await focus(empty,'after the last removal focus must land on the empty-state heading');
        assert.deepEqual(writes, [{id:'access'},{id:'access'},{id:'export'}]);
        assert.deepEqual(errors, []);
        await page.close();
        console.log(name, browser.version(), width, 'cancel, pending dedupe, rejection, retry, next/empty focus');
      }
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
