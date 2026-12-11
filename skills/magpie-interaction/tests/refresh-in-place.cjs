const assert = require('node:assert/strict');
const {join, resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium, webkit} = require('playwright');

async function run(name) {
  const engine = {chromium, webkit}[name];
  if (!engine) throw new Error('Expected chromium or webkit');
  const browser = await engine.launch({executablePath:name==='chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined});
  const fixture = process.env.REFRESH_IN_PLACE_FIXTURE || join(__dirname,'../examples/refresh-in-place.html');
  try {
    for (const width of [320, 960]) {
      const page = await browser.newPage({viewport:{width,height:780},reducedMotion:width===320?'reduce':'no-preference'});
      page.setDefaultTimeout(4000);
      const errors = [];
      page.on('pageerror', e=>errors.push(e.message));
      try {
        const start = new Date('2025-01-01T00:00:00Z');
        await page.clock.install({time:start});
        await page.clock.pauseAt(new Date(start.getTime()+1000));
        await page.goto(pathToFileURL(resolve(fixture)).href);
        const refresh = page.getByRole('button',{name:'Refresh usage'});
        const draft = page.getByRole('textbox',{name:'Handoff note'});
        const status = page.getByRole('status');
        const north = page.locator('#north');
        await refresh.waitFor();
        await page.evaluate(()=>{
          const watched = ['#refresh','#draft','#north','#report'].map(s=>document.querySelector(s));
          window.turn = {watched, edits:[], status:[]};
          document.addEventListener('focusin', e=>window.turn.edits.push(e.target.id));
          new MutationObserver(()=>window.turn.status.push(watched[3].textContent)).observe(watched[3],{childList:true, subtree:true, characterData:true});
        });
        await page.keyboard.press('Tab');
        assert.equal(await refresh.evaluate(el=>el===document.activeElement),true);
        await page.keyboard.press('Enter');
        assert.equal(await refresh.getAttribute('aria-disabled'),'true');
        assert.match(await status.textContent(),/Refreshing/);
        assert.equal(await north.textContent(),'42%');
        if(width===320) assert.equal(await page.locator('#refresh svg').evaluate(el=>getComputedStyle(el).animationName),'none');
        await page.keyboard.press('Enter');
        await page.keyboard.press('Tab');
        assert.equal(await draft.evaluate(el=>el===document.activeElement),true,'busy trigger remains in tab order');
        await page.keyboard.type('Draft stays.');
        await draft.evaluate(el=>el.setSelectionRange(2,7));
        await page.clock.runFor(800);
        assert.equal(await north.textContent(),'45%','duplicate activation does not start a second refresh');
        assert.equal(await draft.evaluate(el=>el===document.activeElement),true,'async completion must not steal focus');
        assert.deepEqual(await draft.evaluate(el=>[el.value,el.selectionStart,el.selectionEnd]),['Draft stays.',2,7]);
        assert.equal(await refresh.getAttribute('aria-disabled'),null);
        assert.equal(await page.evaluate(()=>window.turn.watched.every(el=>el.isConnected)),true,'interactive DOM must survive in-place');
        assert.deepEqual(await page.evaluate(()=>window.turn.edits),['refresh','draft']);
        assert.deepEqual(await page.evaluate(()=>window.turn.status),['Refreshing usage…','Usage refreshed.']);
        assert.equal(await status.textContent(),'Usage refreshed.');
        await page.getByRole('checkbox',{name:'Simulate failure'}).check();
        await refresh.press('Enter');
        await page.clock.runFor(800);
        assert.equal(await refresh.evaluate(el=>el===document.activeElement),true,'focused refresh trigger survives pending and failure');
        assert.match(await status.textContent(),/last confirmed.*retry/i);
        assert.equal(await north.textContent(),'45%','failed refresh keeps confirmed value');
        await page.getByRole('checkbox',{name:'Simulate failure'}).uncheck();
        await refresh.press('Enter');
        await page.clock.runFor(800);
        assert.equal(await north.textContent(),'48%');
        assert.equal(await draft.inputValue(),'Draft stays.');
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        assert.deepEqual(errors,[]);
        console.log(name,browser.version(),width,'pending/failure/retry; same focus, selection and controls');
      } finally { await page.close(); }
    }
  } finally {await browser.close();}
}
(async()=>{for(const name of process.argv.slice(2).length?process.argv.slice(2):['chromium'])await run(name);})()
  .catch(e=>{console.error(e);process.exitCode=1;});
