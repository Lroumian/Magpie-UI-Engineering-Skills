const assert = require('node:assert/strict');
const { resolve, join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');
const { expect } = require('playwright/test');

(async () => {
  const url = pathToFileURL(resolve(process.env.CLIENT_ALIAS_FIXTURE ||
    join(__dirname, '../examples/client-identity.html'))).href;
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['chromium']) {
    const launcher = { chromium, webkit }[name];
    if (!launcher) throw new Error('Expected chromium or webkit');
    const browser = await launcher.launch({ executablePath: name === 'chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined });
    try {
      for (const width of [320, 960]) {
        const page = await browser.newPage({ viewport: { width, height: 700 } });
        page.setDefaultTimeout(3500);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(url);
        const filter = page.getByRole('combobox', { name: 'Client filter' });
        const counts = page.locator('#usage-total');
        const form = page.locator('#alias-form');
        const alias = page.getByRole('textbox', { name: 'Display name' });
        const status = page.locator('#alias-status');
        const visibleIds = () => page.locator('#rows tr:not([hidden])').evaluateAll(
          els => els.map(el => el.dataset.client));
        const allIds = ['relay-desktop','relay-nightly','import-agent','unknown'];

        assert.deepEqual(await visibleIds(), allIds);
        assert.equal(await counts.textContent(), '2,159 requests shown');
        assert.equal(await form.isVisible(), false);
        await filter.selectOption('relay-nightly');
        assert.deepEqual(await visibleIds(), ['relay-nightly'], 'same-name clients must not share a filter bucket');
        assert.equal(await counts.textContent(), '642 requests shown');

        const old = await page.locator('[data-client="relay-nightly"]').elementHandle();
        await alias.fill('   ');
        await alias.press('Enter');
        assert.equal(await status.textContent(), 'Enter a display name.');
        assert.equal(await alias.getAttribute('aria-invalid'), 'true');
        assert.equal(await counts.textContent(), '642 requests shown');

        await alias.fill('  Night desk  ');
        await alias.press('Enter');
        assert.equal(await status.textContent(), 'Display name saved for this preview.');
        assert.equal(await alias.evaluate(el => el === document.activeElement), true, 'saving keeps the active editor');
        assert.equal(await filter.inputValue(), 'relay-nightly', 'changing labels must not change selection');
        assert.deepEqual(await visibleIds(), ['relay-nightly']);
        assert.equal(await counts.textContent(), '642 requests shown');
        await expect(page.getByRole('rowheader')).toHaveAccessibleName('Night desk Nightly · relay-nightly');
        assert.equal(await old.evaluate(el => el.isConnected && el.dataset.client === 'relay-nightly'), true);

        await filter.selectOption('relay-desktop');
        assert.equal(await counts.textContent(), '1,408 requests shown');
        assert.deepEqual(await visibleIds(), ['relay-desktop']);
        await expect(page.getByRole('rowheader')).toHaveAccessibleName('Relay Studio Desktop · relay-desktop');
        await alias.fill('Night desk');
        await alias.press('Enter');
        assert.equal(await counts.textContent(), '1,408 requests shown');
        assert.equal(await filter.inputValue(), 'relay-desktop');
        await filter.selectOption('relay-nightly');
        assert.deepEqual(await visibleIds(), ['relay-nightly'], 'a new alias collision still cannot combine clients');
        assert.equal(await counts.textContent(), '642 requests shown');
        await filter.selectOption('unknown');
        assert.deepEqual(await visibleIds(), ['unknown']);
        assert.equal(await counts.textContent(), '18 requests shown');
        assert.equal(await form.isVisible(), false, 'this demo does not treat unknown attribution as an editable identity');
        await filter.selectOption('');
        assert.deepEqual(await visibleIds(), allIds);
        assert.equal(await counts.textContent(), '2,159 requests shown', 'renaming twice does not change global counts');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
        assert.deepEqual(errors, []);
        await page.close();
      }
      console.log('PASS ' + name + ' ' + browser.version() + ': 320/960px, alias collisions, stable IDs/totals, invalid input, focus');
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
