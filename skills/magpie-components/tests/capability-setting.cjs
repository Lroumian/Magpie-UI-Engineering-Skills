const assert = require('node:assert/strict');
const { resolve, join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

(async () => {
  const url = pathToFileURL(resolve(process.env.CAPABILITY_SETTING_FIXTURE ||
    join(__dirname, '../examples/capability-setting.html'))).href;
  for (const engine of (process.argv.length > 2 ? process.argv.slice(2) : ['chromium'])) {
    const type = { chromium, webkit }[engine];
    if (!type) throw new Error('Expected chromium or webkit');
    const browser = await type.launch({ executablePath: engine === 'chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined });
    try {
      for (const width of [320, 960]) {
        const page = await browser.newPage({ viewport: { width, height: 650 } });
        page.setDefaultTimeout(4000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(url);
        const profile = page.getByRole('combobox', { name: 'Archive profile' });
        const mode = page.getByRole('combobox', { name: 'Detailed metadata' });
        const verify = page.getByRole('checkbox', { name: 'Verify checksum' });
        const save = page.getByRole('button', { name: 'Save changes' });
        const status = page.getByRole('status');
        const json = async () => JSON.parse(await page.locator('#payload').textContent());
        const focus = async target => assert.equal(await target.evaluate(el => el === document.activeElement), true);
        await page.keyboard.press('Tab');
        await focus(profile);
        await page.keyboard.press('Tab');
        await page.keyboard.press('Enter');
        await page.keyboard.press('Tab');
        await focus(mode);
        assert.equal(await mode.inputValue(), 'inherit');
        await save.press('Enter');
        assert.equal(Object.hasOwn(await json(), 'detailedMetadata'), false, 'initial inheritance is not false or reset');

        await mode.selectOption('off');
        await save.press('Enter');
        assert.deepEqual(await json(), { detailedMetadata: false }, 'explicit off must serialize false');
        await focus(save);
        assert.equal(await status.textContent(), 'Saved · Off for this profile');
        await verify.focus();
        await page.keyboard.press('Space');
        await save.press('Enter');
        assert.deepEqual(await json(), { verifyChecksum: false }, 'independent edits must not erase the existing override');
        assert.equal(await status.textContent(), 'Saved · Off for this profile');

        await mode.selectOption('on');
        await save.press('Enter');
        assert.deepEqual(await json(), { detailedMetadata: true });
        await mode.selectOption('inherit');
        await save.press('Enter');
        assert.deepEqual(await json(), { detailedMetadata: null }, 'reset requires its own operation');
        await save.press('Enter');
        assert.deepEqual(await json(), {}, 'reset is not repeated once the override has been cleared');

        await mode.selectOption('off');
        await profile.focus();
        await profile.selectOption('legacy');
        assert.equal(await mode.count(), 0, 'unsupported control is absent from the accessibility tree');
        await focus(profile);
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        await focus(verify);
        await page.keyboard.press('Space');
        await save.press('Enter');
        assert.deepEqual(await json(), { verifyChecksum: false }, 'stale legacy override must not leak');
        assert.equal(await status.textContent(), 'Saved · Not supported by this profile');
        await profile.selectOption('standard');
        assert.equal(await mode.inputValue(), 'off', 'unsupported profile does not erase open supported draft');
        assert.equal(await verify.isChecked(), false);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        assert.deepEqual(errors, []);
        console.log(engine, browser.version(), width, 'keyboard order, omission, false, true, reset, unsupported stale value, sibling patch, preserved draft');
        await page.close();
      }
    } finally {
      await browser.close();
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
