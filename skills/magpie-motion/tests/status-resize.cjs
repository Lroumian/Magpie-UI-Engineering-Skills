'use strict';
const assert=require('node:assert/strict');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
(async()=>{
  for(const engine of process.argv.slice(2).length?process.argv.slice(2):['chromium']){
    const browser=await {chromium,webkit}[engine].launch({executablePath:engine==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try{
      const page=await browser.newPage({viewport:{width:900,height:720}});
      page.setDefaultTimeout(2500);
      await page.addInitScript(()=>{
        window.tracks=[];
        const native=Element.prototype.animate;
        Element.prototype.animate=function(...args){
          const a=native.apply(this,args);
          if(this.id==='shell'){
            a.pause();
            a.currentTime=0;
            window.tracks.push(a);
          }
          return a;
        };
      });
      const fixture=pathToFileURL(resolve(process.env.STATUS_RESIZE_FIXTURE||join(__dirname,'../examples/status-retarget.html'))).href;
      await page.goto(fixture);
      const note=page.getByLabel('Draft note');
      await note.fill('Keep this selection');
      await note.press('Home');
      await note.press('Shift+ArrowRight');
      const measurement=()=>page.evaluate(()=>{
        const shell=document.querySelector('#shell'), content=document.querySelector('#status'),note=document.querySelector('#note');
        const a=window.tracks.at(-1);
        return {count:window.tracks.length,live:shell.getAnimations().length,height:shell.getBoundingClientRect().height,
          natural:content.getBoundingClientRect().height,duration:a?.effect.getTiming().duration,
          target:parseFloat(a?.effect.getKeyframes().at(-1).height),focus:document.activeElement===note,
          selection:note.value.slice(note.selectionStart,note.selectionEnd)};
      });
      const advance=ms=>page.evaluate(ms=>{window.tracks.at(-1).currentTime=ms},ms);
      await page.evaluate(()=>document.querySelector('#warning').click());
      const original=await measurement();
      assert.equal(original.count,1);
      await advance(85);
      const prior=await measurement();
      await page.setViewportSize({width:320,height:720});
      await page.waitForFunction(()=>window.tracks.length>=2);
      const narrow=await measurement();
      assert.equal(narrow.count,2);
      assert.equal(narrow.live,1);
      assert.ok(narrow.natural>original.natural+10,'real text wrapping must change the endpoint');
      assert.ok(Math.abs(prior.height-narrow.height)<=1,'resize must continue from the visible height');
      assert.ok(Math.abs(narrow.target-narrow.natural)<=1);
      assert.equal(narrow.duration,original.duration-85,'resize must spend only the remaining playback duration');
      await advance(50);
      const priorSecond=await measurement();
      await page.setViewportSize({width:480,height:720});
      await page.waitForFunction(()=>window.tracks.length>=3);
      const widened=await measurement();
      assert.equal(widened.count,3);
      assert.equal(widened.live,1);
      assert.ok(widened.natural<narrow.natural-10,'second resize must change wrapping in the other direction');
      assert.ok(Math.abs(priorSecond.height-widened.height)<=1,'second resize also begins at the displayed height');
      assert.ok(Math.abs(widened.target-widened.natural)<=1);
      assert.equal(widened.duration,narrow.duration-50);
      assert.equal(widened.focus,true);
      assert.equal(widened.selection,'K');
      const end=await page.evaluate(()=>{
        const a=window.tracks.at(-1),shell=document.querySelector('#shell');
        a.currentTime=a.effect.getTiming().duration-0.001;
        const last=shell.getBoundingClientRect().height;
        a.finish();
        return {last,after:shell.getBoundingClientRect().height};
      });
      await page.waitForFunction(()=>!document.querySelector('#shell').getAnimations().length);
      const settled=await measurement();
      assert.ok(Math.abs(end.last-end.after)<=1 && Math.abs(settled.height-settled.natural)<=1,'finish must not jump to another height');
      assert.equal(settled.count,3,'observer must not restart at cleanup');
      console.log(`PASS ${engine}: 900→320→480px, first-frame deltas ${Math.abs(prior.height-narrow.height).toFixed(2)}/${Math.abs(priorSecond.height-widened.height).toFixed(2)}px, budgets ${original.duration}/${narrow.duration}/${widened.duration}ms`);
      await page.close();
      const fallback=await browser.newPage({viewport:{width:320,height:720}});
      await fallback.addInitScript(()=>{Object.defineProperty(window,'ResizeObserver',{value:undefined})});
      await fallback.goto(fixture);
      await fallback.getByRole('button',{name:'Simulate warning'}).click();
      assert.equal(await fallback.evaluate(()=>document.querySelector('#status').textContent.includes('destination changed')&&
        document.querySelector('#shell').getAnimations().length===0),true,'without ResizeObserver show the status without motion');
      await fallback.close();
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
