const assert = require('node:assert/strict');
const { resolve, join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');
const { expect } = require('playwright/test');

const box = entry => entry.evaluate(el => {
  const r = el.getBoundingClientRect();
  return [r.x, r.y, r.width, r.height].map(n => +n.toFixed(2));
});
const panels = [320, 960].flatMap(width => ['light', 'dark'].map(theme => [width, theme]));

(async () => {
  const url = pathToFileURL(resolve(process.env.CLIENT_IDENTITY_FIXTURE ||
    join(__dirname, '../examples/client-identity.html'))).href;
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['chromium']) {
    const launcher = { chromium, webkit }[name];
    if (!launcher) throw new Error('Expected chromium or webkit');
    const browser = await launcher.launch({ executablePath: name === 'chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined });
    try {
      for (const [width, colorScheme] of panels) {
        const page = await browser.newPage({ viewport: { width, height: 700 }, colorScheme });
        page.setDefaultTimeout(3500);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(url);
        const table = page.getByRole('table', { name: 'Usage by client' });
        const desktop = table.locator('[data-client="relay-desktop"]');
        const worker = table.locator('[data-client="relay-nightly"]');
        const fallback = table.locator('[data-client="unknown"]');
        const badge = desktop.locator('.avatar');
        const label = desktop.getByRole('rowheader');
        const change = page.getByRole('button', { name: 'Simulate icon failure' });
        await expect(label).toHaveAccessibleName('Relay Studio Desktop · relay-desktop');
        await expect(worker.getByRole('rowheader')).toHaveAccessibleName('Relay Studio Nightly · relay-nightly');
        await expect(fallback.getByRole('rowheader')).toHaveAccessibleName('Unknown client Identity unavailable');
        const mixed = table.locator('[data-client="import-agent"]');
        await expect(mixed.getByRole('rowheader')).toHaveAccessibleName('数据导入助手 workspace.stream-import.production_default');
        assert.equal(await mixed.locator('.client-name').getAttribute('lang'), 'zh-Hans');
        assert.equal(await table.getByRole('img').count(), 0, 'decorative icons do not add accessible names');
        assert.equal(await fallback.locator('img').count(), 0, 'missing icon is not requested');
        const current = badge.locator('img');
        await page.waitForFunction(() => document.querySelector('[data-client="relay-desktop"] img')?.naturalWidth > 0);
        const ref = await current.elementHandle();
        const avatarBefore = await box(badge);
        const labelBefore = await box(desktop.locator('.identity-text'));
        const rowBefore = await box(desktop);
        await page.evaluate(() => {
          document.addEventListener('error', event => {
            if (event.isTrusted && event.target.closest?.('[data-client="relay-desktop"]')) {
              window.realIconFailure = true;
            }
          }, true);
        });
        await change.press('Enter');
        await page.waitForFunction(() => window.realIconFailure === true);
        assert.equal(await current.count(), 0, 'failed bitmap is removed; fallback stays');
        assert.equal(await badge.locator('.monogram').isVisible(), true);
        assert.equal(await badge.locator('.monogram').textContent(), 'RS');
        assert.deepEqual(await box(badge), avatarBefore, 'icon slot never resizes');
        assert.deepEqual(await box(desktop.locator('.identity-text')), labelBefore, 'name and key do not move');
        assert.deepEqual(await box(desktop), rowBefore, 'row geometry survives an image failure');
        await expect(label).toHaveAccessibleName('Relay Studio Desktop · relay-desktop');
        assert.equal(await change.evaluate(el => el === document.activeElement), true, 'control retains keyboard focus');
        await change.press('Enter');
        await page.waitForFunction(() => document.querySelector('[data-client="relay-desktop"] img')?.naturalWidth > 0);
        // A previously superseded node receives a synthetic late error.
        await ref.evaluate(el => el.dispatchEvent(new Event('error')));
        assert.equal(await current.count(), 1, 'old image error cannot damage the new image');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true,
          'including a long untranslated client key');
        const ratios = await desktop.evaluate(row => {
          const color = val => val.match(/[\d.]+/g).slice(0, 3).map(Number);
          const value = rgb => rgb.map(n => {
            const s = n / 255;
            return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
          }).reduce((acc, n, i) => acc + n * [.2126, .7152, .0722][i], 0);
          const bg = value(color(getComputedStyle(row.closest('.board')).backgroundColor));
          return ['.client-name', '.client-key'].map(sel => {
            const fg = value(color(getComputedStyle(row.querySelector(sel)).color));
            return (Math.max(fg, bg) + .05) / (Math.min(fg, bg) + .05);
          });
        });
        assert.ok(ratios.every(n => n >= 4.5), 'client name and key must remain legible: ' + JSON.stringify(ratios));
        assert.deepEqual(errors, []);
        console.log('PASS ' + name + ' ' + browser.version() + ' ' + width + '/' + colorScheme +
          ': names, fixed icon/row geometry, real image failure, stale event; label contrasts ' +
          ratios.map(n => n.toFixed(2)).join('/'));
        await page.close();
      }
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
