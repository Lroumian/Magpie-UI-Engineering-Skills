const assert=require('node:assert/strict');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const fixture=process.env.QUOTA_REASONS_FIXTURE||join(__dirname,'../examples/quota-reasons.html');

async function run(name){
 const engine={chromium,webkit}[name];
 if(!engine)throw new Error('Expected chromium or webkit');
 const browser=await engine.launch({executablePath:name==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
 try{
  for(const width of [320,960])for(const colorScheme of ['light','dark']){
   const page=await browser.newPage({viewport:{width,height:780},colorScheme});
   try{
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(4000);
    await page.goto(pathToFileURL(resolve(fixture)).href);
    const region=n=>page.getByRole('region',{name:n,exact:true});
    const held=region('North'),spent=region('West'),unknown=region('South'),zero=region('East'),both=region('Central');
    const getMeter=r=>r.getByRole('meter',{name:/weekly allowance/i});
    const expectMeter=async(r,value,word)=>{
     const meter=getMeter(r);
     assert.equal(await meter.evaluate(e=>e.value),value);
     assert.equal(await meter.getAttribute('aria-valuetext'),value+'% '+word);
    };
    const badges=async()=>page.locator('[data-fact]').allTextContents();
    assert.match(await held.textContent(),/Policy hold: 70% cap/);
    assert.match(await held.textContent(),/Provider allowance not exhausted/);
    assert.match(await spent.textContent(),/Provider allowance exhausted/);
    assert.match(await spent.textContent(),/No policy hold reported/);
    assert.match(await unknown.textContent(),/Provider usage unknown/);
    assert.equal(await getMeter(unknown).count(),0,'unknown must not have a fabricated meter');
    assert.match(await both.textContent(),/Policy hold: 100% cap/);
    assert.match(await both.textContent(),/Provider allowance exhausted/);
    await expectMeter(held,72,'used');
    await expectMeter(spent,100,'used');
    await expectMeter(zero,0,'used');
    assert.doesNotMatch(await held.textContent(),/Provider allowance exhausted/,'policy cap must not masquerade as vendor exhaustion');
    const original=await badges();
    const toggle=page.getByRole('checkbox',{name:'Show percent remaining'});
    await page.keyboard.press('Tab');
    assert.ok(await toggle.evaluate(e=>e===document.activeElement));
    await page.keyboard.press('Space');
    await expectMeter(held,28,'remaining');
    await expectMeter(spent,0,'remaining');
    await expectMeter(zero,100,'remaining');
    assert.equal(await getMeter(unknown).count(),0);
    assert.deepEqual(await badges(),original,'display direction must not change any policy or quota reason');
    assert.ok(await toggle.evaluate(e=>e===document.activeElement));
    for(const [i,card] of [held,spent,unknown,zero,both].entries()){
     const detail=card.locator('details'),summary=detail.locator('summary');
     const labels=await card.locator('[data-fact]').allTextContents();
     const heading=await card.getByRole('heading').textContent();
     assert.equal(await summary.getAttribute('aria-label'),'Why these states? '+heading);
     await page.keyboard.press('Tab');
     assert.ok(await summary.evaluate(el=>el===document.activeElement),'every details trigger is keyboard reachable in row order');
     assert.equal(await detail.evaluate(el=>el.open),false);
     await page.keyboard.press(i%2?'Space':'Enter');
     assert.equal(await detail.evaluate(el=>el.open),true);
     assert.deepEqual(await detail.locator('[data-detail-fact]').allTextContents(),labels,'summary and detail must share reason labels');
     assert.ok(await detail.getByText(/Policy source:|Provider reading:/).first().isVisible());
     if(i===4){
      assert.match(await detail.textContent(),/Weekly capacity guard/);
      assert.ok(await detail.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'long explanations wrap inside their card');
     }
     await page.keyboard.press(i%2?'Enter':'Space');
     assert.equal(await detail.evaluate(el=>el.open),false);
     assert.ok(await summary.evaluate(el=>el===document.activeElement),'closing details keeps focus on its trigger');
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const contrast=await page.locator('[data-fact]').evaluateAll(els=>{
     const l=rgb=>rgb.match(/\d+(?:\.\d+)?/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+[.2126,.7152,.0722][i]*v,0);
     return els.map(el=>{const c=getComputedStyle(el);const [a,b]=[l(c.color),l(c.backgroundColor)].sort((x,y)=>y-x);return (a+.05)/(b+.05);});
    });
    assert.ok(contrast.every(x=>x>=4.5),'all state labels must contrast with their actual fills');
    assert.deepEqual(errors,[]);
    console.log(name,browser.version(),width,colorScheme,'separate facts, zero/unknown, used/left, keyboard reason parity, minimum label contrast',Math.min(...contrast).toFixed(2));
   }finally{await page.close();}
  }
 }finally{await browser.close();}
}
(async()=>{for(const name of process.argv.slice(2).length?process.argv.slice(2):['chromium'])await run(name);})()
 .catch(e=>{console.error(e);process.exitCode=1;});
