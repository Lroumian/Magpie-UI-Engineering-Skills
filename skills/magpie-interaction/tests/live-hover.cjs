const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

(async () => {
  const html = process.env.LIVE_HOVER_FIXTURE || join(__dirname,'../examples/live-hover.html');
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['chromium']) {
    const engine = { chromium, webkit }[name];
    if (!engine) throw new Error('Expected chromium or webkit');
    const browser = await engine.launch({executablePath:name==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try {
      for (const width of [320,960]) {
        const page = await browser.newPage({viewport:{width,height:860}});
        page.setDefaultTimeout(4000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const start = new Date('2025-01-01T00:00:00Z');
        await page.clock.install({time:start});
        await page.clock.pauseAt(new Date(start.getTime()+1000));
        await page.goto(pathToFileURL(resolve(html)).href);
        const run = page.getByRole('button',{name:'Run six updates'});
        const alpha = page.getByRole('button',{name:'Inventory scan'});
        const beta = page.getByRole('button',{name:'Export audit'});
        const report = page.getByRole('status');
        const preview = page.locator('#preview-title');
        await run.press('Enter');
        await page.keyboard.press('Tab');
        assert.equal(await alpha.evaluate(el => el===document.activeElement),true);
        const paintBefore = await beta.evaluate(el => getComputedStyle(el).backgroundColor);
        const box = await beta.boundingBox();
        await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5);
        assert.match(await preview.textContent(),/Export audit/);
        assert.notEqual(await beta.evaluate(el => getComputedStyle(el).backgroundColor),paintBefore,'hover shade is observable');
        assert.equal(await beta.getAttribute('aria-pressed'),'false','hover must not commit selection');
        await page.evaluate(() => {
          const list = document.querySelector('#flows');
          const held = list.querySelector('[data-flow="export"]');
          const anchor = document.activeElement;
          const surface = document.querySelector('#preview');
          const shade = getComputedStyle(held).backgroundColor;
          window.samples = {frames:0,missing:0, lostHover:0, lostFocus:0, replacedStage:0, changedShade:0};
          window.stopSampling = false;
          function check() {
            const s = window.samples;
            s.frames++;
            if (held !== list.querySelector('[data-flow="export"]')) s.missing++;
            if (!held.matches(':hover')) s.lostHover++;
            if (getComputedStyle(held).backgroundColor !== shade) s.changedShade++;
            if (anchor !== document.activeElement) s.lostFocus++;
            if (surface !== document.querySelector('#preview')) s.replacedStage++;
            if (!window.stopSampling) requestAnimationFrame(check);
          }
          requestAnimationFrame(check);
        });
        const seen = [];
        for (let i=0;i<6;i++) {
          await page.clock.runFor(120);
          seen.push(await beta.locator('.latency').textContent());
        }
        const samples = await page.evaluate(() => {window.stopSampling=true;return window.samples;});
        assert.ok(samples.frames>25,'sample intermediate hover frames, not only the end');
        assert.deepEqual({...samples,frames:0},{frames:0,missing:0,lostHover:0,lostFocus:0,replacedStage:0,changedShade:0},'changed data must not replace the hovered row or steal focus');
        assert.equal(new Set(seen).size,6,'six changed payloads rendered');
        assert.equal(await beta.locator('.stage').textContent(),'Delivered');
        assert.equal(await report.textContent(),'Pinned: Inventory scan.','background work does not reannounce');
        const stageBox = await page.locator('#preview').boundingBox();
        await page.mouse.move(stageBox.x + stageBox.width/2,stageBox.y + stageBox.height/2);
        assert.match(await preview.textContent(),/Export audit/,'moving onto the preview does not clear it');
        assert.equal(await alpha.evaluate(el=>el===document.activeElement),true,'crossing into the preview never steals focus');
        await page.mouse.move(2,2);
        assert.match(await preview.textContent(),/Inventory scan/,'leaving comparison restores focused selection');
        await page.keyboard.press('Tab');
        await page.keyboard.press('Space');
        assert.equal(await beta.getAttribute('aria-pressed'),'true');
        assert.equal(await beta.evaluate(el=>el===document.activeElement),true);
        assert.match(await report.textContent(),/Pinned: Export audit/);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        assert.deepEqual(errors,[]);
        console.log(name,browser.version(),width,samples.frames,'hovered row frames without replacement or lost focus');
        await page.close();
      }
    } finally { await browser.close(); }
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
