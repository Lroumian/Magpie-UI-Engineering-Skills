const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

(async () => {
  const target = process.env.PARALLEL_CHECKS_FIXTURE || join(__dirname,'../examples/parallel-checks.html');
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['chromium']) {
    const engine = {chromium,webkit}[name];
    if (!engine) throw Error('Expected chromium or webkit');
    const browser = await engine.launch({executablePath:name==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try {
      for (const width of [320,960]) {
        const page = await browser.newPage({viewport:{width,height:700}});
        try {
          await page.clock.install({time:new Date('2000-01-01T00:00:00Z')});
          await page.clock.pauseAt(new Date('2000-01-01T00:01:00Z'));
          await page.goto(pathToFileURL(resolve(target)).href);
          assert.equal(await page.locator('#cancel').count(),1,'cancel action missing');
          const snapshot=()=>page.evaluate(()=>({
            rows:[...document.querySelectorAll('li .state')].map(el=>el.textContent),
            summary:document.querySelector('[role=status]').textContent,
            count:document.querySelector('progress').value,
            active:document.activeElement.id,
            cancelDisabled:document.querySelector('#cancel').getAttribute('aria-disabled'),
            runDisabled:document.querySelector('#run').getAttribute('aria-disabled'),
            retryDisabled:document.querySelector('#retry').getAttribute('aria-disabled'),
          }));
          const key=k=>page.keyboard.press(k);
          await key('Tab');await key('Enter');
          await page.clock.runFor(300);
          assert.equal((await snapshot()).count,1);
          await key('Tab');await key('Tab');await key('Enter');
          let s=await snapshot();
          assert.deepEqual(s.rows,['Canceled','Needs attention','Canceled']);
          assert.equal(s.summary,'Canceled. 1 of 3 checks finished.');
          assert.equal(s.active,'cancel');
          assert.equal(s.cancelDisabled,'true');
          await key('Shift+Tab');await key('Shift+Tab');await key('Enter');
          await page.clock.runFor(260);
          s=await snapshot();
          assert.deepEqual(s.rows,['Checking','Needs attention','Checking'],'old row response mutated the new batch');
          assert.equal(s.count,1,'old row advanced progress');
          await page.clock.runFor(260);
          s=await snapshot();
          assert.equal(s.summary,'Checking 3 connections.','old batch emitted a completion summary');
          assert.equal(s.runDisabled,'true','old batch unlocked the active run');
          assert.deepEqual(s.rows,['Checking','Needs attention','Passed']);
          assert.equal(s.count,2);
          await page.clock.runFor(250);
          s=await snapshot();
          assert.deepEqual(s.rows,['Passed','Needs attention','Passed']);
          assert.equal(s.summary,'3 checks complete: 2 passed, 1 needs attention.');
          await key('Tab');await key('Enter');await key('Tab');await key('Enter');
          const canceledRetry=await snapshot();
          assert.deepEqual(canceledRetry.rows,['Passed','Needs attention','Passed'],'canceled retry should restore its preceding failure');
          assert.equal(canceledRetry.retryDisabled,null);
          await page.clock.runFor(350);
          assert.deepEqual(await snapshot(),canceledRetry,'old retry changed the restored failure');
          await key('Shift+Tab');await key('Enter');
          await page.clock.runFor(350);
          assert.deepEqual((await snapshot()).rows,['Passed','Passed','Passed']);
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
          console.log(name+' '+width+': late row and summary ignored; canceled retry preserved PASS');
        } finally {await page.close();}
      }
    } finally {await browser.close();}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
