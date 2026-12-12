'use strict';
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium, webkit } = require('playwright');

const ORIGIN = 'http://todomvc.local.test';
const DIR = '/examples/javascript-es6/';
const TYPES = new Map([
  ['index.html', 'text/html; charset=utf-8'], ['app.css', 'text/css; charset=utf-8'],
  ['app.bundle.js', 'text/javascript; charset=utf-8'], ['base.js', 'text/javascript; charset=utf-8'],
]);
const LABELS = { first: 'Check warehouse draft', second: 'Review dispatch note', saved: 'Verify warehouse note' };

async function run(browser, assets, width) {
  const page = await browser.newPage({ viewport: { width, height: 760 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(3500);
  const errors = [];
  const results = {};
  const blocked = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    const filename = url.pathname === DIR ? 'index.html' : url.pathname.slice(DIR.length);
    if (url.origin === ORIGIN && url.pathname.startsWith(DIR) && assets.has(filename)) {
      return route.fulfill({ status: 200, contentType: TYPES.get(filename), body: assets.get(filename) });
    }
    if (url.href === ORIGIN + '/learn.json') return route.fulfill({ status: 404, body: 'Offline auxiliary learning sidebar disabled' });
    blocked.push(url.origin === ORIGIN ? 'unexpected_local_asset' : 'external_request');
    return route.abort();
  });
  const list = page.locator('.todo-list');
  const bodyLabels = () => list.locator('li label').allTextContents();
  const row = text => list.locator('li').filter({ has:page.getByText(text, { exact:true }) });
  const record = (name, okay) => { results[name] = okay ? 'pass' : 'fail'; };
  const waitListCount = n => page.waitForFunction(count => document.querySelectorAll('.todo-list li').length === count, n);
  const focused = node => node.evaluate(el => document.activeElement === el);

  try {
    const response = await page.goto(ORIGIN + DIR);
    if (response?.status() !== 200) throw Error('fixture index did not load');
    const entry = page.locator('.new-todo');
    for (const text of [LABELS.first, LABELS.second]) {
      await entry.fill(text);
      await entry.press('Enter');
    }
    await waitListCount(2);
    record('add_preserves_both_items', (await bodyLabels()).includes(LABELS.first) && (await bodyLabels()).includes(LABELS.second));

    const first = row(LABELS.first);
    await first.locator('label').dblclick();
    const edit = first.locator('.edit');
    record('pointer_opens_focused_editor', await focused(edit));
    await edit.fill('discard this edit');
    await edit.press('Escape');
    record('escape_keeps_original_title', (await bodyLabels()).includes(LABELS.first) && !(await bodyLabels()).includes('discard this edit'));
    record('escape_focus_returns_to_row_edit_action', await first.evaluate(el => {
      const focus = document.activeElement;
      return el.contains(focus) && focus.matches('button') &&
        /edit/i.test(focus.getAttribute('aria-label') || focus.textContent);
    }));

    await first.locator('label').dblclick();
    await edit.fill(LABELS.saved);
    await edit.press('Enter');
    record('enter_commits_and_cancel_stays_discarded', (await bodyLabels()).includes(LABELS.saved) &&
      !(await bodyLabels()).includes(LABELS.first) && !(await bodyLabels()).includes('discard this edit'));

    // The URL changes before the application's hashchange handler updates the list.
    // Observe the dispatched event, not just the fragment or the same row count.
    await page.evaluate(() => {
      window.__uiCheckHash = null;
      window.addEventListener('hashchange', () => { window.__uiCheckHash = location.hash; });
    });
    const all = page.getByRole('link', { name:'All', exact:true });
    const active = page.getByRole('link', { name:'Active', exact:true });
    const completed = page.getByRole('link', { name:'Completed', exact:true });
    await row(LABELS.second).locator('input.toggle').check();
    for (const [link, fragment, label] of [[active,'#/active',LABELS.saved],[completed,'#/completed',LABELS.second]]) {
      await link.press('Enter');
      await page.waitForFunction(hash => window.__uiCheckHash === hash, fragment);
      await waitListCount(1);
      const prefix = fragment.slice(2);
      record(prefix + '_route_correct_rows_and_focus', (await bodyLabels())[0] === label && await focused(link));
      record(prefix + '_current_route_exposed', ['page','true','location'].includes(await link.getAttribute('aria-current')) &&
        (await page.locator('.filters a[aria-current]:not([aria-current="false"])').count()) === 1);
    }
    await all.press('Enter');
    await page.waitForFunction(() => window.__uiCheckHash === '#/');
    await waitListCount(2);
    record('title_survives_filter_round_trip', (await bodyLabels()).includes(LABELS.saved) && !(await bodyLabels()).includes('discard this edit'));
    await entry.focus();
    let keyboardEdit = false;
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Tab');
      const onTarget = await row(LABELS.saved).evaluate(el => {
        const focus = document.activeElement;
        return el.contains(focus) && focus.matches('button') &&
          /edit/i.test(focus.getAttribute('aria-label') || focus.textContent);
      });
      if (onTarget) {
        await page.keyboard.press('Enter');
        keyboardEdit = await row(LABELS.saved).locator('.edit').evaluateAll(els => els.some(el => el === document.activeElement));
        break;
      }
    }
    record('keyboard_can_enter_edit_via_tab', keyboardEdit);
    record('no_horizontal_page_overflow', await page.evaluate(() => document.documentElement.scrollWidth === innerWidth));
    record('no_js_errors_or_unexpected_requests', errors.length === 0 && blocked.length === 0);
    return { width, results };
  } finally {
    await page.close();
  }
}

async function main() {
  const [root,name,...flags] = process.argv.slice(2);
  const engine = { chromium, webkit }[name];
  if (!root || !engine || flags.length > 1 || (flags[0] && flags[0] !== '--require-pass')) {
    throw Error('Usage: node benchmarks/todomvc-edit-check.cjs REVIEWED_DIST chromium|webkit [--require-pass]');
  }
  const assets = new Map();
  const hashes = {};
  for (const [filename] of TYPES) {
    const bytes = await fs.readFile(path.join(root, filename));
    assets.set(filename, bytes);
    hashes[filename] = createHash('sha256').update(bytes).digest('hex');
  }
  const browser = await engine.launch(name === 'chromium' && process.env.CHROMIUM_EXECUTABLE
    ? { executablePath:process.env.CHROMIUM_EXECUTABLE } : {});
  try {
    const rows = [];
    for (const width of [320,960]) rows.push(await run(browser, assets, width));
    const checks = rows.flatMap(row => Object.values(row.results));
    const passed = checks.filter(x => x === 'pass').length;
    const failed = checks.filter(x => x === 'fail').length;
    console.log(JSON.stringify({ schemaVersion:1, engine:name, version:browser.version(), hashes, rows, passed, failed },null,2));
    if (flags[0] && failed) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 2; });
