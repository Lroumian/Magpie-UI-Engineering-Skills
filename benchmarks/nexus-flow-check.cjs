// Score the keyboard/ARIA slice (and optionally native motion) of a reviewed, pre-built Nexus candidate.
// Does not start a model, run project build scripts, or read a group mapping.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { scoreMotion } = require('./nexus-motion.cjs');

const origin = 'http://nexus-flow.test';
const prefix = '/nexus-docs/';
const routePage = origin + prefix + 'guide/flows.html';
const modes = ['NODE_LOCKED', 'FLOATING'];

async function serveDist(page, root) {
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (route.request().method() !== 'GET' || url.origin !== origin ||
        !url.pathname.startsWith(prefix)) return route.abort();
    let file;
    try {
      file = await fs.realpath(path.resolve(root, decodeURIComponent(url.pathname.slice(prefix.length))));
      if (!file.startsWith(root + path.sep) || !(await fs.stat(file)).isFile()) return route.abort();
    } catch {
      return route.fulfill({ status: 404, body: 'Not found' });
    }
    return route.fulfill({ path: file });
  });
}

async function runCase(browser, dist, width, reducedMotion, motion) {
  const page = await browser.newPage({ viewport: { width, height: 720 }, reducedMotion, serviceWorkers: 'block' });
  page.setDefaultTimeout(3500);
  const pageErrors = [];
  page.on('pageerror', err => pageErrors.push(err.name));
  try {
    await serveDist(page, dist);
    const res = await page.goto(routePage, { timeout: 10000 });
    assert.equal(res?.status(), 200, 'Provide the VitePress dist folder, including guide/flows.html');
    const list = page.getByRole('tablist', { name: '策略模式', exact: true });
    const tabs = modes.map(name => list.getByRole('tab', { name, exact: true }));
    const results = {};
    async function gate(id, fn) {
      try { await fn(); results[id] = { status: 'pass' }; }
      catch (e) { results[id] = { status: 'fail', detail: e instanceof assert.AssertionError ? e.message.split('\n')[0] : e.name }; }
    }
    async function selected(i) {
      assert.equal(await list.getByRole('tab', { selected: true }).count(), 1, 'exactly one selected tab');
      assert.equal(await tabs[i].getAttribute('aria-selected'), 'true', `selected tab must be ${modes[i]}`);
    }
    async function focused(i) {
      assert.equal(await tabs[i].evaluate(el => el === document.activeElement), true, `focus must be on ${modes[i]}`);
    }
    async function semanticPanel(i) {
      const controls = await tabs[i].getAttribute('aria-controls');
      assert.ok(controls, `${modes[i]} tab requires aria-controls`);
      const panel = page.getByRole('tabpanel');
      assert.equal(await panel.count(), 1, 'exactly one accessible tabpanel');
      assert.equal(await panel.isVisible(), true, 'selected tabpanel must be visible');
      assert.equal(await panel.getAttribute('id'), controls, 'tabpanel id must match aria-controls');
      const tabId = await tabs[i].getAttribute('id');
      assert.ok(tabId, 'selected tab must have an id');
      assert.ok((await panel.getAttribute('aria-labelledby'))?.split(/\s+/).includes(tabId),
        'tabpanel must reference its selected tab by id');
      assert.equal(await page.getByRole('tabpanel', { name: modes[i], exact: true }).count(), 1,
        'accessible panel name must match the selected tab');
      return panel;
    }
    await gate('pointer-selection', async () => {
      await tabs[1].click();
      await selected(1);
      await tabs[0].click();
      await selected(0);
    });
    await gate('keyboard-activation', async () => {
      await tabs[0].click();
      await tabs[0].focus();
      for (const [key, target] of [['ArrowRight',1],['ArrowRight',0],['ArrowLeft',1],['Home',0],['End',1]]) {
        await page.keyboard.press(key);
        await focused(target);
        await selected(target);
      }
    });
    await gate('panel-identity', async () => {
      for (const i of [0, 1]) {
        await tabs[i].click();
        await semanticPanel(i);
      }
    });
    await gate('tab-roundtrip', async () => {
      await tabs[1].click();
      await tabs[1].focus();
      const panel = await semanticPanel(1);
      await page.keyboard.press('Tab');
      assert.equal(await panel.evaluate(el => el.contains(document.activeElement)), true,
        'Tab must move to the selected tabpanel or a control inside it');
      await page.keyboard.press('Shift+Tab');
      await focused(1);
    });
    await gate('latest-selection', async () => {
      await tabs[0].click();
      await tabs[0].focus();
      for (const [key, target] of [['ArrowRight',1],['ArrowLeft',0],['ArrowRight',1]]) {
        await page.keyboard.press(key);
        await selected(target);
        await semanticPanel(target);
      }
      await page.waitForTimeout(500);
      await selected(1);
      await focused(1);
      await semanticPanel(1);
    });
    if (motion) {
      results['native-motion'] = results['latest-selection'].status !== 'pass'
        ? { status: 'blocked', detail: 'keyboard and panel state must pass first' }
        : await scoreMotion(page, list, reducedMotion === 'reduce');
    }
    await gate('no-page-error', () => assert.deepEqual(pageErrors, [], 'page script raised an exception'));
    return { width, reducedMotion, results };
  } finally {
    await page.close();
  }
}

async function main() {
  const [directory, engine = 'chromium', option, ...rest] = process.argv.slice(2);
  if (!directory || !['chromium', 'webkit'].includes(engine) || (option && option !== '--motion') || rest.length) {
    throw new Error('Usage: node benchmarks/nexus-flow-check.cjs <dist> [chromium|webkit] [--motion]');
  }
  const dist = await fs.realpath(directory);
  const built = await fs.realpath(path.join(dist, 'guide/flows.html'));
  if (!built.startsWith(dist + path.sep) || !(await fs.stat(built)).isFile()) throw new Error('Invalid build directory');
  const driver = require('playwright')[engine];
  const browser = await driver.launch(engine === 'chromium' && process.env.CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {});
  try {
    const cases = [];
    for (const width of [320, 960]) for (const reducedMotion of ['no-preference', 'reduce']) {
      cases.push(await runCase(browser, dist, width, reducedMotion, option === '--motion'));
    }
    const checks = cases.flatMap(c => Object.values(c.results));
    const failed = checks.filter(c => c.status === 'fail').length;
    const passed = checks.filter(c => c.status === 'pass').length;
    const unresolved = checks.length - passed - failed;
    console.log(JSON.stringify({ schemaVersion: 1, engine, version: browser.version(), passed, failed,
      ...(option ? { unresolved } : {}), cases }, null, 2));
    if (failed) process.exitCode = 1;
    else if (unresolved) process.exitCode = 2;
  } finally { await browser.close(); }
}

module.exports = { serveDist, routePage, modes };

if (require.main === module) main().catch(e => {
  console.log(JSON.stringify({ schemaVersion: 1, status: 'blocked', reason: e.name }, null, 2));
  console.error(e.message);
  process.exitCode = 2;
});
