'use strict';
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {setTimeout:delay}=require('node:timers/promises');
const {chromium,webkit}=require('playwright');

(async()=>{
  const url=pathToFileURL(resolve(process.env.REVEAL_HANDOFF_FIXTURE||
    resolve(__dirname,'../../magpie-interaction/examples/intentional-reveal.html'))).href;
  for(const engine of process.argv.length>2?process.argv.slice(2):['chromium']){
    const type={chromium,webkit}[engine];
    if(!type)throw Error('Expected chromium or webkit');
    const browser=await type.launch({executablePath:engine==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try {
      for(const width of [320,960]){
        const page=await browser.newPage({viewport:{width,height:720},reducedMotion:'no-preference'});
        page.setDefaultTimeout(5000);
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.clock.install({time:new Date('2026-12-11T10:30:00Z')});
        await page.clock.pauseAt(new Date('2026-12-11T10:30:01Z'));
        await page.goto(url);
        const mode=page.getByLabel('Smooth locate');
        const locate=page.getByRole('button',{name:'Locate current item'});
        const pane=page.locator('#jobs');
        const edit=page.getByLabel('Operator note');
        const scroll=()=>pane.evaluate(e=>e.scrollTop);
        const focused=()=>page.evaluate(()=>document.activeElement.id);
        const select=id=>page.evaluate(id=>window.dispatchEvent(new CustomEvent('queue-highlight',{detail:id})),id);
        const start=async()=>{
          // An engine may still be moving the previous native PageUp.
          // A fresh document keeps that native trajectory out of this case.
          await page.reload();
          await mode.check();
          await pane.evaluate(e=>e.scrollTop=0);
          await select('job-22');
          await locate.press('Enter');
        };
        await start();
        assert.equal(await scroll(),0,'no jump before the first animation frame');
        assert.equal(await focused(),'jobs');
        await page.clock.runFor(80);
        const middle=await scroll();
        assert.ok(middle>20,'smooth path actually advances');
        await page.clock.runFor(340);
        const finish=await scroll();
        assert.ok(finish>middle+20);
        assert.equal(await focused(),'job-22','completion focuses the now-visible target');

        for(const input of ['wheel','PageUp']){
          await start();
          await page.clock.runFor(80);
          const mid=await scroll();
          const outer=await page.evaluate(()=>scrollY);
          if(input==='wheel'){
            const b=await pane.boundingBox();
            await pane.evaluate(e=>{window.wheelDelivered=new Promise(resolve=>
              e.addEventListener('wheel',event=>resolve(event.isTrusted),{once:true}));});
            await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
            await page.mouse.wheel(0,-85);
            const trusted=await Promise.race([page.evaluate(()=>window.wheelDelivered),delay(1200,false,{ref:false})]);
            assert.equal(trusted,true,'wheel event reaches the animated pane');

          } else await page.keyboard.press('PageUp');
          await page.clock.runFor(340);
          for(let i=0;i<40 && await scroll()>mid-8;i++)await delay(25);
          const handoff=await scroll();
          assert.ok(handoff<mid-8,input+' must move the pane away from the animation destination: '+[mid,handoff,await focused()]);
          assert.equal(await focused(),'jobs',input+' must not be followed by stale target focus');
          await page.clock.runFor(340);
          assert.ok(await scroll()<mid,input+' control is not overwritten by later frames');
          assert.equal(await page.evaluate(()=>scrollY),outer);
        }

        await start();
        await page.clock.runFor(80);
        await page.keyboard.press('Tab');
        assert.equal(await edit.evaluate(e=>e===document.activeElement),true,'Tab can leave the traveling pane');
        const left=await scroll();
        await page.clock.runFor(340);
        assert.equal(await scroll(),left,'moving focus out cancels remaining frames');
        assert.equal(await focused(),'note');

        await start();
        await page.clock.runFor(80);
        await page.emulateMedia({reducedMotion:'reduce'});
        for(let i=0;i<40 && await focused()!=='job-22';i++)await delay(25);
        assert.equal(await focused(),'job-22','changing preference settles active locate');
        assert.equal(await scroll(),finish);
        await start();
        assert.equal(await focused(),'job-22','reduced motion starts immediately');
        assert.equal(await scroll(),finish);
        assert.deepEqual(errors,[]);
        console.log(engine+' '+width+': wheel and keyboard takeover, Tab release, live reduced-motion PASS');
        await page.close();
      }
    } finally { await browser.close(); }
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
