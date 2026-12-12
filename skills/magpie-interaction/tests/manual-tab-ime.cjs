'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { chromium } = require('playwright');

const fixture = readFileSync(join(__dirname, '../examples/manual-tab-load.html'), 'utf8');
const base = '前后';
const composing = 'zhong';
const committed = '中文';

async function run(browser, html, width, colorScheme, result) {
  const page = await browser.newPage({ viewport: { width, height: 650 }, colorScheme });
  const exceptions = [];
  page.on('pageerror', e => exceptions.push(e.message));
  try {
    await page.route(/^https?:/, r => r.abort());
    await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
    await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
    await page.setContent(html);
    const cdp = await page.context().newCDPSession(page);
    const press = key => page.keyboard.press(key);
    for (const key of ['Tab', 'End', 'Enter', 'Tab', 'Tab']) await press(key);
    const editor = page.locator('#draft-note');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'draft-note');
    await editor.evaluate((el, text) => {
      el.value = text;
      el.setSelectionRange(1, 1);
      window.imeProbe = [];
      for (const type of ['compositionstart', 'compositionupdate', 'compositionend', 'input', 'blur']) {
        el.addEventListener(type, e => window.imeProbe.push({
          type: e.type, data: e.data, isTrusted: e.isTrusted, isComposing: e.isComposing,
        }));
      }
    }, base);
    const composition = (text, selectionStart, selectionEnd) =>
      cdp.send('Input.imeSetComposition', { text, selectionStart, selectionEnd });
    const state = () => editor.evaluate(el => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return { value: el.value, focus: document.activeElement.id,
        selected: document.querySelector('[role=tab][aria-selected=true]').id,
        selection: [el.selectionStart, el.selectionEnd], box: [x, y, width, height],
        events: structuredClone(window.imeProbe) };
    });
    await composition(composing, 1, 4);
    const before = await state();
    assert.equal(before.value, '前zhong后');
    assert.deepEqual(before.selection, [2, 5]);
    assert(before.events.some(e => e.type === 'compositionstart' && e.isTrusted));
    assert(before.events.some(e => e.type === 'input' && e.isTrusted && e.isComposing));
    await page.clock.runFor(500);
    const ready = await state();
    assert.equal(ready.selected, 'tab-overview', 'ready panel displaced the live composition');
    assert.deepEqual(ready, before, 'ready feedback must not disturb composition, selection or focus');
    assert.equal(await page.getByRole('status').textContent(), 'Archive ready. Open it when you finish editing.');
    if (result === 'commit') {
      await composition(committed, 2, 2);
      await cdp.send('Input.insertText', { text: committed });
    } else {
      await composition('', 0, 0);
    }
    const after = await state();
    const expected = result === 'commit' ? '前中文后' : base;
    const tail = after.events.slice(before.events.length);
    assert.equal(after.value, expected);
    assert.equal(after.focus, 'draft-note');
    assert(tail.some(e => e.type === 'compositionend' && e.data === (result === 'commit' ? committed : '')));
    assert(!tail.some(e => e.type === 'blur'));
    await press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'open-ready');
    await press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'pane-archive');
    await press('Shift+Tab');
    await press('Home');
    await press('Enter');
    await page.clock.runFor(500);
    assert.equal(await editor.inputValue(), expected, 'draft must remain after returning to Overview');
    assert.deepEqual(exceptions, []);
  } finally {
    await page.close();
  }
}

test('Chromium text composition across asynchronous panel handoff', async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE });
  t.after(() => browser.close());
  for (const width of [320, 960]) for (const scheme of ['light', 'dark']) {
    for (const result of ['commit', 'cancel']) {
      await t.test(width + ' ' + scheme + ' ' + result, () =>
        run(browser, fixture, width, scheme, result));
    }
  }
  const unguarded = fixture.replace('ready && editorIsActive()', 'ready && false');
  assert.notEqual(unguarded, fixture);
  await t.test('negative: switching when background data arrives', () =>
    assert.rejects(run(browser, unguarded, 320, 'light', 'commit'),
      /ready panel displaced the live composition/));
  const moved = fixture.replace('readyTab = tab;', 'readyTab = tab; note.setSelectionRange(0, 0);');
  assert.notEqual(moved, fixture);
  await t.test('negative: moving selection without switching', () =>
    assert.rejects(run(browser, moved, 320, 'light', 'commit'),
      /ready feedback must not disturb composition, selection or focus/));
});
