const assert=require('node:assert/strict');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');

(async()=>{
  for(const name of process.argv.slice(2).length?process.argv.slice(2):['chromium']){
    const browser=await {chromium,webkit}[name].launch({executablePath:name==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try{
      for(const width of [320,960]){
        const page=await browser.newPage({viewport:{width,height:720},colorScheme:width===320?'dark':'light'});
        page.setDefaultTimeout(2000);
        try{
          const time=new Date('2025-01-01T00:00:00Z');
          await page.clock.install({time});await page.clock.pauseAt(new Date(+time+1000));
          await page.goto(pathToFileURL(resolve(process.env.SOURCE_CHOICE_FIXTURE||join(__dirname,'../examples/source-choice.html'))).href);
          const desktop=page.getByRole('button',{name:'Compare for Desktop editor'});
          const runner=page.getByRole('button',{name:'Compare for Review runner'});
          const d=page.getByRole('dialog');
          const apply=page.getByRole('button',{name:'Use team source for this target'});
          const keep=page.getByRole('button',{name:'Keep current source'});
          const output=page.locator('#result');
          const bindings=()=>page.locator('#desktop-source,#runner-source').allTextContents();
          const personal=['Personal copy','Personal copy'];
          await desktop.press('Enter');
          assert.equal(await d.isVisible(),true,'opening comparison must not write or skip consent');
          assert.match(await d.textContent(),/Desktop editor/);
          assert.match(await d.textContent(),/desktop\/local\/dispatch-review/);
          assert.match(await d.textContent(),/example\/team-tools.*revision 1/s);
          assert.deepEqual(await bindings(),personal);
          assert.equal(await output.textContent(),'');
          assert.equal(await keep.evaluate(el=>el===document.activeElement),true);
          await page.keyboard.press('Enter');
          assert.deepEqual(await bindings(),personal);
          assert.equal(await output.textContent(),'');
          assert.equal(await desktop.evaluate(el=>el===document.activeElement),true);
          await page.getByRole('button',{name:'Simulate catalog refresh in one second'}).press('Enter');
          await runner.press('Space');
          assert.match(await d.textContent(),/Review runner/);
          await page.clock.runFor(1050);
          assert.equal(await apply.isDisabled(),true,'stale comparison must not be actionable');
          assert.match(await d.locator('#mismatch').textContent(),/Changed.*reopen/i);
          assert.deepEqual(await bindings(),personal);
          await page.keyboard.press('Escape');
          assert.equal(await runner.evaluate(el=>el===document.activeElement),true);
          await runner.press('Space');
          assert.match(await d.textContent(),/revision 2/);
          await page.keyboard.press('Tab');
          assert.equal(await apply.evaluate(el=>el===document.activeElement),true);
          await page.keyboard.press('Enter');
          assert.deepEqual(await bindings(),['Personal copy','Team source · revision 2'],'apply to only the named target, never every same-name copy');
          assert.match(await output.textContent(),/Review runner.*revision 2.*Personal copy kept/i);
          assert.equal(await runner.evaluate(el=>el===document.activeElement),true);
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
          const preview=page.getByRole('button',{name:'Preview batch'});
          const batch=page.getByRole('dialog',{name:'Review batch changes'});
          const commit=page.getByRole('button',{name:'Apply reviewed changes'});
          const desktopChoice=page.getByRole('checkbox',{name:'Switch Desktop editor from personal copy'});
          const buildChoice=page.getByRole('checkbox',{name:'Add team source to Build helper'});
          const build=page.locator('#build-source');
          const committed=await output.textContent();
          await preview.press('Enter');
          assert.equal(await batch.isVisible(),true,'batch must have a non-writing preview');
          assert.equal(await commit.evaluate(el=>{
            const b=el.getBoundingClientRect();
            return b.bottom<=innerHeight&&b.top>=0;
          }),true,'batch action must stay in view at narrow widths');
          assert.match(await batch.textContent(),/Review runner.*Already current/s);
          assert.equal(await desktopChoice.isChecked(),false,'conflicts must not be opted in by default');
          assert.equal(await buildChoice.isChecked(),true);
          assert.equal(await build.textContent(),'No source');
          assert.equal(await output.textContent(),committed);
          await page.keyboard.press('Escape');
          assert.equal(await preview.evaluate(el=>el===document.activeElement),true);
          assert.equal(await build.textContent(),'No source','cancel must not write the ready target');
          await preview.press('Enter');
          await commit.press('Enter');
          assert.deepEqual(await bindings(),['Personal copy','Team source · revision 2'],'safe subset must not overwrite an untouched conflict');
          assert.equal(await build.textContent(),'Team source · revision 2');
          assert.match(await output.textContent(),/1 changed, 1 kept, 1 already current/);
          const safeOnly=await output.textContent();
          await preview.press('Enter');
          assert.equal(await buildChoice.count(),0,'current target must not create a second write');
          assert.equal(await commit.isDisabled(),true,'no changes selected');
          await desktopChoice.press('Space');
          assert.equal(await commit.isEnabled(),true);
          await page.keyboard.press('Escape');
          assert.equal(await output.textContent(),safeOnly);
          await page.getByRole('button',{name:'Simulate catalog refresh in one second'}).press('Enter');
          await preview.press('Enter');
          await desktopChoice.press('Space');
          await page.clock.runFor(1050);
          assert.equal(await commit.isDisabled(),true,'updated batch cannot consume outdated decisions');
          assert.match(await batch.textContent(),/Changed since you opened/);
          await commit.dispatchEvent('click');
          assert.equal(await output.textContent(),safeOnly,'commit must also reject an outdated plan');
          await page.keyboard.press('Escape');
          await preview.press('Enter');
          assert.equal(await desktopChoice.isChecked(),false,'stale conflict approvals are not carried forward');
          await desktopChoice.press('Space');
          await page.getByRole('checkbox',{name:'Update team source for Review runner'}).press('Space');
          await commit.press('Enter');
          assert.deepEqual(await bindings(),['Team source · revision 3','Team source · revision 2'],'only approved and selected batch rows change');
          assert.equal(await build.textContent(),'Team source · revision 3');
          assert.match(await output.textContent(),/2 changed, 1 kept, 0 already current/);
          assert.equal(await preview.evaluate(el=>el===document.activeElement),true);
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
          console.log(`${name} ${width}px: single target and previewed batch, stale revisions blocked`);
        }finally{await page.close()}
      }
    }finally{await browser.close()}
  }
})().catch(error=>{console.error(error);process.exitCode=1});
