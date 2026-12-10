const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

(async () => {
  const fixture = process.env.COPY_RECOVERY_FIXTURE || join(__dirname, '../examples/copy-recovery.html');
  const url = pathToFileURL(resolve(fixture)).href;
  for (const name of (process.argv.length > 2 ? process.argv.slice(2) : ['chromium'])) {
    const engine = { chromium, webkit }[name];
    if (!engine) throw new Error('Expected chromium or webkit');
    const browser = await engine.launch({ executablePath: name === 'chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined });
    try {
      for (const width of [320, 960]) {
        const page = await browser.newPage({ viewport: { width, height: 720 } });
        page.setDefaultTimeout(4000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.addInitScript(() => {
          window.__writes = [];
          window.__installClipboard = () => Object.defineProperty(navigator, 'clipboard', { configurable: true,
            value: { writeText: ref => {
              window.__writes.push(ref);
              return new Promise((resolve, reject) => {
                window.__settle = ok => ok ? resolve() : reject(new DOMException('Blocked', 'NotAllowedError'));
              });
            } },
          });
          window.__installClipboard();
        });
        await page.goto(url);
        const copy = page.getByRole('button', { name: 'Copy reference' });
        const next = page.getByRole('button', { name: 'Change reference' });
        const ref = page.getByRole('textbox', { name: 'Reference for manual copying' });
        const status = page.getByRole('status');
        const focused = async el => assert.equal(await el.evaluate(node => node === document.activeElement), true);
        const writes = () => page.evaluate(() => window.__writes);
        const readStatus = () => status.textContent();
        const settle = async ok => page.evaluate(async state => { window.__settle(state); await Promise.resolve(); }, ok);
        assert.deepEqual(await writes(), [], 'no clipboard mutation at page load');
        await page.keyboard.press('Tab');
        await focused(copy);
        await page.keyboard.press('Enter');
        await page.keyboard.press('Enter');
        assert.deepEqual(await writes(), ['AR-2048'], 'pending copy rejects repeats');
        assert.equal(await readStatus(), 'Copying…', 'success cannot precede clipboard confirmation');
        await settle(false);
        assert.match(await readStatus(), /Copy was blocked/);
        await focused(copy);
        await page.keyboard.press('Tab');
        await focused(ref);
        assert.equal(await ref.inputValue(), 'AR-2048');
        assert.equal(await ref.getAttribute('readonly'), '');
        await page.keyboard.press('Home');
        await page.keyboard.press('Shift+End');
        const selection = await ref.evaluate(input => input.value.slice(input.selectionStart, input.selectionEnd));
        assert.equal(selection, 'AR-2048', 'reference can be selected without a pointer');

        await copy.press('Enter');
        await next.press('Enter');
        assert.equal(await ref.inputValue(), 'AR-2049');
        await copy.press('Enter');
        assert.equal((await writes()).length, 2, 'old write must settle before a new write starts');
        await settle(true);
        assert.equal(await readStatus(), 'Reference changed. Copy the new reference when ready.', 'late success must not claim the new value');
        await copy.press('Enter');
        await settle(true);
        assert.equal(await readStatus(), 'Copied AR-2049.');
        assert.deepEqual(await writes(), ['AR-2048', 'AR-2048', 'AR-2049']);
        await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }));
        await copy.press('Enter');
        assert.match(await readStatus(), /Automatic copy is unavailable/);
        assert.equal(await ref.inputValue(), 'AR-2049');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        assert.deepEqual(errors, []);
        console.log(name, browser.version(), width, 'missing/rejected/successful API, manual keyboard selection, stale result and pending duplicate');
        await page.close();
      }
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
