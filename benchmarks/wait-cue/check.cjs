'use strict';
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const test = require('node:test');
const { chromium, webkit } = require('playwright');
const engines = { chromium, webkit };
const name = process.env.WAIT_CUE_ENGINE || 'chromium';
const entry = pathToFileURL(require('node:path').join(__dirname, 'index.html')).href;
const chosenBrowser = process.env.WAIT_CUE_CHROMIUM;
const probe = (page) => page.evaluate(() => {
  const cue = document.querySelector('#cue');
  return {
    cue: !cue.hidden,
    announced: document.querySelector('#status').textContent,
    content: document.querySelector('#content').textContent,
    alert: document.querySelector('#problem').textContent,
    moving: cue.querySelector('span').getAnimations().some(a => a.playState === 'running'),
    visibleWidth: Math.round(cue.querySelector('span').getBoundingClientRect().width),
  };
});
const tap = (page, label) => page.getByRole('button', { name: label, exact: true }).evaluate(button => button.click());
const run = (page, ms) => page.clock.runFor(ms);
const cases = {
  async quick(page) {
    await tap(page, '快速打开');
    await run(page, 190);
    const a = await probe(page);
    assert.equal(a.content, '准备画面中');
    assert.equal(a.cue, false, 'quick operation must not signal during retained shell');
    assert.equal(a.announced, '');
    await run(page, 155);
    assert.equal((await probe(page)).content, '快速内容已打开');
  },
  async slow(page) {
    await tap(page, '慢速打开');
    await run(page, 159);
    assert.equal((await probe(page)).cue, false);
    await run(page, 1);
    const a = await probe(page);
    assert.equal(a.cue, true, 'one original wait threshold');
    assert.equal(a.announced, '仍在加载');
    assert(a.visibleWidth > 20);
    assert.equal(a.moving, true);
    await run(page, 460);
    const b = await probe(page);
    assert.equal(b.content, '慢速内容已打开');
    assert.equal(b.cue, false);
  },
  async reduced(page) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await tap(page, '慢速打开');
    await run(page, 190);
    const a = await probe(page);
    assert(a.cue && a.visibleWidth > 20);
    assert.equal(a.announced, '仍在加载');
    assert.equal(a.moving, false, 'reduce motion without losing the cue');
  },
  async preferenceChange(page) {
    await tap(page, '慢速打开');
    await run(page, 190);
    assert((await probe(page)).moving);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const a = await probe(page);
    assert(a.cue && a.visibleWidth > 20);
    assert.equal(a.announced, '仍在加载');
    assert.equal(a.moving, false);
    await run(page, 460);
    assert.equal((await probe(page)).cue, false);
  },
  async reject(page) {
    await tap(page, '模拟失败');
    await run(page, 190);
    assert.equal((await probe(page)).cue, true);
    await run(page, 250);
    const a = await probe(page);
    assert.equal(a.cue, false);
    assert.equal(a.announced, '');
    assert.equal(a.alert, '未能打开，可以重试');
    await tap(page, '快速打开');
    await run(page, 350);
    const b = await probe(page);
    assert.equal(b.alert, '');
    assert.equal(b.content, '快速内容已打开');
  },
  async supersede(page) {
    await tap(page, '慢速打开');
    await run(page, 190);
    assert.equal((await probe(page)).cue, true);
    await tap(page, '返回');
    assert.equal((await probe(page)).cue, false);
    await tap(page, '快速打开');
    await run(page, 350);
    assert.equal((await probe(page)).content, '快速内容已打开');
    await run(page, 230);
    const a = await probe(page);
    assert.equal(a.cue, false);
    assert.equal(a.content, '快速内容已打开', 'late result must not replace the current view');
  },
};
test('wait cue: ' + name, async t => {
  assert(engines[name], 'supported engine');
  const opts = name === 'chromium' && chosenBrowser
    ? { executablePath: chosenBrowser, args: ['--no-sandbox', '--disable-dev-shm-usage'] } : {};
  const browser = await engines[name].launch(opts);
  t.after(() => browser.close());
  const defect = process.env.WAIT_CUE_DEFECT || '';
  const only = process.env.WAIT_CUE_CASE;
  for (const width of [320, 900]) for (const [id, check] of Object.entries(cases)) {
    if (only && id !== only) continue;
    await t.test(width + ' ' + id, async () => {
      const page = await browser.newPage({ viewport: { width, height: 440 } });
      try {
        await page.route(/^https?:/, r => r.abort());
        await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
        await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
        await page.goto(entry + (defect ? '?defect=' + encodeURIComponent(defect) : ''));
        await check(page);
      } finally { await page.close(); }
    });
  }
});
