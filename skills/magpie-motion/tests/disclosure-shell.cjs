const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { launchMotionBrowser } = require('./launch-browser.cjs');

(async () => {
 const browser = await launchMotionBrowser();
 try {
  const page = await browser.newPage({ viewport: { width:760, height:640 } });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(pathToFileURL(resolve(process.env.DISCLOSURE_SHELL_FIXTURE ||
    join(__dirname,'../examples/disclosure-shell.html'))).href);
  await page.getByRole('button', {name:'Edit retention'}).click();
  const sample = await page.evaluate(async () => {
   const modal = document.querySelector('dialog');
   const clip = document.querySelector('#clip');
   const toggle = document.querySelector('#toggle');
   const content = document.querySelector('#options');
   const heights = () => [modal,clip].map(e => e.getBoundingClientRect().height);
   const pair = () => [modal,clip].map(e => e.getAnimations()[0]);
   async function mark(ms) {
    const animations = pair();
    if (animations.some(a => !a)) throw new Error('expected coordinated shell and fold tracks');
    for (const a of animations) a.pause();
    await Promise.all(animations.map(a => a.ready));
    for (const a of animations) a.currentTime = ms;
    return animations;
   }
   const rest = heights();
   toggle.click();
   const entering = await mark(72);
   const before = heights();
   toggle.click();
   const exiting = await mark(0);
   const after = heights();
   const durations = exiting.map(a => a.effect.getTiming().duration);
   for (const a of exiting) a.currentTime = 80;
   const beforeReopen = heights();
   toggle.click();
   const reopened = await mark(0);
   const afterReopen = heights();
   for (const a of reopened) a.finish();
   await Promise.all(reopened.map(a => a.finished));
   await Promise.resolve();
   return {
    rest, before, after, beforeReopen, afterReopen, durations,
    cancelled: [...entering,...exiting].every(a => a.playState === 'idle'),
    open: !content.hidden && !content.inert && toggle.getAttribute('aria-expanded') === 'true',
   };
  });
  assert.ok(sample.before.every((h,i) => h > sample.rest[i] + 8), 'both surfaces grow');
  const continuous = (a,b) => a.every((h,i) => Math.abs(h-b[i]) <= 2);
  assert.ok(continuous(sample.before,sample.after), 'closing continues from visible geometry: '+JSON.stringify(sample));
  assert.ok(continuous(sample.beforeReopen,sample.afterReopen), 'reopening continues from visible geometry: '+JSON.stringify(sample));
  assert.deepEqual(sample.durations, [240,240], 'one timing contract for shell and fold');
  assert.ok(sample.cancelled && sample.open, 'obsolete animations cannot hide the reopened fold');
  const option = page.getByLabel('Keep detailed history');
  await option.focus();
  await page.evaluate(() => document.querySelector('#toggle').click());
  assert.ok(await page.locator('#toggle').evaluate(e => e === document.activeElement), 'fold returns focus before hiding');
  assert.ok(await page.locator('#options').evaluate(e => e.inert), 'closing body is inert immediately');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(() => document.querySelector('#options').hidden && !document.getAnimations().length);
  await page.setViewportSize({width:360,height:360});
  await page.locator('#toggle').click();
  assert.equal(await page.locator('#options').evaluate(e => e.hidden), false);
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0, 'reduced motion settles synchronously');
  const frame = await page.locator('dialog').evaluate(e => ({
   shellFits: e.getBoundingClientRect().height < innerHeight,
   scrolls: e.scrollHeight > e.clientHeight,
   pageFits: document.documentElement.scrollWidth === innerWidth,
  }));
  assert.ok(frame.shellFits && frame.scrolls && frame.pageFits, JSON.stringify(frame));
  await page.keyboard.press('Escape');
  assert.ok(await page.getByRole('button', {name:'Edit retention'}).evaluate(e => e === document.activeElement), 'native dialog returns focus on Escape');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.setViewportSize({width:760,height:640});
  await page.reload();
  await page.getByRole('button',{name:'Edit retention'}).click();
  const early = await page.evaluate(() => {
   document.querySelector('#toggle').click();
   const sawMotion = document.querySelector('dialog').getAnimations().length > 0;
   const field = document.querySelector('#options input');
   field.focus();
   return {sawMotion, focused:field === document.activeElement, settled:!document.getAnimations().length};
  });
  assert.deepEqual(early, {sawMotion:true, focused:true, settled:true}, 'early keyboard focus is never clipped by the fold');
  assert.deepEqual(errors, []);
  console.log('PASS: coordinated height, both reversals ≤2 CSS px, focus, reduced motion and narrow internal scrolling');
 } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
