'use strict';
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');

(async()=>{
  const url=pathToFileURL(resolve(process.env.SERIES_GAPS_FIXTURE||
    resolve(__dirname,'../examples/series-gaps.html'))).href;
  for(const engine of process.argv.length>2?process.argv.slice(2):['chromium']){
    const type={chromium,webkit}[engine];
    if(!type)throw Error('Expected chromium or webkit');
    const browser=await type.launch({executablePath:engine==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try {
      for(const width of [320,960])for(const colorScheme of ['light','dark']){
        const page=await browser.newPage({viewport:{width,height:720},colorScheme});
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.goto(url);
        const chart=page.getByRole('img',{name:'Credits by day'});
        const table=page.getByRole('table',{name:'Daily readings (UTC)'});
        const rows=await table.locator('tbody tr').evaluateAll(nodes=>nodes.map(row=>Array.from(row.cells,c=>c.textContent)));
        assert.deepEqual(rows,[
          ['Dec 5','42','Measured'],['Dec 6','0','Measured'],['Dec 7','—','Unknown'],
          ['Dec 8','32','Measured'],['Dec 9','—','No reading'],
          ['Dec 10','17','Measured'],['Dec 11','25','Measured'],['Dec 12','—','Unknown'],
        ]);
        assert.equal(await page.locator('#latest').textContent(),'Unknown','do not silently substitute previous value');
        const dots=await chart.locator('circle').evaluateAll(nodes=>nodes.map(e=>[Number(e.dataset.index),+e.getAttribute('cx'),+e.getAttribute('cy')]));
        assert.deepEqual(dots.map(d=>d[0]),[0,1,3,5,6],'only measured days are plotted; zero remains');
        assert.equal(dots[1][2],+await chart.locator('#baseline').getAttribute('y1'),'zero uses the real zero axis');
        assert.ok(Math.abs((dots[2][1]-dots[1][1])-2*(dots[1][1]-dots[0][1]))<0.1,'gap retains its original time slot');
        const lines=await chart.locator('path.series').evaluateAll(nodes=>nodes.map(e=>e.getAttribute('d')));
        const [a,b,,c,d]=dots;
        const segment=(x,y)=>'M'+x[1]+','+x[2]+' L'+y[1]+','+y[2];
        assert.deepEqual(lines,[segment(a,b),segment(c,d)],'stroke must not bridge unknown or missing slots');
        const key=page.locator('#reading-key');
        assert.match(await key.textContent(),/Unknown.*No reading/s);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        assert.deepEqual(errors,[]);
        console.log(engine+' '+width+' '+colorScheme+': true zero, gaps, timeline, status table PASS');
        await page.close();
      }
    } finally {await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
