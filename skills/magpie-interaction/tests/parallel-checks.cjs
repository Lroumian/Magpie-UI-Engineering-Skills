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
        const page = await browser.newPage({viewport:{width,height:680},reducedMotion:'reduce'});
        try {
          page.setDefaultTimeout(2500);
          await page.clock.install({time:new Date('2000-01-01T00:00:00Z')});
          await page.clock.pauseAt(new Date('2000-01-01T00:01:00Z'));
          const errors=[], requests=[];
          page.on('pageerror',err=>errors.push(err.message));
          page.on('request',req=>{if (/^https?:/.test(req.url())) requests.push(req.url());});
          await page.goto(pathToFileURL(resolve(target)).href);
          const capture=()=>page.evaluate(()=>{
            const statuses=[...document.querySelectorAll('li .state')];
            const progress=document.querySelector('progress');
            return {states:statuses.map(x=>x.textContent), summary:document.querySelector('[role=status]').textContent,
              count:progress.value, max:progress.max, focused:document.activeElement?.id,
              overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};
          });
          await page.evaluate(()=>{
            const summary=document.querySelector('[role=status]');
            window.notices=[];
            window.original=[...document.querySelectorAll('li')];
            new MutationObserver(()=>window.notices.push(summary.textContent)).observe(summary,{childList:true,characterData:true,subtree:true});
          });
          await page.keyboard.press('Tab');
          await page.keyboard.press('Enter');
          let state=await capture();
          assert.deepEqual(state.states,['Checking','Checking','Checking']);
          assert.equal(state.summary,'Checking 3 connections.');
          assert.equal(state.focused,'run');
          await page.clock.runFor(300);
          state=await capture();
          assert.deepEqual(state.states,['Checking','Needs attention','Checking'],'fastest result must appear before the batch ends');
          assert.equal(state.count,1);
          assert.equal(state.summary,'Checking 3 connections.','do not send a live announcement per row');
          await page.keyboard.press('Enter');
          assert.equal((await capture()).count,1,'repeat command must not reset the batch');
          await page.clock.runFor(250);
          state=await capture();
          assert.deepEqual(state.states,['Checking','Needs attention','Passed']);
          assert.equal(state.count,2);
          assert.equal(state.summary,'Checking 3 connections.','do not send a live announcement per row');
          await page.clock.runFor(250);
          state=await capture();
          assert.deepEqual(state.states,['Passed','Needs attention','Passed']);
          assert.equal(state.summary,'3 checks complete: 2 passed, 1 needs attention.');
          assert.equal(state.count,state.max);
          assert.equal(state.focused,'run');
          assert.equal(state.overflow,false);
          assert.deepEqual(await page.evaluate(()=>window.notices),['Checking 3 connections.','3 checks complete: 2 passed, 1 needs attention.']);
          assert.ok(await page.evaluate(()=>[...document.querySelectorAll('li')].every((item,i)=>item===window.original[i])));
          assert.equal(await page.locator('#run').getAttribute('aria-disabled'),null);
          assert.deepEqual(errors,[]);
          assert.deepEqual(requests,[]);
          if(process.env.PARALLEL_SCREENSHOTS) await page.screenshot({path:join(process.env.PARALLEL_SCREENSHOTS,name+'-'+width+'.png'),animations:'allow'});
          console.log(name+' '+width+': out-of-order rows, two live updates, stable focus PASS');
        } finally {await page.close();}
      }
    } finally {await browser.close();}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
