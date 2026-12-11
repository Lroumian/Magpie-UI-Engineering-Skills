const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

(async () => {
  const fixture = process.env.WORKSPACE_SPLIT_FIXTURE || join(__dirname,'../examples/resizable-workspace.html');
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['chromium']) {
    const engine = { chromium, webkit }[name];
    if (!engine) throw new Error('Expected chromium or webkit');
    const browser = await engine.launch({ executablePath: name === 'chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined });
    try {
      const page = await browser.newPage({viewport:{width:1000,height:720}});
      page.setDefaultTimeout(4000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(pathToFileURL(resolve(fixture)).href);
      const split = page.getByRole('separator',{name:'Workspace navigation'});
      const data = page.getByRole('button',{name:'Export audit'});
      const current = page.getByRole('heading',{name:'Export audit'});
      const value = async () => Number(await split.getAttribute('aria-valuenow'));
      const focus = async target => assert.equal(await target.evaluate(el=>document.activeElement===el),true);
      const settle = (w, wide = true) => page.waitForFunction(([want, shown]) => {
        const wrap = document.querySelector('#workspace'), handle = document.querySelector('#split');
        return (wrap.dataset.mode === 'wide') === shown && (!shown || Number(handle.getAttribute('aria-valuenow')) === want);
      },[w,wide]);
      const mainWidth = () => page.locator('#content').evaluate(el=>el.getBoundingClientRect().width);
      const fit = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      assert.equal(await split.getAttribute('aria-controls'),'sidebar');
      assert.equal(await split.getAttribute('aria-orientation'),'vertical');
      await data.press('Enter');
      await current.waitFor({state:'visible'});
      await split.press('ArrowRight');
      assert.equal(await value(),256);
      await split.press('Shift+ArrowRight');
      assert.equal(await value(),288);
      await split.press('End');
      const max = Number(await split.getAttribute('aria-valuemax'));
      assert.equal(await value(),max);
      await split.press('ArrowRight');
      assert.equal(await value(),max);
      await split.press('Home');
      assert.equal(await value(),180);
      await focus(split);

      async function drag(dx, cancel) {
        const start = await value();
        const box = await split.boundingBox();
        assert.ok(box && box.width >= 24);
        await page.evaluate(() => {
          document.querySelector('#split').addEventListener('pointerdown', e => {
            window.__pointer = e.pointerId;
          },{once:true});
        });
        const x=box.x+box.width/2, y=box.y+box.height/2;
        await page.mouse.move(x,y);
        await page.mouse.down();
        await page.mouse.move(x+dx,y,{steps:8});
        await settle(start+dx);
        const preview = await value();
        if (cancel) await page.evaluate(() => {
          document.querySelector('#split').dispatchEvent(new PointerEvent('pointercancel',{pointerId:window.__pointer}));
        });
        await page.mouse.up();
        return preview;
      }
      assert.equal(await drag(70,true),250,'pointer previews are visible before commit');
      assert.equal(await value(),180,'pointercancel rolls back the preview');
      assert.equal(await drag(140,false),320,'pointer drag commits width');
      assert.equal(await value(),320);

      await page.locator('#frame').evaluate(el => { el.style.maxWidth='620px'; });
      await settle(236);
      assert.ok(await mainWidth()>=359,'container clamp reserves the minimum main width');
      assert.equal(await fit(),true);
      await focus(split);
      await page.setViewportSize({width:320,height:720});
      await settle(0,false);
      assert.equal(await split.count(),0,'narrow layout does not keep an unreachable handle');
      await focus(data);
      assert.equal(await current.isVisible(),true,'current route survives the reflow');
      assert.equal(await fit(),true);
      await page.locator('#frame').evaluate(el=>{el.style.maxWidth='';});
      await page.setViewportSize({width:1000,height:720});
      await settle(320);
      await focus(data);
      assert.equal(await current.isVisible(),true);
      assert.deepEqual(errors,[]);
      console.log(name,browser.version(),'keyboard, real drag, cancelled preview, main width reserve, narrow focus, preserved selection/width');
    } finally { await browser.close(); }
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
