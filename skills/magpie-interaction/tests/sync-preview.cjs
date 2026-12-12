'use strict';
const assert=require('node:assert/strict');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');

(async()=>{
  for(const engine of process.argv.slice(2).length ? process.argv.slice(2) : ['chromium']){
    const browser=await {chromium,webkit}[engine].launch({executablePath:engine==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try{
      for(const width of [320,900]){
        const page=await browser.newPage({viewport:{width,height:740},colorScheme:width===320?'dark':'light'});
        try{
          page.setDefaultTimeout(2100);
          let requests=0;
          await page.route(/^https?:/,route=>{requests++;return route.abort()});
          const now=new Date('2025-01-01T00:00:00Z');
          await page.clock.install({time:now});
          await page.clock.pauseAt(new Date(+now+1000));
          await page.goto(pathToFileURL(resolve(process.env.SYNC_PREVIEW_FIXTURE||join(__dirname,'../examples/sync-preview.html'))).href);
          const launcher=page.getByRole('button',{name:'Preview sync'});
          const dialog=page.getByRole('dialog');
          const apply=dialog.getByRole('button',{name:'Apply reviewed plan'});
          const refresh=dialog.getByRole('button',{name:'Refresh preview'});
          const cancel=dialog.getByRole('button',{name:'Close preview'});
          const count=page.locator('#applied-count');
          const simulated=dialog.getByLabel('Simulated server state');
          const focusIs=el=>el.evaluate(node=>node===document.activeElement);
          await launcher.press('Enter');
          assert.equal(await focusIs(cancel),true,'default focus must not confirm');
          assert.equal(await count.textContent(),'0');
          assert.equal(await page.locator('#saved').textContent(),'Team archive');
          assert.match(await dialog.getByRole('region',{name:'To this device'}).textContent(),/Pinned views/);
          assert.match(await dialog.getByRole('region',{name:'To backup'}).textContent(),/Saved filters/);
          assert.match(await dialog.getByRole('region',{name:'Unchanged'}).textContent(),/Workspace labels/);
          assert.equal(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
          await simulated.selectOption('changed');
          await apply.press('Enter');
          await page.clock.runFor(300);
          assert.equal(await count.textContent(),'0','stale reviewed plan must never write');
          assert.match(await dialog.getByRole('alert').textContent(),/preview expired/i);
          assert.equal(await apply.isDisabled(),true);
          assert.equal(await focusIs(refresh),true);
          await refresh.press('Enter');
          assert.match(await dialog.getByRole('region',{name:'To this device'}).textContent(),/Shared collections/);
          assert.equal(await count.textContent(),'0','new preview must not auto-confirm');
          assert.equal(await focusIs(refresh),true);
          await simulated.selectOption('rejected');
          await apply.press('Enter');
          await page.clock.runFor(300);
          assert.match(await dialog.getByRole('alert').textContent(),/rejected before writing/i);
          assert.equal(await count.textContent(),'0');
          assert.equal(await apply.isEnabled(),true);
          assert.equal(await focusIs(apply),true);
          await simulated.selectOption('ready');
          await apply.press('Enter');
          await page.keyboard.press('Enter');
          await page.clock.runFor(300);
          assert.equal(await count.textContent(),'1','repeated Enter while pending must write only once');
          assert.equal(await dialog.isVisible(),false);
          assert.equal(await focusIs(launcher),true);
          assert.equal(await page.locator('#saved').textContent(),'Team archive');
          await launcher.press('Enter');
          assert.match(await dialog.getByRole('status').textContent(),/Nothing to sync/);
          assert.equal(await apply.isDisabled(),true);
          await page.keyboard.press('Escape');
          assert.equal(await focusIs(launcher),true);
          assert.equal(requests,0);
          console.log(`PASS ${engine} ${width}px: directions, stale review, rejected write, once-only, no change`);
        }finally{await page.close()}
      }
    }finally{await browser.close()}
  }
})().catch(error=>{console.error(error);process.exitCode=1});
