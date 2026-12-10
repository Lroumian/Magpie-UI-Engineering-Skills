const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

(async () => {
  const engines = process.argv.length > 2 ? process.argv.slice(2) : ['chromium'];
  const url = pathToFileURL(resolve(process.env.TOUCH_HELP_FIXTURE ||
    join(__dirname, '../examples/touch-help.html'))).href;
  for (const engine of engines) {
    const type = { chromium, webkit }[engine];
    if (!type) throw new Error('Expected chromium or webkit');
    const browser = await type.launch({
      executablePath: engine === 'chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined
    });
    try {
      const mobile = await browser.newContext({
        viewport: { width: 320, height: 520 }, isMobile: true, hasTouch: true,
        reducedMotion: 'reduce'
      });
      const page = await mobile.newPage();
      page.setDefaultTimeout(3000);
      await page.goto(url);
      const trigger = page.locator('summary');
      assert.equal(await page.locator('script').count(), 0, 'no authored script');
      const help = page.locator('details');
      const body = page.locator('#help-content');
      const field = page.getByRole('textbox', { name: 'Alert name' });
      const media = await page.evaluate(() => ({
        noHover: matchMedia('(hover: none)').matches, touchPoints: navigator.maxTouchPoints
      }));
      if (engine === 'chromium') assert.ok(media.noHover && media.touchPoints > 0);
      await trigger.evaluate(el => el.addEventListener('touchend',
        event => { el.dataset.trustedTouch = String(event.isTrusted); }, { once: true }));
      assert.equal(await body.isVisible(), false);
      const box = await trigger.boundingBox();
      assert.ok(box && box.height >= 44 && box.width >= 44, 'project hit-area goal is 44 CSS px');
      await field.fill('Keep my draft');
      await trigger.tap();
      assert.equal(await trigger.getAttribute('data-trusted-touch'), 'true', 'tap sends a browser touch event');
      assert.equal(await help.evaluate(el => el.open), true, 'touch opens help');
      assert.equal(await body.isVisible(), true);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true,
        'open help fits narrow viewport including unbroken text');
      await field.tap();
      assert.equal(await body.isVisible(), true, 'inline help stays open when another control is tapped');
      await trigger.tap();
      assert.equal(await body.isVisible(), false, 'second tap closes help');
      assert.equal(await field.inputValue(), 'Keep my draft');
      await mobile.close();

      const desktop = await browser.newContext({ javaScriptEnabled: false });
      const keys = await desktop.newPage();
      keys.setDefaultTimeout(3000);
      await keys.goto(url);
      const summary = keys.locator('summary');
      const panel = keys.locator('#help-content');
      const hasFocus = el => el.evaluate(node => node === document.activeElement);
      await keys.keyboard.press('Tab');
      assert.equal(await hasFocus(keys.getByRole('textbox', { name: 'Alert name' })), true);
      await keys.keyboard.press('Tab');
      assert.equal(await hasFocus(summary), true);
      await keys.keyboard.press('Space');
      assert.equal(await panel.isVisible(), true, 'Space opens');
      assert.equal(await hasFocus(summary), true, 'opening does not move focus');
      // WebKit may skip links in ordinary Tab order with its default platform preferences.
      const detailsLink = panel.getByRole('link');
      await detailsLink.focus();
      assert.equal(await hasFocus(detailsLink), true, 'open help exposes working link focus');
      await summary.focus();
      await keys.keyboard.press('Enter');
      assert.equal(await panel.isVisible(), false, 'Enter closes');
      await keys.keyboard.press('Tab');
      assert.equal(await hasFocus(keys.getByRole('button', { name: 'Save alert' })), true,
        'closed help link is not a keyboard destination');
      console.log('PASS ' + engine + ' ' + browser.version() + ': touch open/close, 320px, draft, keyboard, no authored JS; ' + JSON.stringify(media));
      await desktop.close();
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
