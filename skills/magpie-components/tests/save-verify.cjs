const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

(async () => {
  const url = pathToFileURL(resolve(process.env.SAVE_VERIFY_FIXTURE ||
    join(__dirname, '../examples/save-verify.html'))).href;
  for (const engine of (process.argv.length > 2 ? process.argv.slice(2) : ['chromium'])) {
    const type = { chromium, webkit }[engine];
    if (!type) throw new Error('Expected chromium or webkit');
    const browser = await type.launch({ executablePath: engine === 'chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined });
    try {
      for (const width of [320, 960]) {
        const page = await browser.newPage({ viewport: { width, height: 700 } });
        page.setDefaultTimeout(4000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const start = new Date('2025-01-01T00:00:00Z');
        await page.clock.install({ time: start });
        await page.clock.pauseAt(new Date(start.getTime() + 1000));
        await page.goto(url);
        const label = page.getByRole('textbox', { name: 'Destination name' });
        const simulated = page.getByRole('combobox', { name: 'Simulated connection' });
        const rejectSave = page.getByRole('checkbox', { name: 'Reject storage write' });
        const receipt = page.locator('#receipt');
        const connection = page.locator('#connection');
        const draft = page.locator('#draft-state');
        const note = page.getByRole('status');
        const save = page.getByRole('button', { name: 'Save settings' });
        const retry = page.getByRole('button', { name: 'Check saved connection' });
        const step = ms => page.clock.runFor(ms);
        assert.equal(await receipt.textContent(), 'Nothing saved');
        assert.equal(await retry.getAttribute('aria-disabled'), 'true');

        await label.fill('Nightly archive');
        await label.press('Enter');
        await label.press('Enter');
        assert.equal(await save.getAttribute('aria-disabled'), 'true', 'repeat submit is blocked');
        await step(65);
        assert.equal(await receipt.textContent(), 'Saved: Nightly archive · r1');
        assert.equal(await connection.textContent(), 'Checking Nightly archive…');
        await step(580);
        assert.equal(await receipt.textContent(), 'Saved: Nightly archive · r1', 'timeout must not falsify the save receipt');
        assert.equal(await connection.textContent(), 'Could not verify Nightly archive');
        assert.match(await note.textContent(), /Saved, but.*timed out/);
        assert.equal(await retry.getAttribute('aria-disabled'), 'false');

        await label.fill('Unsubmitted replacement');
        await simulated.selectOption('reachable');
        await retry.press('Enter');
        await step(160);
        assert.equal(await connection.textContent(), 'Verified: Nightly archive', 'check targets saved revision, not current draft');
        assert.equal(await receipt.textContent(), 'Saved: Nightly archive · r1', 'recheck does not write');
        assert.equal(await label.inputValue(), 'Unsubmitted replacement');
        assert.equal(await draft.textContent(), 'Unsaved changes');

        await rejectSave.focus();
        await page.keyboard.press('Space');
        await simulated.selectOption('timeout');
        await label.press('Enter');
        await step(645);
        assert.match(await note.textContent(), /Could not save/);
        assert.equal(await draft.textContent(), 'Save rejected; changes were not applied');
        assert.equal(await receipt.textContent(), 'Saved: Nightly archive · r1');
        assert.equal(await connection.textContent(), 'Verified: Nightly archive');
        assert.equal(await label.evaluate(el => el === document.activeElement), true);

        await rejectSave.focus();
        await page.keyboard.press('Space');
        await label.fill('Slower revision');
        await simulated.selectOption('timeout');
        await label.press('Enter');
        await step(65);
        assert.equal(await connection.textContent(), 'Checking Slower revision…');
        await label.fill('Current revision');
        await simulated.selectOption('reachable');
        await label.press('Enter');
        await step(225);
        assert.equal(await receipt.textContent(), 'Saved: Current revision · r3');
        assert.equal(await connection.textContent(), 'Verified: Current revision');
        await step(560);
        assert.equal(await connection.textContent(), 'Verified: Current revision', 'late old result must not overwrite the current check');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
        assert.deepEqual(errors, []);
        await page.close();
      }
      console.log('PASS ' + engine + ' ' + browser.version() + ': 320/960px, saved-but-unverified, retry saved snapshot, rejected write, stale probe, focus');
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
