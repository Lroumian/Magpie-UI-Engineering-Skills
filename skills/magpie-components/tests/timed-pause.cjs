'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

(async () => {
  const url = pathToFileURL(resolve(process.env.TIMED_PAUSE_FIXTURE ||
    resolve(__dirname, '../examples/timed-pause.html'))).href;
  for (const engine of (process.argv.length > 2 ? process.argv.slice(2) : ['chromium'])) {
    const type = { chromium, webkit }[engine];
    if (!type) throw Error('Expected chromium or webkit');
    const browser = await type.launch({ executablePath: engine === 'chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined });
    try {
      for (const width of [320, 960]) {
        const page = await browser.newPage({ viewport: { width, height: 720 }, timezoneId:'Asia/Shanghai' });
        page.setDefaultTimeout(4000);
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.clock.install({time:new Date('2026-12-11T08:59:59Z')});
        await page.clock.pauseAt(new Date('2026-12-11T09:00:00Z'));
        await page.goto(url);
        const state = page.locator('#state'), schedule = page.getByLabel('Pause length');
        const action = page.getByRole('button', {name:'Apply'});
        const read = page.getByRole('button', {name:'Check current state'});
        const info = page.getByRole('status');
        const time = page.locator('#deadline time');
        const slow = page.getByLabel('Delay simulated recovery');
        const step = ms => page.clock.runFor(ms);
        assert.equal(await state.textContent(),'Active');
        await schedule.selectOption('hour');
        await action.press('Enter');
        await action.press('Enter');
        assert.equal(await state.textContent(),'Active','pending does not fake a pause');
        assert.equal(await action.getAttribute('aria-disabled'),'true');
        await step(100);
        assert.equal(await state.textContent(),'Paused until scheduled time');
        assert.equal(await time.getAttribute('datetime'),'2026-12-11T10:00:00.000Z');
        assert.match(await time.textContent(),/18:00.*GMT\+8/);
        assert.equal(await action.evaluate(e=>document.activeElement===e),true);
        await slow.check();
        await read.focus();
        await page.clock.fastForward(3599900);
        assert.equal(await state.textContent(),'Checking whether it resumed','the local clock must not declare recovery');
        await step(150);
        assert.equal(await state.textContent(),'Scheduled time passed; still paused');
        assert.equal(await time.count(),1);
        assert.match(await info.textContent(),/still paused/);
        await slow.uncheck();
        await read.press('Space');
        await step(150);
        assert.equal(await state.textContent(),'Active');
        assert.equal(await time.count(),0);
        assert.equal(await read.evaluate(e=>document.activeElement===e),true);
        await schedule.selectOption('manual');
        await action.press('Enter');
        await step(100);
        assert.equal(await state.textContent(),'Paused until manually resumed');
        assert.equal(await time.count(),0,'manual pause has no invented deadline');
        await page.clock.fastForward(7200000);
        assert.equal(await state.textContent(),'Paused until manually resumed');
        await schedule.selectOption('resume');
        await action.press('Enter');
        await step(100);
        assert.equal(await state.textContent(),'Active');
        await schedule.selectOption('short');
        await action.press('Enter');
        await step(100);
        assert.equal(await state.textContent(),'Paused until scheduled time');
        await page.clock.fastForward(9900);
        assert.equal(await state.textContent(),'Checking whether it resumed');
        await step(150);
        assert.equal(await state.textContent(),'Active','automatic read confirms the short pause ended');
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        assert.deepEqual(errors,[]);
        console.log(engine+' '+width+': pending, deadline confirmation, manual pause, keyboard focus PASS');
        await page.close();
      }
    } finally { await browser.close(); }
  }
})().catch(err=>{console.error(err);process.exitCode=1;});
