const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

(async () => {
  const fixture = process.env.PROTECTED_FORM_FIXTURE || join(__dirname,'../examples/protected-form.html');
  const url = pathToFileURL(resolve(fixture)).href;
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['chromium']) {
    const engine = { chromium, webkit }[name];
    if (!engine) throw Error('Expected chromium or webkit');
    const browser = await engine.launch({executablePath:name==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try {
      for (const [width,height] of [[960,680],[320,640],[320,360]]) {
        const page = await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
        try {
          page.setDefaultTimeout(4000);
          const errors = [];
          page.on('pageerror',error=>errors.push(error.message));
          await page.goto(url);
          const panel = page.locator('#form-scroll');
          const enabled = page.locator('#advanced');
          const input = page.locator('#routing-label');
          const save = page.getByRole('button',{name:'Save settings'});
          const notes = page.getByRole('textbox',{name:'Summary for the next shift'});
          const context = name+' '+width+'x'+height;
          const scroll = () => page.evaluate(() => [scrollY,document.querySelector('#form-scroll').scrollTop]);
          async function focus(target) { assert.ok(await target.evaluate(el=>el===document.activeElement),context+' unexpected focus'); }
          async function visible(id) {
            await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
            const result = await page.locator(id).evaluate(el=>{
              const bounds=el.getBoundingClientRect();
              const scroll=document.querySelector('#form-scroll');
              const viewport = scroll.getBoundingClientRect();
              const chrome = document.querySelector('footer').getBoundingClientRect();
              const floor = scroll.scrollHeight > scroll.clientHeight+1 ? Math.min(viewport.bottom,chrome.top,innerHeight) : innerHeight;
              const top = scroll.scrollHeight > scroll.clientHeight+1 ? Math.max(0,viewport.top) : 0;
              const middle=document.elementFromPoint((bounds.left+bounds.right)/2,(bounds.top+bounds.bottom)/2);
              return { visible:bounds.top>=top-1 && bounds.bottom<=floor+1 && (middle===el||el.contains(middle)), bounds:[bounds.top,bounds.bottom,top,floor].map(Math.round) };
            });
            assert.ok(result.visible,context+' '+id+' control or error is obscured: '+result.bounds);
          }
          assert.equal(await enabled.getAttribute('open'),null);
          await page.keyboard.press('Tab');
          await focus(notes);
          await page.keyboard.type('Keep the handoff notes.');
          await page.keyboard.press('Tab');
          await focus(page.locator('summary'));
          await page.keyboard.press('Enter');
          await page.keyboard.press('Tab');
          await focus(input);
          await visible('#routing-label');
          await page.keyboard.press('Shift+Tab');
          await focus(page.locator('summary'));
          await page.keyboard.press('Enter');
          await page.keyboard.press('Tab');
          await focus(save);
          await page.keyboard.press('Enter');
          await focus(input);
          assert.equal(await input.getAttribute('aria-invalid'),'true');
          assert.equal(await input.getAttribute('aria-describedby'),'label-error');
          assert.equal(await page.locator('#label-error').innerText(),'Enter a label with at least 3 characters.');
          await visible('#routing-label');
          await visible('#label-error');
          const [docScroll,innerScroll] = await scroll();
          if (height>440) {
            assert.equal(docScroll,0,context+' page should not scroll when the pane owns scrolling');
            assert.ok(innerScroll>0,context+' pane did not reveal the error');
          } else {
            assert.ok(docScroll>0,context+' short-height mode must use the document');
            assert.equal(innerScroll,0,context+' short-height mode must not trap the scroll in a pane');
          }
          assert.ok(await panel.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
          if (process.env.PROTECTED_FORM_SCREENSHOTS) await page.screenshot({path:join(process.env.PROTECTED_FORM_SCREENSHOTS,name+'-'+width+'x'+height+'.png')});
          await page.keyboard.type('Night handoff');
          await page.keyboard.press('Tab');
          await focus(save);
          await page.keyboard.press('Enter');
          assert.equal(await input.getAttribute('aria-invalid'),null);
          assert.equal(await page.getByRole('status').innerText(),'Settings saved for this demo.');
          assert.equal(await notes.inputValue(),'Keep the handoff notes.');
          assert.deepEqual(errors,[]);
          console.log(context+': focus/error visible, correct scroll owner, draft preserved PASS');
        } finally {await page.close();}
      }
    } finally {await browser.close();}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
