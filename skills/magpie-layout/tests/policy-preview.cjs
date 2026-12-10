const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

(async () => {
  const path = process.env.POLICY_PREVIEW_FIXTURE || join(__dirname, '../examples/policy-preview.html');
  for (const name of (process.argv.length > 2 ? process.argv.slice(2) : ['chromium'])) {
    const engine = { chromium, webkit }[name];
    if (!engine) throw new Error('Expected chromium or webkit');
    const browser = await engine.launch({ executablePath: name === 'chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined });
    try {
      const runs = [['en', 320], ['de', 320], ['en', 960], ['de', 960], ['de', 960, false, true]];
      if (name === 'chromium') runs.push(['de', 320, true]);
      for (const [lang, width, forced, constrained] of runs) {
        const page = await browser.newPage({ viewport: { width, height: 820 }, forcedColors: forced ? 'active' : 'none' });
        page.setDefaultTimeout(4000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const url = pathToFileURL(resolve(path));
        url.searchParams.set('lang', lang);
        await page.goto(url.href);
        if (constrained) await page.addStyleTag({ content: "main { max-inline-size:320px; }" });
        const labels = lang === 'de'
          ? { preview: 'Vorschau der Aufgabenverteilung', north: 'Team Nord', south: 'Team Süd' }
          : { preview: 'Assignment preview', north: 'Team North', south: 'Team South' };
        const radios = page.getByRole('radio');
        const summary = page.getByRole('status');
        const figure = page.getByRole('figure', { name: labels.preview });
        const expectFocus = target => target.evaluate(el => el === document.activeElement).then(a => assert.equal(a, true));
        assert.equal(await page.locator('html').getAttribute('lang'), lang);
        if (forced) assert.equal(await page.evaluate(() => matchMedia('(forced-colors: active)').matches), true);
        await page.keyboard.press('Tab');
        await expectFocus(radios.nth(0));
        async function inspect(expected) {
          assert.equal(await figure.isVisible(), true);
          const cards = figure.locator('.batch');
          assert.equal(await cards.count(), 2);
          const actual = [];
          for (let i = 0; i < 2; i++) {
            const card = cards.nth(i);
            assert.equal(await card.getByRole('heading').count(), 1);
            assert.equal(await card.getByRole('listitem').count(), 3, 'ordered steps stay in real DOM');
            for (const badge of await card.locator('.worker').all()) {
              assert.equal(await badge.isVisible(), true, 'assignee names must be visible without color');
              actual.push((await badge.textContent()).trim());
            }
          }
          assert.deepEqual(actual, expected);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'figure must not cause page horizontal scroll');
          const boxes = await figure.locator('.batch,.batch h2,.task,.worker,figcaption').evaluateAll(items => {
            return items.every(el => {
              const r = el.getBoundingClientRect(), p = el.closest('figure').getBoundingClientRect();
              return r.left >= p.left - 1 && r.right <= p.right + 1 && el.scrollWidth <= el.clientWidth + 1;
            });
          });
          assert.equal(boxes, true, 'all labels and steps fit in the preview');
        }
        const n = labels.north, s = labels.south;
        await inspect([n,n,n,s,s,s]);
        const initial = await summary.textContent();
        await page.keyboard.press('ArrowDown');
        await expectFocus(radios.nth(1));
        assert.equal(await radios.nth(1).isChecked(), true);
        assert.notEqual(await summary.textContent(), initial);
        await inspect([n,s,n,s,n,s]);
        await page.keyboard.press('ArrowDown');
        await expectFocus(radios.nth(2));
        assert.equal(await figure.count(), 0, 'manual mode hides irrelevant figure from the accessibility tree');
        assert.match(await summary.textContent(), lang === 'de' ? /manuell/i : /manually/i);
        await page.keyboard.press('ArrowUp');
        await expectFocus(radios.nth(1));
        await inspect([n,s,n,s,n,s]);
        assert.deepEqual(errors, []);
        console.log(name, browser.version(), lang, width, forced ? 'forced-colors' : constrained ? 'narrow container' : 'normal', 'keyboard, reading order, visible labels, layout and manual mode');
        await page.close();
      }
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
