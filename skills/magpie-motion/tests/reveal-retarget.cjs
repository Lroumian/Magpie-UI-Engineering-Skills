'use strict';
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');

(async()=>{
  const url=pathToFileURL(resolve(process.env.REVEAL_RETARGET_FIXTURE||
    resolve(__dirname,'../../magpie-interaction/examples/intentional-reveal.html'))).href;
  for(const engine of process.argv.length>2?process.argv.slice(2):['chromium']){
    const type={chromium,webkit}[engine];
    if(!type)throw Error('Expected chromium or webkit');
    const browser=await type.launch({executablePath:engine==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try {
      for(const width of [320,960]){
        const page=await browser.newPage({viewport:{width,height:760},reducedMotion:'no-preference'});
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.clock.install({time:new Date('2026-12-11T11:00:00Z')});
        await page.clock.pauseAt(new Date('2026-12-11T11:00:01Z'));
        await page.goto(url);
        const pane=page.locator('#jobs'), locate=page.getByRole('button',{name:'Locate current item'});
        const scroll=()=>pane.evaluate(e=>e.scrollTop);
        const focus=()=>page.evaluate(()=>document.activeElement.id);
        const choose=async id=>{
          await page.evaluate(id=>window.dispatchEvent(new CustomEvent('queue-highlight',{detail:id})),id);
          await locate.press('Enter');
        };
        const visible=id=>page.evaluate(id=>{
          const pane=document.querySelector('#jobs');
          const sticky=document.querySelector('#job-bar').getBoundingClientRect();
          const row=document.getElementById(id).getBoundingClientRect();
          return row.top>=sticky.bottom+1 && row.bottom<=pane.getBoundingClientRect().top+pane.clientTop+pane.clientHeight+1;
        },id);
        await page.getByLabel('Smooth locate').check();
        await choose('job-26');
        await page.clock.runFor(128);
        const moving=await scroll();
        assert.ok(moving>600);
        await choose('job-3');
        assert.equal(await scroll(),moving,'replacement starts at the current position');
        assert.equal(await focus(),'jobs');
        await page.clock.runFor(16);
        const first=await scroll();
        assert.ok(first<=moving&&first>moving-200,'replacement first frame must continue from current scroll');
        await page.clock.runFor(154);
        assert.equal(await focus(),'jobs','first target deadline cannot claim focus');
        await page.clock.runFor(130);
        assert.equal(await focus(),'job-3');
        assert.equal(await visible('job-3'),true);

        await pane.evaluate(e=>e.scrollTop=0);
        await choose('job-20');
        await page.clock.runFor(95);
        await page.evaluate(()=>{
          document.querySelector('#jobs').style.maxBlockSize='175px';
          document.querySelector('#job-bar').style.minBlockSize='74px';
        });
        await page.clock.runFor(205);
        assert.equal(await focus(),'job-20','resize must not reset the completion budget');
        assert.equal(await visible('job-20'),true,'new sticky height must not cover the final focus');
        assert.deepEqual(errors,[]);
        console.log(engine+' '+width+': retarget, original resize deadline and sticky clearance PASS');
        await page.close();
      }
    } finally {await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
