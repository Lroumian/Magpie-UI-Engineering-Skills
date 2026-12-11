'use strict';
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');

(async()=>{
  const url=pathToFileURL(resolve(process.env.SERIES_FORECAST_FIXTURE||
    resolve(__dirname,'../examples/series-gaps.html'))).href;
  for(const engine of process.argv.length>2?process.argv.slice(2):['chromium']){
    const type={chromium,webkit}[engine];
    if(!type)throw Error('Expected chromium or webkit');
    const browser=await type.launch({executablePath:engine==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try {
      for(const width of [320,960])for(const colorScheme of ['light','dark']){
        const page=await browser.newPage({viewport:{width,height:760},colorScheme});
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.goto(url);
        const chart=page.getByRole('img',{name:'Credits by day'});
        const select=page.getByLabel('Demo scenario');
        const forecast=chart.locator('.forecast');
        const note=page.locator('#forecast-note');
        assert.equal(await forecast.count(),0);
        assert.match(await note.textContent(),/Latest reading is unknown/);

        await select.focus();
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('Enter');
        assert.equal(await select.inputValue(),'declining','keyboard can reveal the projection');
        assert.equal(await select.evaluate(e=>e===document.activeElement),true);
        const proof=await chart.evaluate(svg=>{
          const path=svg.querySelector('.forecast');
          if(!path)return null;
          const last=svg.querySelector('circle[data-index="7"]');
          const numbers=d=>d.match(/-?\d+(?:\.\d+)?/g).map(Number);
          return {
            forecast:numbers(path.getAttribute('d')),
            cutoff:[+last.getAttribute('cx'),+last.getAttribute('cy')],
            cutoffLine:+svg.querySelector('#cutoff').getAttribute('x1'),
            histories:[...svg.querySelectorAll('path.series')].map(e=>numbers(e.getAttribute('d'))),
            historicalDots:[...svg.querySelectorAll('circle')].map(e=>+e.dataset.index),
            dash:getComputedStyle(path).strokeDasharray,
          };
        });
        assert.ok(proof);
        assert.notEqual(proof.dash,'none','forecast is visually distinguished even without color');
        assert.deepEqual(proof.forecast.slice(0,2),proof.cutoff,'forecast starts at latest measurement');
        assert.equal(proof.cutoffLine,proof.cutoff[0]);
        assert.ok(proof.forecast[2]>proof.cutoff[0]);
        assert.deepEqual(proof.historicalDots,[0,1,3,5,6,7],'projection cannot fill historical gaps or create measured dots');
        assert.ok(proof.histories.flatMap(p=>p.filter((_,i)=>i%2===0)).every(x=>x<=proof.cutoff[0]));
        assert.match(await note.textContent(),/Projected.*5 credits on Dec 15.*not a measurement/);
        assert.equal(await page.getByRole('table').locator('tbody tr').count(),8);
        assert.equal(await page.getByRole('table').getByText('Dec 15').count(),0);

        await select.selectOption('exhausted');
        assert.equal(await forecast.count(),0,'a real zero does not generate a future line');
        assert.match(await note.textContent(),/already at zero/);
        await select.selectOption('gap');
        assert.equal(await forecast.count(),0,'cannot infer pace across a terminal historical gap');
        assert.match(await note.textContent(),/two consecutive readings/);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        assert.deepEqual(errors,[]);
        console.log(engine+' '+width+' '+colorScheme+': forecast boundary, non-color cue, three withholding states PASS');
        await page.close();
      }
    } finally {await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
