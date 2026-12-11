'use strict';
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');

(async()=>{
  const url=pathToFileURL(resolve(process.env.OPS_COMPOSITION_FIXTURE||
    resolve(__dirname,'../examples/ops-composition.html'))).href;
  for(const engine of process.argv.length>2?process.argv.slice(2):['chromium']){
    const type={chromium,webkit}[engine];
    if(!type)throw Error('Expected chromium or webkit');
    const browser=await type.launch({executablePath:engine==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try {
      for(const width of [320,960])for(const colorScheme of ['light','dark']){
        const page=await browser.newPage({viewport:{width,height:710},colorScheme});
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.goto(url);
        const list=page.getByRole('region',{name:'Event history'});
        const watched=page.getByRole('button',{name:/^Event 18/});
        const original=await watched.elementHandle();
        const date=page.getByLabel('Choose a day'), note=page.getByLabel('Operator note');
        const reading=page.locator('#reading'), summary=page.locator('#latest');
        const chart=page.getByRole('img',{name:'Credits trend'});
        const refresh=()=>page.evaluate(()=>window.dispatchEvent(new Event('ops-demo-refresh')));
        await date.selectOption('2'); await note.fill('Do not close the ticket');
        assert.equal(await reading.textContent(),'Day 2: 0 measured');
        assert.equal(await summary.textContent(),'Latest: unknown');
        await watched.focus();
        assert.equal(await watched.evaluate(e=>document.activeElement===e),true);
        const measure=()=>watched.evaluate(e=>{
          const pane=e.closest('#feed');
          return {outer:scrollY,anchor:e.getBoundingClientRect().top-pane.getBoundingClientRect().top};
        });
        const first=await measure();
        assert.ok(first.anchor>=-2 && first.anchor<220,'selected row is in the list viewport');
        await refresh();
        await refresh(); // the same event ID must not append another row
        await page.evaluate(()=>new Promise(requestAnimationFrame));
        assert.equal(await list.getByText('Balance sample arrived').count(),1);
        assert.equal(await original.evaluate(e=>e===document.activeElement),true,'refresh retains the focused node');
        const second=await measure();
        assert.equal(second.outer,first.outer);
        assert.ok(Math.abs(second.anchor-first.anchor)<=2,'refresh preserves the anchor offset');
        assert.equal(await note.inputValue(),'Do not close the ticket');
        assert.equal(await date.inputValue(),'2');
        assert.equal(await reading.textContent(),'Day 2: 0 measured');
        assert.equal(await summary.textContent(),'Latest: 12 credits');
        assert.equal(await chart.locator('[data-day="6"]').count(),1,'a real sample resumes the series');
        assert.equal(await chart.locator('[data-day="3"]').count(),0,'unrelated historical gap remains');
        await page.keyboard.press('Enter');
        assert.equal(await date.inputValue(),'3','only the explicit row command changes inspected day');
        assert.equal(await reading.textContent(),'Day 3: unknown');
        assert.equal(await original.evaluate(e=>e===document.activeElement),true);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        assert.deepEqual(errors,[]);
        console.log(engine+' '+width+' '+colorScheme+': coherent snapshot, stable focus, scroll and draft PASS');
        await page.close();
      }
    } finally {await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
