'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { join } = require('node:path');
const { chromium, webkit } = require('playwright');

const engines = { chromium, webkit };

function assess(states, wanted) {
  return {
    focused: states.focus === 'tab-' + wanted,
    selected: states.selected.length === 1 && states.selected[0] === 'tab-' + wanted,
    panel: states.panels.length === 1 && states.panels[0] === 'pane-' + wanted && states.linked,
  };
}

async function snapshot(page, wanted) {
  const selected = page.getByRole('tab', { selected: true });
  const panels = page.getByRole('tabpanel');
  const tab = page.locator('#tab-' + wanted);
  const panel = page.locator('#pane-' + wanted);
  return {
    focus: await page.evaluate(() => document.activeElement.id),
    selected: await selected.evaluateAll(els => els.map(el => el.id)),
    panels: await panels.evaluateAll(els => els.map(el => el.id)),
    linked: await tab.getAttribute('aria-controls') === 'pane-' + wanted &&
      await panel.getAttribute('aria-labelledby') === 'tab-' + wanted && await panel.isVisible(),
  };
}

async function browserCase(browser, width, scheme, html) {
  const page = await browser.newPage({ viewport: { width, height: 650 }, colorScheme: scheme });
  try {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const key = name => page.keyboard.press(name);
    await page.setContent(html);
    await key('Tab');
    assert.deepEqual(assess(await snapshot(page, 'draft'), 'draft'), { focused:true, selected:true, panel:true });
    for (const [input, wanted] of [['ArrowRight','review'],['End','archive'],['ArrowRight','draft'],
      ['ArrowLeft','archive'],['Home','draft']]) {
      await key(input);
      assert.deepEqual(assess(await snapshot(page, wanted), wanted), { focused:true, selected:true, panel:true }, input);
      const order = await page.getByRole('tab').evaluateAll(tabs => tabs.filter(tab => tab.tabIndex === 0).map(tab => tab.id));
      assert.deepEqual(order, ['tab-' + wanted], 'exactly one tab must remain in the tab order');
    }
    await key('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'pane-draft');
    await key('Shift+Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'tab-draft');
    await page.getByRole('tab', { name:'Review', exact:true }).click();
    const pointer = await snapshot(page, 'review');
    assert.equal(assess(pointer, 'review').selected, true);
    assert.equal(assess(pointer, 'review').panel, true);
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

async function negative(browser, html, needle, brokenId, expected) {
  const mutated = html.replace(needle, 'if (id === "draft") ' + needle);
  assert.notEqual(mutated, html, 'negative control must actually affect the fixture');
  const page = await browser.newPage();
  try {
    await page.setContent(mutated);
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    const found = assess(await snapshot(page, 'review'), 'review');
    assert.deepEqual(found, expected, 'detect only the intended ' + brokenId + ' failure');
  } finally { await page.close(); }
}

async function main() {
  const html = await fs.readFile(join(__dirname, '../examples/tab-states.html'), 'utf8');
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['chromium']) {
    if (!engines[name]) throw Error('Expected chromium or webkit');
    const browser = await engines[name].launch({ executablePath: name === 'chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined });
    try {
      for (const width of [320,960]) for (const scheme of ['light','dark']) {
        await browserCase(browser,width,scheme,html);
        console.log('PASS',name,width,scheme);
      }
      await negative(browser,html,'if (moveFocus) tab.focus();','focus',{focused:false,selected:true,panel:true});
      await negative(browser,html,'paintSelection(id);','selection',{focused:true,selected:false,panel:true});
      await negative(browser,html,'paintPanel(id);','panel',{focused:true,selected:true,panel:false});
      console.log('PASS',name,'3 independently detectable negative controls');
    } finally { await browser.close(); }
  }
}
main().catch(e => { console.error(e); process.exitCode=1; });
