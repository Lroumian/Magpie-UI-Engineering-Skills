const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { launchMotionBrowser } = require('./launch-browser.cjs');

(async () => {
  const browser = await launchMotionBrowser();
  try {
    const page = await browser.newPage({viewport:{width:360,height:420}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(5000);
    const fixture = process.env.DISCLOSURE_SHELL_FIXTURE ||
      join(__dirname,'../examples/disclosure-shell.html');
    await page.goto(pathToFileURL(resolve(fixture)).href);
    const choice = page.getByLabel('Motion style');
    assert.equal(await choice.count(), 1, 'a user can choose the lighter motion policy');
    await choice.selectOption('light');
    await page.getByRole('button',{name:'Edit retention'}).click();
    const initial = await page.evaluate(async () => {
      const toggle=document.querySelector('#toggle'), modal=document.querySelector('dialog');
      const clip=document.querySelector('#clip'), fields=document.querySelector('#options');
      toggle.click();
      const height=modal.getBoundingClientRect().height;
      const tracks=modal.getAnimations({subtree:true});
      const measured=tracks.map(a => ({
        cue:a.effect.target.classList.contains('cue'),
        keys:[...new Set(a.effect.getKeyframes().flatMap(k => Object.keys(k).filter(x =>
          !['offset','computedOffset','easing','composite'].includes(x))))].sort()
      }));
      const immediate=!fields.hidden && !fields.inert;
      const internal=modal.scrollHeight>modal.clientHeight;
      const shellMoving=modal.getAnimations().length+clip.getAnimations().length;
      await Promise.all(tracks.map(a => a.finished.catch(() => {})));
      return {measured,immediate,internal,shellMoving,height,settledHeight:modal.getBoundingClientRect().height};
    });
    assert.deepEqual(initial.measured,[{cue:true,keys:['transform']}], 'light mode must animate only cue transform');
    assert.equal(initial.shellMoving,0,'light mode never animates geometry');
    assert.ok(initial.immediate && initial.internal, 'content is immediately usable and scrolls inside the shell');
    assert.equal(initial.height,initial.settledHeight,'shell starts at its final height');
    const toggle=page.locator('#toggle');
    await toggle.focus();
    await page.keyboard.press('Tab');
    assert.ok(await page.getByLabel('Keep detailed history').evaluate(e=>document.activeElement===e));
    await page.evaluate(() => document.querySelector('#toggle').click());
    assert.ok(await toggle.evaluate(e => e===document.activeElement));
    assert.ok(await page.locator('#options').evaluate(e => e.hidden && e.inert));
    const rapid=await page.evaluate(() => {
      const toggle=document.querySelector('#toggle');
      toggle.click(); toggle.click(); toggle.click();
      return toggle.getAttribute('aria-expanded')==='true' && !document.querySelector('#options').hidden;
    });
    assert.ok(rapid,'final intent wins without waiting for decorative motion');
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.evaluate(() => document.querySelector('#toggle').click());
    assert.equal(await page.evaluate(() => document.getAnimations().length),0,'reduced motion disables the light cue too');
    await page.keyboard.press('Escape');
    await page.setViewportSize({width:360,height:220});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await choice.selectOption('height');
    await page.getByRole('button',{name:'Edit retention'}).click();
    const capped=await page.evaluate(() => {
      const modal=document.querySelector('dialog');
      document.querySelector('#toggle').click();
      return [modal.getAnimations().length,document.querySelector('#clip').getAnimations().length];
    });
    assert.deepEqual(capped,[0,1],'already-capped shell must not animate a no-op height track');
    assert.deepEqual(errors,[]);
    console.log('PASS: instant layout, transform-only cue, keyboard, rapid toggles, reduced motion and capped-shell no-op');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
