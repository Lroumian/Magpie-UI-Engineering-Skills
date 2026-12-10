const assert = require('node:assert/strict');
const { resolve, join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit, firefox } = require('playwright');

const active = locator => locator.evaluate(el => document.activeElement === el);
const state = panel => panel.evaluate(el => ({
  hidden: el.hidden, inert: el.inert, tracks: el.getAnimations().length,
  transform: getComputedStyle(el).transform, width: el.getBoundingClientRect().width, layoutWidth: el.offsetWidth
}));

async function freeze(panel) {
  const value = await panel.evaluate(el => {
    const run = el.getAnimations()[0];
    if (!run) return null;
    run.pause();
    run.currentTime = run.effect.getComputedTiming().duration * .35;
    return { time: run.currentTime, transform: getComputedStyle(el).transform };
  });
  assert.ok(value?.time > 0 && value.transform !== 'none', 'a genuine transform is active at 35%');
}

async function mode(page, reducedMotion) {
  await page.evaluate(() => {
    window.testMediaChanged = false;
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',
      () => { window.testMediaChanged = true; }, { once: true });
  });
  await page.emulateMedia({ reducedMotion });
  await page.waitForFunction(() => window.testMediaChanged);
}

(async () => {
  const engine = process.env.MOTION_BROWSER || 'chromium';
  const type = { chromium, webkit, firefox }[engine];
  if (!type) throw new Error('unknown engine: ' + engine);
  const browser = await type.launch({ executablePath: engine === 'chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 620 }, reducedMotion: 'no-preference' });
    page.setDefaultTimeout(3000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(resolve(process.env.REDUCED_LIVE_FIXTURE ||
      join(__dirname, '../examples/anchored-overlay.html'))).href);
    const source = page.getByRole('button', { name: '打开概览' });
    const panel = page.locator('#overlay');
    const done = page.getByRole('button', { name: '关闭' });
    const local = page.getByRole('checkbox', { name: '减少动效（本页）' });
    await source.press('Enter');
    await freeze(panel);
    await done.focus();
    await mode(page, 'reduce');
    let s = await state(panel);
    assert.deepEqual([s.hidden, s.inert, s.tracks, s.transform], [false, false, 0, 'none'],
      'system reduction settles the in-flight opening');
    assert.ok(Math.abs(s.width - s.layoutWidth) <= 1, 'visible geometry equals final layout');
    assert.equal(await source.getAttribute('aria-expanded'), 'true');
    assert.equal(await active(done), true, 'preference change does not steal focus from the open panel');
    await mode(page, 'no-preference');
    assert.equal((await state(panel)).tracks, 0, 'turning motion back on does not replay opening');

    await done.press('Enter');
    await freeze(panel);
    assert.equal(await active(source), true, 'closing restores focus before making contents inert');
    await mode(page, 'reduce');
    s = await state(panel);
    assert.deepEqual([s.hidden, s.inert, s.tracks], [true, true, 0],
      'system reduction settles the in-flight closing');
    assert.equal(await source.getAttribute('aria-expanded'), 'false');
    assert.equal(await active(source), true, 'settle retains the already-restored focus');
    await source.press('Enter');
    assert.equal((await state(panel)).tracks, 0, 'system reduction blocks even with local preference unchecked');
    await source.press('Enter');
    await mode(page, 'no-preference');

    await source.press('Enter');
    await freeze(panel);
    await local.focus();
    await page.keyboard.press('Space');
    assert.equal(await local.isChecked(), true, 'actual keyboard toggles local reduction');
    s = await state(panel);
    assert.deepEqual([s.hidden, s.inert, s.tracks, s.transform], [false, false, 0, 'none'],
      'local reduction settles the in-flight opening');
    assert.equal(await active(local), true, 'settle leaves focus on the changed preference');
    await page.getByRole('button', { name: '更换内容' }).press('Enter');
    s = await state(panel);
    assert.deepEqual([s.tracks, s.width], [0, 420], 'resize cannot restart a discarded track');
    await source.press('Enter');
    assert.equal((await state(panel)).hidden, true, 'local reduction also applies to a new close');
    await local.focus();
    await page.keyboard.press('Space');
    assert.equal((await state(panel)).tracks, 0, 'local opt-out stays idle');
    await source.press('Enter');
    await freeze(panel);
    assert.deepEqual(errors, []);
    console.log('PASS ' + engine + ' ' + browser.version() +
      ': live system enter/exit, local override, focus, no replay, no resize restart');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
