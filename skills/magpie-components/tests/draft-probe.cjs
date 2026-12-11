const assert = require('node:assert/strict');
const {join,resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium,webkit} = require('playwright');
const fixture=process.env.DRAFT_PROBE_FIXTURE || join(__dirname,'../examples/draft-probe.html');

async function run(name){
  const engine={chromium,webkit}[name];
  if(!engine) throw new Error('Expected chromium or webkit');
  const browser=await engine.launch({executablePath:name==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
  try{
    for(const width of [320,960]){
      const page=await browser.newPage({viewport:{width,height:760},colorScheme:width===320?'light':'dark'});
      try{
        page.setDefaultTimeout(4000);
        const errors=[], requests=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.route(/^https?:/, async route=>{requests.push(route.request().url());await route.abort();});
        const start=new Date('2025-01-01T00:00:00Z');
        await page.clock.install({time:start});
        await page.clock.pauseAt(new Date(start.getTime()+1000));
        await page.goto(pathToFileURL(resolve(fixture)).href);
        const route=page.getByRole('combobox',{name:'Destination'});
        const note=page.getByRole('textbox',{name:'Handoff note'});
        const probe=page.getByRole('button',{name:'Test draft'});
        const save=page.getByRole('button',{name:'Save settings'});
        const report=page.getByRole('status');
        const receipt=page.locator('#receipt');
        const step=ms=>page.clock.runFor(ms);
        await probe.press('Enter');
        assert.match(await report.textContent(),/Testing draft.*North/);
        await step(650);
        assert.match(await report.textContent(),/Draft test passed.*North/);
        assert.equal(await receipt.textContent(),'Nothing saved','a draft test must never write settings');
        assert.ok(await probe.evaluate(el=>el===document.activeElement));

        await probe.press('Enter');
        await step(25);
        await route.selectOption('west');
        await route.selectOption('north');
        await step(650);
        assert.match(await report.textContent(),/Draft changed.*Test again/,'A to B to A does not reuse an older result');
        assert.equal(await receipt.textContent(),'Nothing saved');
        await probe.press('Enter');
        await step(25);
        await route.selectOption('west');
        await probe.press('Enter');
        await note.focus();
        await page.keyboard.type('Do not clear this note.');
        await note.evaluate(el=>el.setSelectionRange(3,7));
        await step(220);
        assert.match(await report.textContent(),/Draft test passed.*West/);
        await step(550);
        assert.match(await report.textContent(),/Draft test passed.*West/,'slow North result must not replace West');
        assert.equal(await receipt.textContent(),'Nothing saved');
        assert.deepEqual(await note.evaluate(el=>[el===document.activeElement, el.value, el.selectionStart, el.selectionEnd]),[true,'Do not clear this note.',3,7]);
        await save.press('Enter');
        assert.equal(await receipt.textContent(),'Saved: West · r1');
        assert.match(await report.textContent(),/Draft test passed.*West/,'saving does not relabel a draft test as a saved verification');
        await route.selectOption('offline');
        await probe.press('Enter');
        await step(250);
        assert.match(await report.textContent(),/Draft test failed.*Offline/);
        assert.equal(await receipt.textContent(),'Saved: West · r1','failed draft check must not affect saved revision');
        assert.ok(await probe.evaluate(el=>el===document.activeElement));
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        assert.deepEqual(requests,[]);
        assert.deepEqual(errors,[]);
        console.log(name,browser.version(),width,'draft checks do not write, same-value edit race, newest result, saved receipt and keyboard');
      }finally{await page.close();}
    }
  }finally{await browser.close();}
}

(async()=>{for(const name of process.argv.slice(2).length?process.argv.slice(2):['chromium']) await run(name);})()
  .catch(e=>{console.error(e);process.exitCode=1;});
