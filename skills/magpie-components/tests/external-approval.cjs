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
          const network=[];
          await page.route(/^https?:/,r=>{network.push(r.request().url());return r.abort()});
          const start=new Date('2025-01-01T00:00:00Z');
          await page.clock.install({time:start});await page.clock.pauseAt(new Date(+start+1000));
          await page.goto(pathToFileURL(resolve(process.env.EXTERNAL_APPROVAL_FIXTURE||join(__dirname,'../examples/external-approval.html'))).href);
          const prepare=page.getByRole('button',{name:'Prepare demo file'});
          const check=page.getByRole('button',{name:'Check approval'});
          const launch=page.getByRole('button',{name:'Open workspace (demo)'});
          const reply=page.getByLabel('Simulated reply from Field Notes');
          const local=page.locator('#local'), status=page.locator('#approval');
          const instructions=page.locator('#instructions');
          assert.equal(await instructions.isVisible(),false);
          await prepare.press('Enter');
          assert.match(await local.textContent(),/Setup file prepared/,'local preparation must have a separate receipt');
          assert.match(await instructions.textContent(),/Settings → Import.*Approve/s);
          assert.match(await status.textContent(),/Approval not checked/);
          assert.equal(await launch.isDisabled(),true,'a prepared file is not confirmed approval');
          const first=await local.textContent();
          await check.press('Enter');await page.clock.runFor(350);
          assert.match(await status.textContent(),/Waiting for approval/);
          assert.equal(await launch.isDisabled(),true);
          assert.equal(await local.textContent(),first);
          await reply.selectOption('unknown');
          await check.press('Space');await page.clock.runFor(350);
          assert.match(await status.textContent(),/Could not confirm approval/);
          assert.equal(await launch.isDisabled(),true);
          assert.equal(await check.evaluate(el=>el===document.activeElement),true);
          assert.equal(await local.textContent(),first,'retry must not prepare a new file');
          await reply.selectOption('ready');await check.press('Enter');
          await page.clock.runFor(200);
          await prepare.press('Enter'); // Replaces the package before its old approval reply.
          const second=await local.textContent();
          assert.notEqual(second,first);
          await page.clock.runFor(250);
          assert.equal(await launch.isDisabled(),true,'old approval cannot unlock the replacement');
          assert.match(await status.textContent(),/Approval not checked/);
          await reply.selectOption('ready');await check.press('Enter');await page.clock.runFor(350);
          assert.match(await status.textContent(),/Approval confirmed/);
          assert.equal(await launch.isEnabled(),true);
          assert.equal(await local.textContent(),second);
          assert.equal(await check.evaluate(el=>el===document.activeElement),true);
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
          assert.deepEqual(network,[]);
          console.log(`${name} ${width}px: separate receipts, timeout, replacement and approval passed`);
        }finally{await page.close()}
      }
    }finally{await browser.close()}
  }
})().catch(error=>{console.error(error);process.exitCode=1});
