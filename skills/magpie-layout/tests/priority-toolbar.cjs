const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

(async () => {
  const fixture = process.env.PRIORITY_TOOLBAR_FIXTURE || join(__dirname, '../examples/priority-toolbar.html');
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['chromium']) {
    const engine = { chromium, webkit }[name];
    if (!engine) throw Error('Expected chromium or webkit');
    const browser = await engine.launch({ executablePath: name === 'chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined });
    try {
      const url = pathToFileURL(resolve(fixture)).href;
      const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
      page.setDefaultTimeout(3500);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url);
      const mode = value => page.waitForFunction(m => document.querySelector('#surface')?.dataset.mode === m, value);
      const save = page.getByRole('button', {name:'Save draft'});
      const exportButton = page.getByRole('button', {name:'Export report'});
      const copy = page.getByRole('button', {name:'Copy link'});
      const more = page.locator('summary');
      const constrain = value => page.locator('#surface').evaluate((el, width) => el.style.maxInlineSize = width, value);
      const focus = async (el, label) => assert.equal(await el.evaluate(node => node === document.activeElement), true, label);
      const fit = async () => {
        assert.equal(await save.isVisible(), true, 'primary action must stay visible');
        const fits = await save.evaluate(el => {
          const a = el.getBoundingClientRect();
          const b = document.querySelector('#surface').getBoundingClientRect();
          return a.left >= b.left && a.right <= b.right + 1 &&
            document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
        });
        assert.ok(fits, 'primary action clipped or document overflows');
      };
      await mode('wide');
      await page.keyboard.press('Tab');
      await focus(save,'primary action first in tab order');
      await page.keyboard.press('Tab');
      await focus(exportButton,'secondary action reachable');
      const original = await exportButton.elementHandle();
      await constrain('520px');
      await mode('compact');
      await focus(exportButton, 'focus remains during compact mode');
      assert.equal(await more.isVisible(), false);
      await constrain('350px');
      await mode('overflow');
      await fit();
      await focus(exportButton, 'focus follows moved action into open disclosure');
      assert.equal(await exportButton.evaluate((node, before) => node === before, original),true);
      await page.keyboard.press('Escape');
      await focus(more,'Escape returns focus to summary');
      assert.equal(await exportButton.isVisible(),false);
      await page.keyboard.press('Enter');
      await page.keyboard.press('Tab');
      await focus(exportButton,'Tab enters open disclosure');
      await page.keyboard.press('Tab');
      await focus(copy,'Tab reaches second action');
      await constrain('none');
      await mode('wide');
      await focus(copy,'focus follows moved action out of disclosure');
      await constrain('350px');
      await mode('overflow');
      await focus(copy,'focus follows second action into disclosure');
      await page.keyboard.press('Escape');
      await constrain('none');
      await mode('wide');
      await focus(save,'focused summary disappearing falls back to primary');
      await page.locator('#notes').focus();
      await page.setViewportSize({width:320,height:640});
      await mode('overflow');
      await fit();
      await focus(page.locator('#notes'),'no focus theft from page');
      assert.equal(await exportButton.isVisible(),false,'do not open when focus is elsewhere');
      await more.click();
      await exportButton.click();
      assert.equal(await page.getByRole('status').innerText(),'Export report selected.');
      assert.equal(await page.locator('#export').count(),1);
      assert.deepEqual(errors,[]);
      if (process.env.TOOLBAR_SCREENSHOTS) {
        await page.screenshot({path:join(process.env.TOOLBAR_SCREENSHOTS,name+'-320.png')});
        await page.setViewportSize({width:960,height:640});
        await mode('wide');
        await page.screenshot({path:join(process.env.TOOLBAR_SCREENSHOTS,name+'-960.png')});
      }
      const fallback = await browser.newPage({viewport:{width:320,height:640},javaScriptEnabled:false});
      await fallback.goto(url);
      assert.ok(await fallback.getByRole('button',{name:'Save draft'}).isVisible());
      assert.ok(await fallback.getByRole('button',{name:'Export report'}).isVisible(),'no JavaScript: keep secondary controls discoverable');
      console.log(name+' '+browser.version()+': 960/520/350/320 widths; keyboard resize and no-JS visibility PASS');
    } finally { await browser.close(); }
  }
})().catch(err=>{console.error(err);process.exitCode=1});
