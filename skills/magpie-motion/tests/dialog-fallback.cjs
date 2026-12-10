const assert = require('node:assert/strict');
const { resolve, join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { launchMotionBrowser } = require('./launch-browser.cjs');

const focused = el => el.evaluate(node => node === document.activeElement);

(async () => {
  const engine = process.env.MOTION_BROWSER || 'chromium';
  const browser = await launchMotionBrowser();
  const url = pathToFileURL(resolve(process.env.DIALOG_FALLBACK_FIXTURE ||
    join(__dirname, '../examples/disclosure-shell.html'))).href;
  try {
    for (const missing of ['waapi', 'finished', 'inert', 'dialog', 'combined']) {
      const page = await browser.newPage({ viewport: { width: 360, height: 620 }, reducedMotion: 'no-preference' });
      page.setDefaultTimeout(3500);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(mode => {
        const remove = (proto, key) => {
          if (!Reflect.deleteProperty(proto, key) || key in proto) throw new Error('fixture could not mask ' + key);
        };
        if (mode === 'waapi' || mode === 'combined') remove(Element.prototype, 'animate');
        // Observe attempted enhancement as well as animation objects left after a task.
        window.geometryCalls = 0;
        const animate = Element.prototype.animate;
        if (typeof animate === 'function') Element.prototype.animate = function (...args) {
          window.geometryCalls++;
          return animate.apply(this, args);
        };
        if (mode === 'finished') remove(Animation.prototype, 'finished');
        if (mode === 'inert' || mode === 'combined') remove(HTMLElement.prototype, 'inert');
        if (mode === 'dialog' || mode === 'combined') remove(HTMLDialogElement.prototype, 'showModal');
      }, missing);
      await page.goto(url);
      const isInline = missing === 'dialog' || missing === 'combined';
      const launcher = page.getByRole('button', { name: 'Edit retention' });
      const toggle = page.getByRole('button', { name: 'Advanced storage' });
      const form = page.locator('dialog, section#archive-editor');
      const options = page.locator('#options');
      const field = page.getByRole('checkbox', { name: 'Keep detailed history' });
      await launcher.press('Enter');
      assert.deepEqual(errors, [], missing + ': opening is free of runtime errors');
      assert.equal(await form.isVisible(), true, missing + ': editor opens');
      assert.equal(await focused(toggle), true, missing + ': editor starts at its existing first target');
      assert.equal(await page.getByRole('dialog', { name: 'Archive retention' }).count(), isInline ? 0 : 1);
      if (isInline) {
        assert.equal(await launcher.getAttribute('aria-expanded'), 'true');
        await launcher.focus();
        assert.equal(await focused(launcher), true, 'inline mode does not trap focus or disable the page');
      } else {
        await launcher.focus();
        assert.equal(await focused(launcher), false, 'native mode makes background content inert');
      }

      await toggle.press('Enter');
      assert.equal(await options.isVisible(), true, missing + ': disclosed fields appear without animation');
      assert.equal(await page.evaluate(() => window.geometryCalls), 0, missing + ': no animation attempted');
      assert.equal(await form.evaluate(el => el.getAnimations({ subtree: true }).length), 0, missing + ': no residual animation');
      await field.focus();
      await page.keyboard.press('Space');
      assert.equal(await field.isChecked(), true);
      // Invoke the independent toggle without first taking focus from the checkbox.
      await toggle.evaluate(n => n.click());
      assert.equal(await options.isVisible(), false, missing + ': closing hides content immediately');
      assert.equal(await focused(toggle), true, missing + ': collapsing returns focus from a hidden field');
      await page.keyboard.press('Tab');
      const done = page.getByRole('button', { name: 'Done' });
      assert.equal(await focused(done), true, missing + ': hidden fields are skipped by real Tab');
      if (isInline) await done.press('Enter');
      else await page.keyboard.press('Escape');
      assert.equal(await form.isVisible(), false, missing + ': editor closes');
      assert.equal(await focused(launcher), true, missing + ': closing restores opener focus');
      if (isInline) assert.equal(await launcher.getAttribute('aria-expanded'), 'false');
      await launcher.press('Enter');
      await toggle.press('Enter');
      assert.equal(await field.isChecked(), true, missing + ': reopening retains control and in-memory edit');
      assert.equal(await page.locator('#options').count(), 1, 'only one copy of the editable controls');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
      assert.deepEqual(errors, [], missing + ': all operations are free of runtime errors');
      await page.close();
    }
    console.log('PASS ' + engine + ' ' + browser.version() + ': five API masks, no animation, native/inline keyboard, focus, retained values');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
