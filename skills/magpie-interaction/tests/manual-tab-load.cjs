'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { join } = require('node:path');
const { chromium, webkit } = require('playwright');

async function state(page, id, focus) {
  assert.deepEqual(await page.getByRole('tab', { selected: true }).evaluateAll(els => els.map(el => el.id)),
    ['tab-' + id], 'selection must match latest committed panel');
  assert.deepEqual(await page.getByRole('tabpanel').evaluateAll(els => els.map(el => el.id)),
    ['pane-' + id], 'only the committed panel is exposed');
  assert.equal(await page.locator('#tab-' + id).getAttribute('aria-controls'), 'pane-' + id);
  assert.equal(await page.locator('#pane-' + id).getAttribute('aria-labelledby'), 'tab-' + id);
  assert.deepEqual(await page.getByRole('tab').evaluateAll(els => els.filter(el => el.tabIndex === 0).map(el => el.id)),
    ['tab-' + id], 're-entry must target the selected tab');
  if (focus) assert.equal(await page.evaluate(() => document.activeElement.id), focus, 'focus must not be stolen');
}

async function fixture(browser, html, check, width = 960, colorScheme = 'light') {
  const page = await browser.newPage({ viewport: { width, height: 650 }, colorScheme });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.clock.install();
    await page.setContent(html);
    await check(page, key => page.keyboard.press(key), () => page.getByRole('status').textContent());
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

async function latest(page, key, status) {
  await key('Tab');
  await key('End');
  await key('Home');
  await key('ArrowLeft');
  await key('ArrowRight');
  await key('ArrowRight');
  await state(page, 'overview', 'tab-review');
  assert.equal(await status(), '', 'focus alone must not request content');
  await key('Enter');
  assert.equal(await status(), 'Loading Review…');
  await state(page, 'overview', 'tab-review');
  await key('ArrowRight');
  await key('Space');
  assert.equal(await status(), 'Loading Archive…');
  await state(page, 'overview', 'tab-archive');
  await page.locator('#after-workbench').focus();
  await page.clock.runFor(1200);
  await state(page, 'archive', 'after-workbench');
  assert.equal(await status(), 'Archive ready.', 'stale completion must not overwrite current status');
  await key('Shift+Tab');
  await state(page, 'archive', 'pane-archive');
  await key('Shift+Tab');
  await state(page, 'archive', 'tab-archive');
}

async function retry(page, key, status) {
  await page.getByRole('tab', { name:'Review', exact:true }).click();
  assert.equal(await status(), 'Loading Review…');
  await page.clock.runFor(1100);
  await state(page, 'overview');
  assert.equal(await status(), 'Review failed. Activate Review again to retry.');
  await page.locator('#tab-review').focus();
  await key('Space');
  await state(page, 'overview', 'tab-review');
  await page.clock.runFor(1000);
  await state(page, 'review', 'tab-review');
  assert.equal(await status(), 'Review ready.');
}

async function lateSuccess(page, key, status) {
  await key('Tab');
  await key('ArrowRight');
  await key('Enter');
  await page.clock.runFor(1000);
  await key('Space'); // now the slower review request will succeed
  await key('End');
  await key('Enter');
  await page.clock.runFor(500);
  await state(page, 'archive', 'tab-archive');
  await page.clock.runFor(600);
  await state(page, 'archive', 'tab-archive');
  assert.equal(await status(), 'Archive ready.');
}

async function safety(page, key, status) {
  await key('Tab');
  await key('ArrowRight');
  await key('Enter');
  await key('Home');
  await key('Enter');
  await page.clock.runFor(1100);
  await state(page, 'overview', 'tab-overview');
  assert.equal(await status(), '');
  // If the outgoing pane itself contains focus, repair it instead of leaving focus on body.
  await key('End');
  await key('Enter');
  await key('Tab');
  await state(page, 'overview', 'pane-overview');
  await page.clock.runFor(500);
  await state(page, 'archive', 'pane-archive');
}

async function editing(page, key, status) {
  await key('Tab');
  await key('End');
  await key('Enter');
  await key('Tab'); // still the selected Overview pane
  await key('Tab'); // native textarea before the request resolves
  await state(page, 'overview', 'draft-note');
  await page.keyboard.insertText('Check rotation notes');
  await key('Shift+ArrowLeft');
  const editor = page.locator('#draft-note');
  const selection = () => editor.evaluate(el => [el.selectionStart, el.selectionEnd]);
  const before = await selection();
  assert.ok(before[1] > before[0], 'test requires a live text selection');
  const position = () => editor.evaluate(el => {
    const {x, y, width, height} = el.getBoundingClientRect();
    return [x, y, width, height];
  });
  const beforeRect = await position();
  await page.clock.runFor(500);
  await state(page, 'overview', 'draft-note');
  assert.deepEqual(await position(), beforeRect, 'ready feedback must not push the active editor');
  assert.deepEqual(await selection(), before, 'a ready panel must not move the text selection');
  assert.equal(await status(), 'Archive ready. Open it when you finish editing.');
  await key('Tab'); // the ready action follows the editor
  const confirm = page.getByRole('button', { name: 'Open Archive' });
  assert.equal(await confirm.evaluate(el => document.activeElement === el), true);
  await key('Enter');
  await state(page, 'archive', 'pane-archive');
  assert.equal(await confirm.count(), 0);
  await key('Shift+Tab');
  await key('Home');
  await key('Enter');
  await page.clock.runFor(500);
  await state(page, 'overview', 'tab-overview');
  assert.equal(await editor.inputValue(), 'Check rotation notes');
}

async function clearReady(page, key, status) {
  await key('Tab');
  await key('End');
  await key('Enter');
  await key('Tab');
  await key('Tab');
  await page.keyboard.insertText('Draft survives cancellation');
  await page.clock.runFor(500);
  const confirm = page.getByRole('button', { name: 'Open Archive' });
  assert.equal(await confirm.count(), 1);
  await key('Shift+Tab');
  await key('Shift+Tab');
  await key('Enter');
  assert.equal(await confirm.count(), 0, 'new intent must discard a ready handoff');
  assert.equal(await status(), '');
  await state(page, 'overview', 'tab-overview');
  assert.equal(await page.locator('#draft-note').inputValue(), 'Draft survives cancellation');
}

async function main() {
  const name = process.argv[2] || 'chromium';
  const engine = { chromium, webkit }[name];
  assert.ok(engine, 'expected chromium or webkit');
  const html = await fs.readFile(join(__dirname,'../examples/manual-tab-load.html'),'utf8');
  const browser = await engine.launch({ executablePath: name === 'chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined });
  try {
    for (const width of [320,960]) for (const color of ['light','dark']) {
      for (const scenario of [latest,retry,lateSuccess,safety,editing,clearReady]) await fixture(browser,html,scenario,width,color);
      console.log('PASS',name,width,color,'latest intent, retry, cancellation, caret and draft');
    }
    for (const [label, from, to, pattern, scenario] of [
      ['navigation fetches','target.focus();','target.focus(); activate(target);',/focus alone must not request content/,latest],
      ['stale status','if (ticket !== revision) return;', '/* stale completion now runs */',/stale completion must not overwrite current status/,latest],
      ['stale panel','if (ticket !== revision) return;', '/* stale completion now runs */',/selection must match latest committed panel/,lateSuccess],
      ['unfinished editing ignored','ready && editorIsActive()', 'ready && false',/selection must match latest committed panel/,editing],
    ]) {
      const broken = html.replace(from,to);
      assert.notEqual(broken,html);
      await assert.rejects(fixture(browser,broken,scenario),pattern,label);
      console.log('DETECTED', name, label);
    }
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
