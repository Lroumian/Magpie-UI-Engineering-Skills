const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

(async () => {
  const fixture = process.env.POLICY_CUES_FIXTURE || join(__dirname, '../../magpie-layout/examples/policy-preview.html');
  const url = pathToFileURL(resolve(fixture)).href;
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['chromium']) {
    const engine = { chromium, webkit }[name];
    if (!engine) throw new Error('Expected chromium or webkit');
    const browser = await engine.launch({ executablePath: name === 'chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined });
    try {
      for (const width of [320,960]) {
        const page = await browser.newPage({ viewport: { width, height: 820 }, reducedMotion: 'no-preference' });
        page.setDefaultTimeout(4000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(url);
        await page.evaluate(() => {
          window.__cues = [];
          window.__preference = matchMedia('(prefers-reduced-motion: reduce)');
          window.__preferenceEvents = [];
          window.__preference.addEventListener('change', event => window.__preferenceEvents.push(event.matches));
          document.querySelector('fieldset').addEventListener('change', () => {
            const cues = document.getAnimations();
            cues.forEach(a => { a.pause(); a.currentTime = 0; });
            window.__cues.push(cues);
          });
        });
        const radios = page.getByRole('radio');
        const focus = i => radios.nth(i).evaluate(el => el === document.activeElement).then(v => assert.equal(v, true));
        const active = () => page.evaluate(() => document.getAnimations().length);
        const text = () => page.locator('.worker').allTextContents();
        assert.equal(await active(), 0, 'initial paint has no cue');
        await page.keyboard.press('Tab');
        await page.keyboard.press('ArrowDown');
        await focus(1);
        assert.deepEqual(await text(), ['Team North','Team South','Team North','Team South','Team North','Team South']);
        assert.deepEqual(await page.evaluate(() => window.__cues.at(-1).map(a =>
          [...document.querySelectorAll('.cue')].indexOf(a.effect.target))), [1,4], 'only changed badges animate, cue not text');
        const range = await page.evaluate(() => {
          const cues = window.__cues.at(-1);
          const read = () => [...document.querySelectorAll('.worker, .task')].map(el => {
            const r = el.getBoundingClientRect();
            return [r.x,r.y,r.width,r.height];
          });
          const first = read();
          for (const cue of cues) cue.currentTime = 70;
          const middle = read();
          return { first, middle, transforms: cues.map(a => getComputedStyle(a.effect.target).transform) };
        });
        assert.deepEqual(range.first, range.middle, 'cue must not move the label or row geometry');
        assert.ok(range.transforms.every(value => value !== 'none'));

        await page.keyboard.press('ArrowUp');
        await focus(0);
        assert.equal(await active(), 2, 'rapid reversal replaces the tracks rather than stacking');
        assert.ok(await page.evaluate(() => window.__cues[0].every(a => a.playState === 'idle')));
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.waitForFunction(() => matchMedia('(prefers-reduced-motion: reduce)').matches && document.getAnimations().length === 0);
        await focus(0);
        await page.keyboard.press('ArrowDown');
        await focus(1);
        assert.equal(await active(), 0);
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.waitForFunction(() => window.__preferenceEvents.at(-1) === false);
        assert.equal(await active(), 0, 'preference restore must not replay');
        await page.keyboard.press('ArrowUp');
        assert.equal(await active(), 2);
        await page.keyboard.press('ArrowDown');
        await focus(1);
        assert.equal(await active(), 2);
        await page.keyboard.press('ArrowDown');
        await focus(2);
        assert.equal(await page.getByRole('figure').count(), 0);
        assert.ok(await page.evaluate(() => window.__cues.at(-2).every(a => a.playState === 'idle')), 'hidden mode cancels old cues');
        await page.keyboard.press('ArrowUp');
        await focus(1);
        assert.equal(await active(), 0, 'return from inapplicable mode does not replay');
        assert.deepEqual(errors, []);
        await page.close();

        const fallback = await browser.newPage({ viewport: { width, height: 820 } });
        await fallback.addInitScript(() => Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: undefined }));
        const fallbackErrors = [];
        fallback.on('pageerror', error => fallbackErrors.push(error.message));
        await fallback.goto(url);
        await fallback.keyboard.press('Tab');
        await fallback.keyboard.press('ArrowDown');
        assert.equal(await fallback.locator('.worker').nth(1).textContent(), 'Team South');
        assert.equal(await fallback.evaluate(() => document.getAnimations().length), 0);
        assert.deepEqual(fallbackErrors, []);
        await fallback.close();
        console.log(name, browser.version(), width, 'changed cues only, stable geometry, quick reversal, live reduction, no replay and static fallback');
      }
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
