'use strict';
// Offline still frames for human review of a reviewed, already-built candidate.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const { serveDist, routePage, modes } = require('./nexus-flow-check.cjs');

async function capture(browser, root, out, engine, width, scheme) {
  const page = await browser.newPage({
    viewport: { width, height: 900 }, deviceScaleFactor: 1, colorScheme: scheme,
    locale: 'zh-CN', reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  page.setDefaultTimeout(4500);
  try {
    await serveDist(page, root);
    assert.equal((await page.goto(routePage))?.status(), 200, 'missing built flow page');
    await page.waitForFunction(dark => document.documentElement.classList.contains('dark') === dark, scheme === 'dark');
    await page.evaluate(() => document.fonts.ready.then(() => null));
    const rootWidget = page.locator('.nx-play');
    const tabs = rootWidget.getByRole('tablist', { name: '策略模式' });
    const rows = [];
    for (const name of modes) {
      const button = tabs.getByRole('tab', { name, exact: true });
      await button.press('Enter');
      const handle = await button.elementHandle();
      await page.waitForFunction(el => el.getAttribute('aria-selected') === 'true' && el === document.activeElement, handle);
      await handle.dispose();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const info = await rootWidget.evaluate(rootEl => {
        const target = rootEl.querySelector('[role=tab][aria-selected=true]');
        const steps = [...rootEl.querySelectorAll('ol button')].filter(el => el.getClientRects().length);
        const box = rootEl.getBoundingClientRect();
        const edges = steps.map(el => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return [...range.getClientRects()].reduce((overflow, rect) =>
            Math.max(overflow, box.left - rect.left, rect.right - box.right), 0);
        });
        return { focusVisible: target?.matches(':focus-visible') ?? false, visibleSteps: steps.length,
          overflowPx: Math.ceil(Math.max(0, rootEl.scrollWidth - rootEl.clientWidth, ...edges)) };
      });
      const file = `${engine}-${width}-${scheme}-${name.toLowerCase()}.png`;
      await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }));
      const clip = await rootWidget.evaluate(el => {
        const rect = el.getBoundingClientRect();
        const x = Math.max(0, Math.floor(rect.left + window.scrollX));
        const y = Math.max(0, Math.floor(rect.top + window.scrollY));
        return { x, y, width: Math.ceil(rect.right + window.scrollX) - x,
          height: Math.ceil(rect.bottom + window.scrollY) - y };
      });
      const bytes = await page.screenshot({ fullPage: true, clip, animations: 'disabled', caret: 'hide' });
      await fs.writeFile(path.join(out, file), bytes, { flag: 'wx' });
      rows.push({ width, scheme, mode: name, file, heightPx: clip.height, sha256: createHash('sha256').update(bytes).digest('hex'), ...info });
    }
    return rows;
  } finally { await page.close(); }
}

async function main() {
  const [input, output, engine = 'chromium', ...more] = process.argv.slice(2);
  if (!input || !output || !['chromium','webkit'].includes(engine) || more.length) {
    throw new Error('Usage: node benchmarks/nexus-flow-capture.cjs <dist> <new-output-directory> [chromium|webkit]');
  }
  const root = await fs.realpath(input);
  const requested = path.resolve(output);
  const out = path.join(await fs.realpath(path.dirname(requested)), path.basename(requested));
  const relative = path.relative(root, out);
  if (!relative || (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative))) {
    throw new Error('Output directory must be outside the input build');
  }
  await fs.mkdir(out);
  const browser = await require('playwright')[engine].launch(engine === 'chromium' && process.env.CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {});
  try {
    const rows = [];
    for (const width of [320, 960]) for (const scheme of ['light','dark']) {
      rows.push(...await capture(browser, root, out, engine, width, scheme));
    }
    const report = { schemaVersion: 1, engine, version: browser.version(), rows };
    await fs.writeFile(path.join(out,'manifest.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
    console.log(JSON.stringify(report));
  } finally { await browser.close(); }
}
main().catch(err => {
  console.error(err.message);
  process.exitCode = 2;
});
