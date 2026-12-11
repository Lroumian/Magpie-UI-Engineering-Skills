'use strict';
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');

(async()=>{
  const url=pathToFileURL(resolve(process.env.SERIES_INSPECT_FIXTURE||
    resolve(__dirname,'../examples/series-gaps.html'))).href;
  for(const engine of process.argv.length>2?process.argv.slice(2):['chromium']){
    const type={chromium,webkit}[engine];
    if(!type)throw Error('Expected chromium or webkit');
    const browser=await type.launch({executablePath:engine==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try {
      for(const width of [320,960]){
        const page=await browser.newPage({viewport:{width,height:680}});
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.goto(url);
        const date=page.getByLabel('Inspect date (UTC)');
        const scenario=page.getByLabel('Demo scenario');
        const result=page.locator('#inspected-reading'), marker=page.locator('#inspected-position');
        const row=await page.getByRole('table').locator('tbody tr').first().elementHandle();
        await scenario.focus();
        await page.keyboard.press('Tab');
        assert.equal(await date.evaluate(e=>e===document.activeElement),true);
        await page.evaluate(()=>window.scrollTo(0,55));
        const start=await page.evaluate(()=>scrollY);
        const check=async (day,kind,description)=>{
          assert.equal(await date.inputValue(),String(day));
          assert.equal(await result.getAttribute('data-kind'),kind);
          assert.equal(await result.textContent(),'Dec '+day+' (UTC): '+description);
          assert.equal(await date.evaluate(e=>e===document.activeElement),true);
        };
        const next=async()=>{
          await page.keyboard.press('ArrowDown');
          await page.keyboard.press('Enter');
        };
        await check(5,'measured','42 credits measured.');
        await next();
        await check(6,'measured','0 credits measured.');
        assert.equal(await marker.getAttribute('x1'),await page.locator('circle[data-index="1"]').getAttribute('cx'));
        await next();
        await check(7,'unknown','Report received; value unknown.');
        const gap=+await marker.getAttribute('x1');
        const before=+await page.locator('circle[data-index="1"]').getAttribute('cx');
        const after=+await page.locator('circle[data-index="3"]').getAttribute('cx');
        assert.ok(gap>before&&gap<after,'marker sits on the unknown day, not a nearest measured date');
        await next(); await next();
        await check(9,'missing','No reading received.');
        assert.equal(await page.evaluate(()=>scrollY),start,'moving through days must not scroll the document');
        assert.equal(await row.evaluate(e=>e.isConnected),true,'choosing a date does not rebuild the history table');

        await scenario.selectOption('declining');
        await date.selectOption('12');
        await date.focus();
        await next();
        await check(13,'projected','15 credits projected, not measured.');
        assert.ok(+await marker.getAttribute('x1')>+await page.locator('#cutoff').getAttribute('x1'));
        await scenario.selectOption('unknown');
        await date.focus();
        await check(13,'unavailable','No projection for this date.');
        assert.equal(await marker.getAttribute('display'),'none','do not leave a past marker at a removed point');
        assert.equal(await page.getByRole('table').locator('tbody tr').count(),8);
        assert.deepEqual(errors,[]);
        console.log(engine+' '+width+': keyboard, exact gap and forecast, stable scroll and table PASS');
        await page.close();
      }
    } finally {await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
