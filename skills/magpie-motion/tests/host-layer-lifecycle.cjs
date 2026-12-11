const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

(async () => {
  const file = process.env.HOST_LAYER_FIXTURE || join(__dirname,'../examples/host-layer-lifecycle.html');
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['chromium']) {
    const engine={chromium,webkit}[name];
    if(!engine) throw Error('Expected chromium or webkit');
    const browser=await engine.launch({executablePath:name==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try {
      for(const [width,reduce] of [[320,false],[960,false],[320,true]]) {
        const page=await browser.newPage({viewport:{width,height:680},reducedMotion:reduce?'reduce':'no-preference'});
        try {
          const errors=[];
          page.on('pageerror',e=>errors.push(e.message));
          await page.goto(pathToFileURL(resolve(file)).href);
          const state=()=>page.evaluate(()=>{
            const host=document.querySelector('dialog'), popup=document.querySelector('#formats'), anchor=document.querySelector('#format-anchor');
            return {host:host.open,popup:popup.matches(':popover-open'), hidden:popup.hidden,expanded:anchor.getAttribute('aria-expanded'),
              animations:document.getAnimations().length,focus:document.activeElement.id};
          });
          const enter=el=>page.locator(el).press('Enter');
          async function hold(target) {
            const n=await page.locator(target).evaluate(el=>{
              const anim=el.getAnimations()[0];
              if(!anim)return 0;
              anim.pause();anim.currentTime=Number(anim.effect.getTiming().duration)*.35;
              (window.held ||= []).push(anim);
              return 1;
            });
            assert.equal(n,reduce?0:1,'expected an in-flight animation before closing');
          }
          const noTracks=async()=>{
            assert.ok(await page.evaluate(()=>(window.held||[]).every(anim=>anim.playState==='idle')),'obsolete animation not canceled');
          };
          await enter('#open-editor');
          await hold('dialog');
          await enter('#format-anchor');
          await hold('#formats');
          let s=await state();
          assert.equal(s.popup,true);
          assert.equal(s.focus,'format-markdown');
          assert.ok(await page.locator('#close-editor').evaluate(el=>{
            const r=el.getBoundingClientRect();
            const hit=document.elementFromPoint(r.left+5,r.top+r.height/2);
            return hit===el || el.contains(hit);
          }),'the flyout must not cover the close control');
          await enter('#close-editor');
          s=await state();
          assert.equal(s.host,false);
          assert.equal(s.popup,false,'child top-layer surface leaked');
          assert.equal(s.hidden,true,'child not explicitly cleared');
          assert.equal(s.expanded,'false','child opener still reports expanded');
          assert.equal(s.animations,0);
          assert.equal(s.focus,'open-editor');
          await noTracks();
          // Exercise repeated controlled close and reopen in the same task,
          // before the browser dispatches the previous close event.
          await page.evaluate(()=>{
            document.querySelector('#open-editor').click();
            document.querySelector('#format-anchor').click();
            document.querySelector('#close-editor').click();
            document.querySelector('#open-editor').click();
            document.querySelector('#format-anchor').click();
          });
          await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
          s=await state();
          assert.equal(s.host,true);
          assert.equal(s.popup,true,'old close event disturbed the reopened editor');
          await page.keyboard.press('Escape');
          s=await state();
          assert.equal(s.host,true);
          assert.equal(s.popup,false);
          assert.equal(s.focus,'format-anchor');
          await enter('#format-anchor');
          await page.locator('dialog').evaluate(el=>el.close());
          await page.waitForFunction(()=>document.querySelector('#formats').hidden);
          s=await state();
          assert.equal(s.host,false);
          assert.equal(s.popup,false);
          assert.equal(s.animations,0);
          assert.deepEqual(errors,[]);
          console.log(name+' '+width+' '+(reduce?'reduce':'normal')+': closed host, no orphan layer or track PASS');
        } finally {await page.close();}
      }
    } finally {await browser.close();}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
