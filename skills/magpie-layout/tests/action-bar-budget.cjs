const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

(async () => {
  const fixture = process.env.PROTECTED_FORM_FIXTURE || join(__dirname,'../examples/protected-form.html');
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['chromium']) {
    const engine = {chromium,webkit}[name];
    if (!engine) throw Error('Expected chromium or webkit');
    const browser = await engine.launch({executablePath:name==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try {
      for (const [width,height] of [[320,520],[600,500]]) {
        const context = name+' '+width+'x'+height;
        const page = await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
        try {
          page.setDefaultTimeout(2500);
          const errors = [];
          page.on('pageerror',error=>errors.push(error.message));
          await page.goto(pathToFileURL(resolve(fixture)).href);
          await page.evaluate(()=>window.addEventListener('error',event => {
            if (event.message.includes('ResizeObserver')) document.body.dataset.resizeError=event.message;
          }));
          const before = await page.locator('#footer-note').textContent();
          const note = page.locator('#footer-note');
          const update = (value,minHeight='')=>note.evaluate((el,{value,minHeight})=>{
            el.textContent=value;
            el.closest('footer').style.minBlockSize=minHeight;
          },{value,minHeight});
          const getLayout=()=>page.evaluate(()=>({
            mode:getComputedStyle(document.querySelector('#shell')).display,
            header:document.querySelector('header').getBoundingClientRect().height,
            footer:document.querySelector('footer').getBoundingClientRect().height,
          }));
          const frames=()=>page.evaluate(()=>new Promise(resolve=>{
            let n=0; function sample(){if(++n===5) resolve(); else requestAnimationFrame(sample);}
            requestAnimationFrame(sample);
          }));
          const focus=async()=>{
            assert.equal(await page.locator('#routing-label').evaluate(el=>el===document.activeElement),true,context+' focused node lost');
            assert.equal(await page.locator('#routing-label').inputValue(),'Draft survives');
            const bits=await page.locator('#routing-label').evaluate(el=>{
              const r=el.getBoundingClientRect();
              const m=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
              const wrap=document.querySelector('#form-scroll');
              const grid=getComputedStyle(wrap).overflowY==='auto', port=wrap.getBoundingClientRect();
              const fullyVisible=r.top>=(grid?port.top:0)-1 &&
                r.bottom<=(grid?Math.min(port.bottom,innerHeight):innerHeight)+1;
              return [m===el && fullyVisible, document.documentElement.scrollWidth<=innerWidth+1,
                grid?scrollY===0:wrap.scrollTop===0];
            });
            assert.deepEqual(bits,[true,true,true],context+' focused input obscured or wrong scroll owner');
          };
          await page.keyboard.press('Tab'); // brief field
          await page.keyboard.press('Tab'); // advanced disclosure
          await page.keyboard.press('Enter');
          await page.keyboard.press('Tab'); // routing label
          await page.keyboard.type('Draft survives');
          await frames();
          assert.equal((await getLayout()).mode,'grid');
          await focus();
          const footerMid = Math.floor(height-(await getLayout()).header-196)+'px';
          // Same remaining space gives different stable modes depending on entry direction.
          await update(before,footerMid);
          await frames();
          assert.equal((await getLayout()).mode,'grid',context+' mid-band should keep pinned state');
          const long = Array.from({length:11},()=> 'This queue retains its dispatch label until the weekly handoff has been approved.').join(' ');
          await update(long);
          await frames();
          const grown = await getLayout();
          assert.ok(height-grown.header-grown.footer < 180,context+' footer did not create actual space pressure');
          assert.equal(grown.mode,'block',context+' long footer did not yield');
          await focus();
          await update(before,footerMid);
          await frames();
          assert.equal((await getLayout()).mode,'block',context+' mid-band flickered back');
          await focus();
          await update(before);
          await frames();
          assert.equal((await getLayout()).mode,'grid',context+' enough space did not repin');
          await focus();
          assert.equal(await page.locator('body').getAttribute('data-resize-error'),null);
          assert.deepEqual(errors,[]);
          console.log(context+': long footer yields, same field survives, hysteresis + repin PASS');
        } finally {await page.close();}
      }
      const fallback = await browser.newPage({viewport:{width:320,height:520}});
      try {
        await fallback.addInitScript(() => Object.defineProperty(window,'ResizeObserver',{value:undefined}));
        await fallback.goto(pathToFileURL(resolve(fixture)).href);
        assert.equal(await fallback.locator('#shell').evaluate(el=>getComputedStyle(el).display),'block');
        await fallback.keyboard.press('Tab');
        await fallback.keyboard.press('Tab');
        await fallback.keyboard.press('Tab');
        await fallback.keyboard.press('Enter');
        assert.equal(await fallback.locator('#routing-label').evaluate(el=>el===document.activeElement),true);
        console.log(name+': absent ResizeObserver keeps normal scroll and validation usable PASS');
      } finally { await fallback.close(); }
    } finally {await browser.close();}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
