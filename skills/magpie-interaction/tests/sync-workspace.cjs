'use strict';
const assert=require('node:assert/strict');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');

(async()=>{
  for(const engine of process.argv.slice(2).length?process.argv.slice(2):['chromium']){
    const browser=await {chromium,webkit}[engine].launch({executablePath:engine==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try{
      for(const [width,height,reduced] of [[320,420,true],[980,760,false]]){
        const page=await browser.newPage({viewport:{width,height},reducedMotion:reduced?'reduce':'no-preference',
          colorScheme:reduced?'dark':'light'});
        try{
          page.setDefaultTimeout(2400);
          const uncaught=[];
          page.on('pageerror',e=>uncaught.push(e.message));
          let requests=0;
          await page.route(/^https?:/,route=>{requests++;return route.abort()});
          const now=new Date('2025-01-01T00:00:00Z');
          await page.clock.install({time:now});
          await page.clock.pauseAt(new Date(+now+1000));
          await page.goto(pathToFileURL(resolve(process.env.SYNC_WORKSPACE_FIXTURE||join(__dirname,'../examples/sync-workspace.html'))).href);
          const get=name=>page.getByRole('button',{name,exact:true});
          const dialog=page.getByRole('dialog');
          const open=get('Edit backup destination'), verify=get('Verify draft'), review=get('Review changes');
          const draft=page.getByRole('textbox',{name:'Destination draft'});
          const apply=get('Apply reviewed plan'), refresh=get('Refresh preview'), back=get('Back to draft');
          const status=dialog.getByRole('status'), error=dialog.getByRole('alert');
          const safe=await page.locator('#saved').textContent();
          const current=()=>page.locator('#saved').textContent();
          const focused=loc=>loc.evaluate(e=>e===document.activeElement);
          await open.press('Enter');
          assert.equal(await focused(draft),true);
          await draft.fill('Old candidate');
          await verify.press('Enter');
          assert.match(await status.textContent(),/Waiting/);
          assert.equal(await status.evaluate(e=>getComputedStyle(e,'::before').animationName==='none'),reduced);
          await draft.fill('Disaster recovery archive');
          await page.clock.runFor(500);
          assert.match(await status.textContent(),/Draft changed/);
          assert.equal(await review.isDisabled(),true,'the old verification must not unlock a new draft');
          await verify.press('Enter');
          await page.clock.runFor(500);
          assert.equal(await focused(verify),true,'verification must not grab focus');
          assert.equal(await current(),safe);
          await review.press('Enter');
          assert.equal(await focused(dialog.getByRole('heading')),true);
          await back.press('Enter');
          assert.equal(await focused(draft),true);
          assert.equal(await draft.inputValue(),'Disaster recovery archive');
          await review.press('Enter');
          await page.locator('#bump').evaluate(e=>e.click()); // A remote update must not scroll the user.
          await apply.press('Enter');
          assert.equal(await current(),safe,'expired plan must not change the saved destination');
          assert.equal(await focused(refresh),true);
          assert.match(await error.textContent(),/Preview expired/);
          if(width===320)assert.ok(await dialog.locator('footer').evaluate(e=>e.offsetHeight<=120),'short-window actions should fit two compact rows');
          assert.equal(await error.evaluate(e=>{
            const r=e.getBoundingClientRect(),pane=document.querySelector('#body').getBoundingClientRect();
            return r.top>=pane.top-1 && r.bottom<=pane.bottom+1;
          }),true,'error must be visible inside the scroll pane, not behind footer');
          await refresh.press('Enter');
          assert.equal(await page.locator('#incoming').textContent(),'Focused');
          assert.equal(await current(),safe);
          await apply.press('Enter');
          assert.equal(await current(),'Disaster recovery archive');
          assert.equal(await focused(open),true);
          assert.match(await page.locator('#receipt').textContent(),/Applied 1 reviewed plan/);
          await get('Simulate local edit').press('Enter');
          const undo=get('Review local undo'), restore=get('Restore local view');
          await undo.press('Enter');
          assert.equal(await focused(get('Cancel')),true);
          assert.equal(await restore.isDisabled(),true,'post-sync edits must be kept unless explicitly selected');
          await page.keyboard.press('Escape');
          assert.equal(await focused(undo),true);
          assert.equal(await page.locator('#local').textContent(),'My local view');
          await undo.press('Enter');
          await page.getByRole('checkbox',{name:'Replace the edited local view'}).press('Space');
          await restore.press('Enter');
          assert.equal(await page.locator('#local').textContent(),'Relaxed');
          assert.equal(await current(),'Disaster recovery archive','local undo must not roll back saved destination');
          assert.equal(await focused(open),true);
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
          assert.equal(requests,0);
          assert.deepEqual(uncaught,[]);
          console.log(`PASS ${engine} ${width}x${height}: one-page verification, stale re-review, draft/focus and local-only undo`);
        }finally{await page.close()}
      }
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
