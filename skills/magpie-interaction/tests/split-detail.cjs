const assert=require('node:assert/strict');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');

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
          console.log(`${name} ${width}px: independent actions, scroll and focus passed`);
        }finally{await page.close()}
      }
    }finally{await browser.close()}
  }
})().catch(error=>{console.error(error);process.exitCode=1});
