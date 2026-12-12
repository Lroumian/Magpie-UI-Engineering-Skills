'use strict';
const assert=require('node:assert/strict');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
(async()=>{
  for(const engine of process.argv.slice(2).length?process.argv.slice(2):['chromium']){
    const browser=await {chromium,webkit}[engine].launch({executablePath:engine==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try{
      for(const width of [320,900]){
        const page=await browser.newPage({viewport:{width,height:720},colorScheme:width===320?'dark':'light'});
        try{
          page.setDefaultTimeout(2500);
          await page.goto(pathToFileURL(resolve(process.env.STATUS_RETARGET_FIXTURE||join(__dirname,'../examples/status-retarget.html'))).href);
          const note=page.getByLabel('Draft note');
          await note.fill('Editable draft');
          await note.press('Home');
          await note.press('Shift+ArrowRight');
          const measures=await page.evaluate(()=>{
            const shell=document.querySelector('#shell'),note=document.querySelector('#note'),status=document.querySelector('#status');
            const height=()=>shell.getBoundingClientRect().height;
            const idle=height();
            document.querySelector('#warning').click();
            const expand=shell.getAnimations()[0];
            expand.pause();
            expand.currentTime=85;
            const mid=height(), warningHeight=status.getBoundingClientRect().height;
            document.querySelector('#verified').click();
            const back=shell.getAnimations()[0];
            back.pause();
            back.currentTime=0;
            const first=height();
            const count=shell.getAnimations().length;
            const text=status.textContent;
            back.currentTime=130;
            return {idle,mid,warningHeight,first,count,text,current:height(),
              focused:document.activeElement===note,selected:note.value.slice(note.selectionStart,note.selectionEnd)};
          });
          assert.ok(measures.mid>measures.idle+2 && measures.mid<measures.warningHeight,'measured an actual partial expansion');
          assert.ok(Math.abs(measures.first-measures.mid)<=1,'reversal must begin at rendered height');
          assert.ok(measures.current<measures.first,'reversal should move toward the latest compact status');
          assert.equal(measures.count,1);
          assert.equal(measures.text,'Verified. Not saved.','status must change before motion completes');
          assert.equal(measures.focused,true);
          assert.equal(measures.selected,'E');
          await page.emulateMedia({reducedMotion:'reduce'});
          await page.waitForFunction(()=>!document.querySelector("#shell").getAnimations().length);
          const instant=await page.evaluate(()=>{
            const shell=document.querySelector('#shell'),status=document.querySelector('#status');
            const oldTracks=shell.getAnimations().length;
            document.querySelector('#warning').click();
            return {oldTracks,newTracks:shell.getAnimations().length,height:shell.getBoundingClientRect().height,
              natural:status.getBoundingClientRect().height,focused:document.activeElement===document.querySelector('#note')};
          });
          assert.deepEqual([instant.oldTracks,instant.newTracks],[0,0],'reduced motion cancels and does not restart the track');
          assert.ok(Math.abs(instant.height-instant.natural)<=1);
          assert.equal(instant.focused,true);
          await note.press('X');
          assert.equal(await note.inputValue(),'Xditable draft');
          console.log(`PASS ${engine} ${width}px: first-frame delta ${Math.abs(measures.first-measures.mid).toFixed(2)}px; one track, focus and reduce`);
        }finally{await page.close()}
      }
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
