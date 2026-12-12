'use strict';
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const test = require('node:test');
const { chromium } = require('playwright');
const entry = pathToFileURL(join(__dirname, 'index.html')).href;
const status = '仍在加载';
const alert = '未能打开，可以重试';
const options = process.env.WAIT_CUE_CHROMIUM
  ? { executablePath: process.env.WAIT_CUE_CHROMIUM } : {};

async function tree(cdp) {
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  const visible = nodes.filter(n => !n.ignored);
  const map = new Map(visible.map(n => [n.nodeId, n]));
  const pick = role => {
    const roots = visible.filter(n => n.role?.value === role);
    assert.equal(roots.length, 1, role + ' region should be unique in AX tree');
    return roots[0];
  };
  const regions = [pick('status'), pick('alert')];
  const info = regions.map(n => ({
    id: n.nodeId,
    live: n.properties?.find(p => p.name === 'live')?.value?.value,
    atomic: n.properties?.find(p => p.name === 'atomic')?.value?.value,
    text: (n.childIds ?? []).map(id => map.get(id))
      .filter(c => c?.role?.value === 'StaticText').map(c => c.name?.value),
  }));
  const textCounts = [status, alert].map(s => visible.filter(
    n => n.role?.value === 'StaticText' && n.name?.value === s
  ).length);
  return { info, textCounts };
}

async function check(cdp, initial, texts) {
  const x = await tree(cdp);
  const expected = texts.map(s => s ? [s] : []);
  assert.deepEqual(x.info.map(r => r.id), initial.info.map(r => r.id), 'live regions must be stable');
  assert.deepEqual(x.info.map(r => r.live), ['polite', 'assertive'], 'AX urgency must reflect status and error');
  assert.deepEqual(x.info.map(r => r.atomic), [true, true]);
  assert.deepEqual(x.info.map(r => r.text), expected);
  assert.deepEqual(x.textCounts, expected.map(a => a.length), 'AX text should not be duplicated');
}

const activate = async (page, label) => {
  const el = page.getByRole('button', { name: label, exact: true });
  await el.focus();
  await el.press('Enter');
};

test('loading cue Chromium accessibility tree', async t => {
  const browser = await chromium.launch(options);
  t.after(() => browser.close());
  for (const width of [320, 900]) for (const reducedMotion of ['no-preference', 'reduce']) {
    await t.test(width + ' ' + reducedMotion, async () => {
      const page = await browser.newPage({ viewport: { width, height: 440 }, reducedMotion });
      try {
        await page.route(/^https?:/, r => r.abort());
        await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
        await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
        await page.goto(entry);
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Accessibility.enable');
        const initial = await tree(cdp);
        await check(cdp, initial, ['', '']);
        if (process.env.WAIT_CUE_AX_DEFECT === 'urgency') {
          await page.locator('#status').evaluate(el => el.setAttribute('aria-live', 'assertive'));
        }
        await activate(page, '快速打开');
        await page.clock.runFor(190);
        await check(cdp, initial, ['', '']);
        await activate(page, '慢速打开');
        await page.clock.runFor(190);
        if (process.env.WAIT_CUE_AX_DEFECT === 'duplicate') {
          await page.locator('#cue').evaluate(el => {
            el.removeAttribute('aria-hidden');
            el.append(document.createTextNode('仍在加载'));
          });
        }
        await check(cdp, initial, [status, '']);
        await activate(page, '返回');
        await check(cdp, initial, ['', '']);
        await activate(page, '模拟失败');
        await page.clock.runFor(440);
        await check(cdp, initial, ['', alert]);
        await activate(page, '快速打开');
        await page.clock.runFor(350);
        await check(cdp, initial, ['', '']);
      } finally {
        await page.close();
      }
    });
  }
});
