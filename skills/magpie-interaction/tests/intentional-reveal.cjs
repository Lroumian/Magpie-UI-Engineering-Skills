'use strict';
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');

(async()=>{
  const url=pathToFileURL(resolve(process.env.INTENTIONAL_REVEAL_FIXTURE||
    resolve(__dirname,'../examples/intentional-reveal.html'))).href;
  for(const engine of process.argv.length>2?process.argv.slice(2):['chromium']){
    const type={chromium,webkit}[engine];
    if(!type)throw Error('Expected chromium or webkit');
    const browser=await type.launch({executablePath:engine==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try {
      for(const width of [320,960]){
        const page=await browser.newPage({viewport:{width,height:680}});
        const errors=[];
        page.on('pageerror',err=>errors.push(err.message));
        await page.goto(url);
        const edit=page.getByRole('textbox',{name:'Operator note'});
        const locate=page.getByRole('button',{name:'Locate current item'});
        const item=page.locator('#job-22');
        await edit.fill('Keep this draft');
        await edit.focus();
        const positions=()=>page.evaluate(()=>[scrollY,document.querySelector('#jobs').scrollTop]);
        await page.evaluate(()=>{window.scrollTo(0,25);document.querySelector('#jobs').scrollTop=51;});
        const start=await positions();
        assert.ok(start[0]>0&&start[1]>0,'the outer and inner scroll fixtures both have offsets');
        await page.evaluate(()=>window.dispatchEvent(new CustomEvent('queue-highlight',{detail:'job-22'})));
        await page.evaluate(()=>new Promise(requestAnimationFrame));
        assert.equal(await item.getAttribute('aria-current'),'true','background update still marks the item');
        assert.deepEqual(await positions(),start,'background highlight must not scroll either container');
        assert.equal(await edit.evaluate(e=>e===document.activeElement),true);
        assert.equal(await edit.inputValue(),'Keep this draft');
        await locate.focus();
        const before=await positions();
        await page.keyboard.press('Enter');
        const after=await positions();
        assert.equal(after[0],before[0],'explicit locate must not move the page');
        assert.ok(after[1]>before[1],'explicit locate must move the owning pane');
        assert.equal(await item.evaluate(e=>e===document.activeElement),true);
        const visible=await item.evaluate(e=>{
          const pane=e.closest('#jobs'), bounds=pane.getBoundingClientRect(), row=e.getBoundingClientRect();
          return row.top>=bounds.top+1 && row.bottom<=bounds.top+pane.clientHeight+1;
        });
        assert.equal(visible,true,'focused item must be fully visible in its pane');
        await locate.focus();
        await page.keyboard.press('Space');
        assert.deepEqual(await positions(),after,'already visible item must not be recentered');
        assert.equal(await item.evaluate(e=>e===document.activeElement),true);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        assert.deepEqual(errors,[]);
        console.log(engine+' '+width+': background highlight, focus and nested scroll PASS');
        await page.close();
      }
    } finally {await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
