const assert=require('node:assert/strict');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const {setTimeout:sleep}=require('node:timers/promises');

(async()=>{
  for(const name of process.argv.slice(2).length?process.argv.slice(2):['chromium']){
    const browser=await {chromium,webkit}[name].launch({executablePath:name==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try{
      for(const width of [320,960]){
        const page=await browser.newPage({viewport:{width,height:640}});
        page.setDefaultTimeout(2000);
        try{
          await page.goto(pathToFileURL(resolve(process.env.SPLIT_DETAIL_FIXTURE||join(__dirname,'../examples/split-detail.html'))).href);
          const fold=page.getByRole('button',{name:'Dispatch notes'});
          const entry=page.getByRole('button',{name:'Edit North Relay'});
          const close=page.getByRole('button',{name:'Close settings'});
          const editor=page.getByRole('dialog',{name:'North Relay settings'});
          const draft=page.locator('#note');
          const offsets=()=>page.evaluate(()=>[scrollY,document.querySelector('#ledger').scrollTop]);
          for(const [method,initiallyOpen] of [['Enter',false],['Space',true],['pointer',false],['pointer',true]]){
            if((await fold.getAttribute('aria-expanded')==='true')!==initiallyOpen)await fold.press('Enter');
            if(initiallyOpen)await draft.fill('Keep this shift note');
            await page.evaluate(()=>{
              const ledger=document.querySelector('#ledger'), row=document.querySelector('.row');
              ledger.scrollTop+=row.getBoundingClientRect().top-ledger.getBoundingClientRect().top-18;
              window.scrollBy(0,ledger.getBoundingClientRect().top-110);
            });
            const before=await offsets();
            assert(before.every(value=>value>0),'test must start with both scrollports displaced');
            if(method==='pointer')await entry.click();
            else{
              await fold.focus();
              await page.keyboard.press('Tab');
              assert.equal(await entry.evaluate(el=>el===document.activeElement),true,'separate detail tab stop');
              await page.keyboard.press(method);
            }
            assert.equal(await editor.isVisible(),true,'the provider action must open only its named settings');
            assert.equal(await close.evaluate(el=>el===document.activeElement),true,'focus moves inside the dialog');
            assert.equal(await fold.getAttribute('aria-expanded'),String(initiallyOpen),'editing may not toggle notes');
            assert.deepEqual(await offsets(),before,'opening settings may not move either reading position');
            if(method==='pointer')await close.click();
            else await page.keyboard.press('Escape');
            await editor.waitFor({state:'hidden'});
            await page.waitForFunction(()=>document.activeElement?.id==='open-editor');
            assert.equal(await entry.evaluate(el=>el===document.activeElement),true,'dismissal returns to the exact trigger');
            assert.deepEqual(await offsets(),before,'closing settings may not move either reading position');
            assert.equal(await fold.getAttribute('aria-expanded'),String(initiallyOpen));
            if(initiallyOpen)assert.equal(await draft.inputValue(),'Keep this shift note');
            assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
          }
          await fold.press('Enter');
          assert.equal(await fold.getAttribute('aria-expanded'),'false','disclosure still has its own action');
          assert.equal(await editor.isVisible(),false);
          const locate=page.getByRole('button',{name:'Locate backup policy'});
          const pane=page.getByRole('region',{name:'Provider fields'});
          const status=page.getByRole('status');
          const pos=()=>pane.evaluate(el=>el.scrollTop);
          const inside=()=>page.evaluate(()=>{
            const el=document.querySelector('#backup-policy');
            if(!el)return false;
            const p=el.parentElement.getBoundingClientRect(), r=el.getBoundingClientRect();
            return r.top>=p.top-1&&r.bottom<=p.bottom+1;
          });
          const start=new Date('2025-01-01T00:00:00Z');
          await page.clock.install({time:start});
          await page.clock.pauseAt(new Date(+start+1000));
          await entry.press('Enter');
          await locate.press('Enter');
          assert.match(await status.textContent(),/Loading/,'explicit locate should mark pending intent');
          const behind=await offsets();
          assert.equal(await pos(),0,'no jump while target is absent');
          await page.clock.runFor(650);
          assert.equal(await inside(),true,'uninterrupted locate shows late field inside the pane');
          assert.deepEqual(await offsets(),behind,'late reveal moves only its own pane');
          assert.equal(await locate.evaluate(el=>el===document.activeElement),true,'reveal must not move keyboard focus');
          await page.keyboard.press('Escape');
          await editor.waitFor({state:'hidden'});
          for(const input of ['wheel','keyboard']){
            await entry.press('Enter');
            await locate.press('Enter');
            await pane.hover();
            if(input==='wheel')await page.mouse.wheel(0,90);
            else{
              await pane.focus();
              await page.keyboard.press('ArrowDown');
            }
            // WebKit's native keyboard scroll can continue on a real engine
            // animation clock while page.clock keeps the fixture response paused.
            let owned=0, stable=0;
            for(let i=0;i<40&&stable<6;i++){
              await sleep(32);
              const next=await pos();
              stable=next>0&&next===owned?stable+1:0;
              owned=next;
            }
            assert.equal(stable,6,'native scrolling must settle before releasing the mocked reply');
            assert(owned>0,'native reader input must really move the pane');
            assert.equal(await inside(),false,'field still offscreen while waiting');
            await page.clock.runFor(650);
            assert.match(await status.textContent(),/ready.*Locate again/i);
            assert.equal(await pos(),owned,'late result must not override '+input);
            assert.equal(await inside(),false,'loaded field stays at its natural position');
            await locate.press('Enter');
            assert.equal(await inside(),true,'fresh explicit request can locate the now-loaded field');
            await page.keyboard.press('Escape');
            await editor.waitFor({state:'hidden'});
          }
          await entry.press('Enter');
          await locate.press('Enter');
          await page.clock.runFor(300);
          await page.keyboard.press('Escape');
          await editor.waitFor({state:'hidden'});
          await entry.press('Enter');
          await locate.press('Enter');
          await page.clock.runFor(325);
          assert.match(await status.textContent(),/Loading/,'old dialog receipt cannot fulfill a new request');
          assert.equal(await pos(),0);
          await page.clock.runFor(300);
          assert.equal(await inside(),true);
          await page.keyboard.press('Escape');
          await editor.waitFor({state:'hidden'});
          console.log(`${name} ${width}px: independent actions, late reveal, reader takeover and re-open passed`);
        }finally{await page.close()}
      }
    }finally{await browser.close()}
  }
})().catch(error=>{console.error(error);process.exitCode=1});
