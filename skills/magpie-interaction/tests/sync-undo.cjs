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
        const page=await browser.newPage({viewport:{width,height:740},colorScheme:width===320?'dark':'light'});
        try{
          page.setDefaultTimeout(2100);
          let requests=0;
          await page.route(/^https?:/,route=>{requests++;return route.abort()});
          await page.goto(pathToFileURL(resolve(process.env.SYNC_UNDO_FIXTURE||join(__dirname,'../examples/sync-undo.html'))).href);
          const open=page.getByRole('button',{name:'Review undo'}),dialog=page.getByRole('dialog');
          const cancel=dialog.getByRole('button',{name:'Cancel'}),apply=dialog.getByRole('button',{name:'Restore selected'});
          const refresh=dialog.getByRole('button',{name:'Recheck local changes'}),simulate=dialog.getByRole('button',{name:'Simulate another edit'});
          const safe=dialog.getByRole('checkbox',{name:'Restore Saved views'}),edited=dialog.getByRole('checkbox',{name:'Replace edited Alert rules'});
          const rules=page.locator('#live-rules'),views=page.locator('#live-views'),receipt=page.locator('#receipt');
          const focusIs=el=>el.evaluate(node=>node===document.activeElement);
          await open.press('Enter');
          assert.equal(await focusIs(cancel),true);
          assert.equal(await safe.isChecked(),true);
          assert.equal(await edited.isChecked(),false,'post-sync edits must not be selected by default');
          assert.equal(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
          await apply.press('Enter');
          assert.equal(await views.textContent(),'Pinned v1');
          assert.equal(await rules.textContent(),'My alert edits');
          assert.match(await receipt.textContent(),/1 restored.*1 left as-is/);
          assert.equal(await focusIs(open),true);
          await open.press('Enter');
          assert.equal(await safe.count(),0,'restored sections should not be offered as pending');
          assert.equal(await apply.isDisabled(),true);
          await edited.press('Space');
          await simulate.press('Enter');
          await apply.press('Enter');
          assert.equal(await rules.textContent(),'New alert edit 3','new edits must not be overwritten by a stale selection');
          assert.match(await dialog.getByRole('alert').textContent(),/changed after this review/);
          assert.equal(await focusIs(refresh),true);
          await refresh.press('Enter');
          assert.equal(await edited.isChecked(),false,'recheck must clear old override consent');
          assert.equal(await apply.isDisabled(),true);
          await edited.press('Space');
          await apply.press('Enter');
          assert.equal(await rules.textContent(),'Basic alerts');
          assert.equal(JSON.parse(await receipt.getAttribute('data-recovery')).find(x=>x[0]==='rules')[1],'New alert edit 3');
          assert.equal(await page.locator('#backup').textContent(),'Backup revision: 18');
          assert.equal(await focusIs(open),true);
          await open.press('Enter');
          assert.equal(await apply.isDisabled(),true);
          await page.keyboard.press('Escape');
          assert.equal(await focusIs(open),true);
          assert.equal(requests,0);
          console.log(`PASS ${engine} ${width}px: safe subset, stale override, reset consent, local snapshot, focus`);
        }finally{await page.close()}
      }
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
