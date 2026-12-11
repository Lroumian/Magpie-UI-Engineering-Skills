/* Generate comparable screenshots for reviewed standalone artifacts; no model or live backend. */
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const { join, resolve } = require('node:path');
const { parseArgs } = require('node:util');
const { chromium, webkit } = require('playwright');

const ORIGIN = 'https://review-fixture.invalid';
const TASKS = {
  overlay: {
    reference: '../skills/magpie-motion/examples/anchored-overlay.html',
    states: ['open', 'focus-restored', 'reduced-open'],
  },
  queue: {
    reference: '../skills/magpie-components/examples/refresh-stable.html',
    states: ['loaded', 'refresh-pending', 'refresh-failed'],
  },
  archive: {
    reference: '../skills/magpie-ui-review/examples/work-archive.html',
    states: ['write-pending', 'write-failed', 'next-item'],
  },
};
const engines = { chromium, webkit };
const viewports = [
  { width: 320, height: 660, colorScheme: 'light' },
  { width: 960, height: 660, colorScheme: 'dark' },
];
const settled = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const focused = (page, locator) => page.waitForFunction(el => el === document.activeElement, locator);
const named = (page, name) => page.getByRole('button', { name, exact: true });

async function overlay(page, shot) {
  const source = page.locator('#source'), panel = page.locator('#overlay'), done = page.locator('#done');
  await source.press('Enter');
  await panel.waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('#overlay').getAnimations().every(a => a.playState !== 'running'));
  await done.focus();
  await shot('open');
  await done.press('Enter');
  await panel.waitFor({ state: 'hidden' });
  await focused(page, await source.elementHandle());
  await shot('focus-restored');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  await source.press('Enter');
  await panel.waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('#overlay').getAnimations().every(a => a.playState !== 'running'));
  await done.focus();
  await shot('reduced-open', 'reduce');
}

async function queue(page, shot, gate) {
  const item = named(page, 'Alpha Task 6');
  await item.focus();
  await shot('loaded');
  const flow = page.waitForRequest(r => r.url() === ORIGIN + '/jobs?team=Alpha' && r.method() === 'GET');
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await flow;
  await item.waitFor({ state: 'visible' });
  await shot('refresh-pending');
  gate.resolve();
  await page.getByText('Showing last loaded results', { exact: false }).waitFor({ state: 'visible' });
  await item.waitFor({ state: 'visible' });
  await shot('refresh-failed');
}

async function archive(page, shot, gate) {
  await named(page, 'Archive Review access requests').press('Enter');
  const confirm = named(page, 'Archive item');
  const flow = page.waitForRequest(r => r.url() === ORIGIN + '/archive' && r.method() === 'POST');
  await confirm.press('Enter');
  await flow;
  await page.getByText('Archiving…', { exact: true }).waitFor({ state: 'visible' });
  await shot('write-pending');
  gate.resolve();
  await page.getByText('Could not archive', { exact: false }).waitFor({ state: 'visible' });
  await shot('write-failed');
  await confirm.press('Enter');
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  const next = named(page, 'Archive Verify monthly export');
  await focused(page, await next.elementHandle());
  await shot('next-item');
}

async function capture(browser, task, html, out, contextInfo, assets) {
  const gate = Promise.withResolvers();
  const viewport = { width: contextInfo.width, height: contextInfo.height };
  const ctx = await browser.newContext({
    viewport, colorScheme: contextInfo.colorScheme, reducedMotion: 'no-preference',
    deviceScaleFactor: 1, locale: 'en-US', timezoneId: 'UTC', serviceWorkers: 'block',
  });
  let queueReads = 0, archiveWrites = 0;
  await ctx.route('**/*', async route => {
    const r = route.request(), url = new URL(r.url());
    if (url.origin !== ORIGIN) return route.abort();
    if (url.pathname === '/' && r.method() === 'GET') return route.fulfill({ contentType: 'text/html', body: html });
    if (task === 'queue' && url.pathname === '/jobs' && r.method() === 'GET' && url.searchParams.get('team') === 'Alpha') {
      if (++queueReads === 1) return route.fulfill({ json: Array.from({length: 12}, (_, i) => ({
        id: 'Alpha' + i, label: 'Alpha Task ' + (i + 1), fetchedAt: i,
      })) });
      await gate.promise;
      return route.fulfill({ status:500, body:'fixture failure' });
    }
    if (task === 'archive' && url.pathname === '/archive' && r.method() === 'POST') {
      if (++archiveWrites === 1) {
        await gate.promise;
        return route.fulfill({ status:503, json:{ok:false} });
      }
      return route.fulfill({ json:{ok:true} });
    }
    return route.abort();
  });
  await ctx.routeWebSocket('**/*', socket => socket.close());
  const page = await ctx.newPage();
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on('pageerror', error => errors.push(error));
  async function shot(state, reducedMotion = 'no-preference') {
    assert.ok(TASKS[task].states.includes(state));
    await settled(page);
    if (errors.length) throw new Error('runtime error');
    const filename = contextInfo.width + '-' + state + '.png';
    const pixels = await page.screenshot({
      path: join(out, filename), caret: 'hide', animations: 'disabled', scale: 'css', timeout: 4000,
    });
    assets.push({ ...contextInfo, state, reducedMotion, status: 'captured', file: filename,
      sha256: createHash('sha256').update(pixels).digest('hex') });
  }
  try {
    await page.goto(ORIGIN + '/', { timeout: 4500 });
    await ({ overlay, queue, archive }[task])(page, shot, gate);
    if (errors.length) throw new Error('runtime error');
    return true;
  } catch {
    for (const state of TASKS[task].states) {
      if (assets.some(x => x.width === contextInfo.width && x.state === state)) continue;
      assets.push({ ...contextInfo, state, status:'not_captured', file:null });
    }
    return false;
  } finally {
    gate.resolve();
    await ctx.close();
  }
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { fixture: { type: 'string' }, case: { type: 'string' }, engine: { type: 'string', default: 'chromium' } },
  });
  const [task, out] = positionals;
  if (!Object.hasOwn(TASKS, task) || !out || positionals.length !== 2 || !Object.hasOwn(engines, values.engine)) {
    throw new Error('Usage: node benchmarks/capture.cjs overlay|queue|archive new-output-dir [--case c01 --fixture path] [--engine chromium|webkit]');
  }
  if (Boolean(values.fixture) !== Boolean(values.case) || (values.case && !/^c(0[1-9]|1[0-8])$/.test(values.case))) {
    throw new Error('Use a reviewed fixture with an opaque case ID, or omit both to capture the reference.');
  }
  const input = values.fixture ? resolve(values.fixture) : join(__dirname, TASKS[task].reference);
  const html = await fs.readFile(input, 'utf8');
  await fs.mkdir(out); // Fail on an old directory rather than mix stale images with new ones.
  const browser = await engines[values.engine].launch({ executablePath: values.engine === 'chromium' ?
    (process.env.CHROMIUM_EXECUTABLE || process.env.CHROMIUM_PATH) : undefined });
  const assets = [];
  try {
    let ok = true;
    for (const view of viewports) ok = await capture(browser, task, html, out, view, assets) && ok;
    const manifest = { schema:1, task, case:values.case || null, engine:values.engine,
      browser:browser.version(), locale:'en-US', timezone:'UTC', complete:ok, assets };
    await fs.writeFile(join(out,'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
    console.log(task, values.engine, browser.version(), assets.filter(a => a.status === 'captured').length + '/' + assets.length);
    if (!ok) process.exitCode = 1;
  } finally { await browser.close(); }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
