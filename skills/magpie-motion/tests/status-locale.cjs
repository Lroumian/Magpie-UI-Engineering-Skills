'use strict';
const assert=require('node:assert/strict');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
(async()=>{
  for(const engine of process.argv.slice(2).length?process.argv.slice(2):['chromium']){
    const browser=await {chromium,webkit}[engine].launch({executablePath:engine==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try{
      const page=await browser.newPage({viewport:{width:420,height:760}});
      page.setDefaultTimeout(2000);
      await page.addInitScript(()=>{
        window.tracks=[];
        const native=Element.prototype.animate;
        Element.prototype.animate=function(...args){
          const a=native.apply(this,args);
          if(this.id==='shell'){a.pause();a.currentTime=0;window.tracks.push(a)}
          return a;
        };
      });
      await page.goto(pathToFileURL(resolve(process.env.STATUS_LOCALE_FIXTURE||join(__dirname,'../examples/status-retarget.html'))).href);
      const note=page.getByLabel('Draft note');
      await note.fill('A pending draft');
      await note.press('Home');
      await note.press('Shift+ArrowRight');
      const measures=await page.evaluate(()=>{
        const status=document.querySelector('#status'),shell=document.querySelector('#shell');
        document.querySelector('#warning').click();
        const initial=window.tracks.at(-1);
        initial.currentTime=85;
        const before=shell.getBoundingClientRect().height;
        const picker=document.querySelector('#locale');
        picker.value='de';
        picker.dispatchEvent(new Event('change',{bubbles:true}));
        const next=window.tracks.at(-1);
        next.currentTime=0;
        return {before,now:shell.getBoundingClientRect().height,language:status.lang,text:status.textContent,
          count:window.tracks.length,live:shell.getAnimations().length,duration:next.effect.getTiming().duration};
      });
      assert.equal(measures.language,'de');
      assert.match(measures.text,/Sicherungsziel/);
      assert.equal(measures.count,2);
      assert.equal(measures.live,1);
      assert.equal(measures.duration,145,'translation of the current status must not restart the time budget');
      assert.ok(Math.abs(measures.before-measures.now)<=1,'translation preserves the current rendered height');
      await page.evaluate(()=>{
        window.tracks.at(-1).currentTime=65;
        document.querySelector('#status').style.fontSize='34px';
      });
      await page.waitForFunction(()=>window.tracks.length>2||!document.querySelector('#shell').getAnimations().length);
      const large=await page.evaluate(()=>{
        const status=document.querySelector('#status'),shell=document.querySelector('#shell'),note=document.querySelector('#note');
        const style=getComputedStyle(status);
        return {count:window.tracks.length,height:status.getBoundingClientRect().height,shell:shell.getBoundingClientRect().height,
          threshold:6*parseFloat(style.lineHeight)+parseFloat(style.paddingTop)+parseFloat(style.paddingBottom),
          focused:document.activeElement===note,selection:note.value.slice(note.selectionStart,note.selectionEnd)};
      });
      assert.ok(large.height>large.threshold,'large text must exceed this demo’s animation budget');
      assert.equal(large.count,2,'oversized copy must settle without a replacement animation');
      assert.ok(Math.abs(large.height-large.shell)<=1,'large status must not stay clipped');
      assert.equal(large.focused,true);
      assert.equal(large.selection,'A');
      await note.press('B');
      assert.equal(await note.inputValue(),'B pending draft');
      console.log(`PASS ${engine}: English→German first-frame delta ${Math.abs(measures.before-measures.now).toFixed(2)}px, remaining 145ms; large text settles, focus stays`);
      await page.close();
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
