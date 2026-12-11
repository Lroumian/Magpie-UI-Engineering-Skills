const assert=require('node:assert/strict');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
(async()=>{
 for(const name of process.argv.slice(2).length?process.argv.slice(2):['chromium']){
  const browser=await {chromium,webkit}[name].launch({executablePath:name==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
  try{
   for(const width of [320,960]){
    const page=await browser.newPage({viewport:{width,height:720},reducedMotion:'reduce'});
    page.setDefaultTimeout(3500);
    try{
     const start=new Date('2025-01-01T00:00:00Z');
     await page.clock.install({time:start});await page.clock.pauseAt(new Date(+start+1000));
     const requests=[];await page.route(/^https?:/,async r=>{requests.push(r.request().url());await r.abort()});
     await page.goto(pathToFileURL(resolve(process.env.UPDATE_STAGES_FIXTURE||join(__dirname,'../examples/update-stages.html'))).href);
     const action=page.locator('#action'),status=page.getByRole('status'),live=page.locator('#live');
     const progress=page.getByRole('progressbar',{name:'Package download'});
     const failure=page.getByRole('checkbox',{name:'Fail package verification'});
     await action.press('Enter');
     await page.clock.runFor(200);
     assert.match(await status.textContent(),/Version 2.2 available/);
     assert.equal(await live.textContent(),'2.1');
     assert.equal(await action.textContent(),'Download update');
     await failure.check();
     await action.press('Enter');
     await page.clock.runFor(310);
     assert.equal(await progress.evaluate(el=>el.value),100);
     assert.match(await status.textContent(),/Verifying downloaded package/);
     assert.equal(await action.getAttribute('aria-disabled'),'true','100% bytes must not unlock restart');
     assert.equal(await live.textContent(),'2.1');
     await page.clock.runFor(400);
     assert.match(await status.textContent(),/Verification failed/);
     assert.equal(await live.textContent(),'2.1');
     await failure.uncheck();
     await action.press('Enter');
     await page.clock.runFor(720);
     assert.match(await status.textContent(),/Ready to restart into 2.2/);
     assert.equal(await live.textContent(),'2.1','staging is not proof of running version');
     assert.equal(await action.textContent(),'Simulate restart');
     await page.clock.runFor(1500);
     assert.equal(await live.textContent(),'2.1','no implicit restart in this fixture');
     const busy=page.getByRole('checkbox',{name:'Simulate active work'});
     const cancel=page.getByRole('button',{name:'Cancel scheduled restart'});
     await busy.check();
     await action.press('Enter');
     assert.match(await status.textContent(),/Waiting for active work/);
     await page.keyboard.press('Tab');
     assert.ok(await cancel.evaluate(el=>el===document.activeElement));
     await page.keyboard.press('Enter');
     assert.match(await status.textContent(),/Restart canceled.*2.2 is still ready/);
     assert.ok(await action.evaluate(el=>el===document.activeElement),'canceled wait returns focus to the restart trigger');
     assert.equal(await cancel.isVisible(),false);
     assert.equal(await live.textContent(),'2.1');
     await page.clock.runFor(100);
     await page.keyboard.press('Enter');
     assert.match(await status.textContent(),/Waiting for active work/);
     await page.clock.runFor(530);
     assert.match(await status.textContent(),/Waiting for active work/,'old idle callback must not start the newly scheduled restart');
     await page.keyboard.press('Tab');
     assert.ok(await cancel.evaluate(el=>el===document.activeElement));
     await page.clock.runFor(90);
     assert.match(await status.textContent(),/Waiting for startup confirmation/);
     assert.equal(await live.textContent(),'2.1');
     await page.clock.runFor(420);
     assert.equal(await live.textContent(),'2.2');
     assert.match(await status.textContent(),/Running 2.2 confirmed/);
     assert.ok(await action.evaluate(el=>el===document.activeElement));
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
     // Fresh page preserves the original non-busy path.
     await page.reload();
     await action.press('Enter');
     await page.clock.runFor(200);
     await action.press('Enter');
     await page.clock.runFor(720);
     await action.press('Enter');
     assert.match(await status.textContent(),/Waiting for startup confirmation/);
     assert.equal(await cancel.isVisible(),false);
     await page.clock.runFor(420);
     assert.equal(await live.textContent(),'2.2');
     assert.deepEqual(requests,[]);
     console.log(name,browser.version(),width,'available, complete bytes, verification failure/retry, ready, cancel/reschedule and confirmed startup');
    }finally{await page.close();}
   }
  }finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
