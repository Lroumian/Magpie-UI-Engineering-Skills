const assert = require('node:assert/strict');
const { resolve, join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');
const { expect } = require('playwright/test');

(async () => {
  const engines = process.argv.slice(2).length ? process.argv.slice(2) : ['chromium'];
  for (const engine of engines) {
    const type = new Map([['chromium',chromium],['webkit',webkit]]).get(engine);
    if (!type) throw new Error('Expected chromium or webkit');
    const browser = await type.launch({executablePath: engine==='chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined});
    try {
      const page = await browser.newPage({viewport:{width:320,height:480}});
      page.setDefaultTimeout(4000);
      const errors=[];
      page.on('pageerror', error=>errors.push(error.message));
      await page.goto(pathToFileURL(resolve(process.env.TOOLTIP_FIXTURE ||
        join(__dirname,'../examples/tooltip.html'))).href);
      const before = page.getByRole('button',{name:'Preview delivery'});
      const trigger = page.getByRole('button',{name:'Test delivery'});
      const after = page.getByRole('button',{name:'Close preview'});
      const hint = page.locator('#delivery-tip');
      assert.equal(await hint.count(),1,'stable tooltip ID is present before disclosure');
      assert.equal(await trigger.getAttribute('aria-describedby'),'delivery-tip');
      assert.equal(await hint.getAttribute('role'),'tooltip');
      assert.equal(await hint.isVisible(),false);
      await expect(trigger).toHaveAccessibleDescription('Uses the current preview payload, including unsaved field changes.');

      await trigger.evaluate(el => el.addEventListener('pointerenter', () => {
        window.wasHiddenAtEntry=document.querySelector('#delivery-tip').hidden;
      }, {once:true}));
      await trigger.hover();
      assert.equal(await page.evaluate(()=>window.wasHiddenAtEntry),true,'mouse hover does not open synchronously');
      await page.mouse.move(5,5);
      await page.waitForTimeout(430);
      assert.equal(await hint.isVisible(),false,'leaving early cancels pending hover');
      await trigger.hover();
      await hint.waitFor({state:'visible'});
      assert.ok(await hint.evaluate(e=>{
        const r=e.getBoundingClientRect(), b=document.querySelector('#test-delivery').getBoundingClientRect();
        return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<b.top;
      }),'near edge, tooltip flips above and fits');
      const target=await hint.boundingBox();
      await page.mouse.move(Math.round(target.x+target.width*.8),Math.round(target.y+target.height*.6),{steps:5});
      // Intentionally outwait the leave grace window while hovering the tooltip.
      await page.waitForTimeout(155);
      assert.equal(await hint.isVisible(),true,'pointer can enter and remain over the tooltip');
      await page.mouse.move(5,5);
      await hint.waitFor({state:'hidden'});
      await trigger.hover();
      await hint.waitFor({state:'visible'});
      await page.keyboard.press('Escape');
      assert.equal(await hint.isVisible(),false,'Escape also dismisses without moving the pointer');
      await page.waitForTimeout(430);
      assert.equal(await hint.isVisible(),false,'hover cannot immediately reopen a dismissed tip');
      await page.mouse.move(5,5);

      await before.focus();
      await page.keyboard.press('Tab');
      assert.equal(await trigger.evaluate(e=>document.activeElement===e),true);
      assert.equal(await hint.isVisible(),true,'keyboard focus opens synchronously');
      assert.equal(await hint.locator('button,a,input,[tabindex]').count(),0,'tooltip is not a focus destination');
      await page.keyboard.press('Escape');
      assert.equal(await hint.isVisible(),false,'Escape dismisses the visible tooltip');
      assert.equal(await trigger.evaluate(e=>document.activeElement===e),true,'Escape does not steal or move focus');
      await page.waitForTimeout(430);
      assert.equal(await hint.isVisible(),false,'dismissed tooltip stays closed for the current focus');
      await page.keyboard.press('Tab');
      assert.equal(await after.evaluate(e=>document.activeElement===e),true);
      await page.keyboard.press('Shift+Tab');
      assert.equal(await hint.isVisible(),true,'a new focus cycle opens again');
      await page.keyboard.press('Tab');
      assert.equal(await hint.isVisible(),false,'blur closes when pointer is absent');
      await trigger.dispatchEvent('pointerenter',{pointerType:'touch'});
      await page.waitForTimeout(430);
      assert.equal(await hint.isVisible(),false,'touch pointer events do not start hover timing');
      assert.deepEqual(errors,[]);
      console.log('PASS '+engine+' '+browser.version()+': delayed and cancellable hover, focus, Escape, hover persistence, narrow placement');
    } finally { await browser.close(); }
  }
})().catch(e => { console.error(e); process.exitCode=1; });
