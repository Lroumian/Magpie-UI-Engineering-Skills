const assert = require('node:assert/strict');
const { resolve, join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { launchMotionBrowser } = require('./launch-browser.cjs');

(async () => {
  const engine = process.env.MOTION_BROWSER || 'chromium';
  const browser = await launchMotionBrowser();
  const url = pathToFileURL(resolve(process.env.EASED_REVERSAL_FIXTURE ||
    join(__dirname, '../examples/anchored-overlay.html'))).href;
  const results = [];
  try {
    for (const fraction of [.25, .75]) {
      const page = await browser.newPage({ viewport: { width: 800, height: 620 }, reducedMotion: 'no-preference' });
      page.setDefaultTimeout(3500);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(url);
      await page.getByRole('button', { name: '打开概览' }).press('Enter');
      for (const next of ['close', 'open']) {
        const sample = await page.evaluate(ratio => {
          const panel = document.querySelector('#overlay');
          const source = document.querySelector('#source');
          const run = panel.getAnimations()[0];
          if (!run) throw new Error('expected animation before reversal');
          run.pause();
          run.currentTime = run.effect.getTiming().duration * ratio;
          const rect = () => {
            const r = panel.getBoundingClientRect();
            return { x:r.x, y:r.y, width:r.width, height:r.height };
          };
          const before = rect();
          const progress = run.effect.getComputedTiming().progress;
          source.click();
          const reversed = panel.getAnimations()[0];
          if (!reversed || reversed === run) throw new Error('expected a distinct reversal animation');
          reversed.pause();
          reversed.currentTime = 0;
          return { before, after: rect(), progress, expanded: source.getAttribute('aria-expanded'), inert: panel.inert };
        }, fraction);
        assert.ok(Math.abs(sample.progress - fraction) > .08,
          'nonlinear sample not solved by raw time: ' + JSON.stringify(sample));
        const deltas = Object.keys(sample.before).map(k => Math.abs(sample.before[k] - sample.after[k]));
        const worst = Math.max(...deltas);
        assert.ok(worst <= 2, next + ' at ' + fraction + ': first frame jumped ' + worst + ' CSS px');
        assert.deepEqual([sample.expanded, sample.inert], next === 'open' ? ['true', false] : ['false', true]);
        results.push([next, fraction, +sample.progress.toFixed(3), +worst.toFixed(3)]);
      }
      await page.evaluate(() => document.querySelector('#overlay').getAnimations()[0].finish());
      await page.waitForFunction(() => !document.querySelector('#overlay').getAnimations().length);
      assert.equal(await page.locator('#overlay').isVisible(), true, 'old exits cannot hide the open panel');
      assert.deepEqual(errors, []);
      await page.close();
    }
    console.log('PASS ' + engine + ' ' + browser.version() +
      ': [new intent, raw fraction, eased progress, max CSS px] ' + JSON.stringify(results));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
