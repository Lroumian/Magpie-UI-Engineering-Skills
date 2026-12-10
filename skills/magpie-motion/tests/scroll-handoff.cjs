const { launchMotionBrowser } = require('./launch-browser.cjs');
const assert=require('node:assert/strict');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await launchMotionBrowser();
 try {
  const page=await browser.newPage({viewport:{width:900,height:700}});
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(resolve(process.env.SCROLL_FIXTURE||require('node:path').join(__dirname,'../examples/scroll-handoff.html'))).href);
  const view=page.locator('#viewport'), reveal=page.locator('#reveal');
  const supported = await page.evaluate(() => CSS.supports('overflow-anchor', 'none'));
  const state = () => view.evaluate(e => [e.scrollTop, e.style.getPropertyValue('overflow-anchor'), e.style.getPropertyPriority('overflow-anchor')]);
  const original = supported ? ['auto', 'important'] : ['', ''];
  for (const kind of ['wheel', 'keyboard']) {
   const immediate = await page.evaluate(kind => {
    const v = document.querySelector('#viewport');
    const reveal = document.querySelector('#reveal');
    const scrollTo = v.scrollTo;
    const anchor = () => [v.style.getPropertyValue('overflow-anchor'), v.style.getPropertyPriority('overflow-anchor')];
    v.style.setProperty('overflow-anchor', 'auto', 'important');
    const hadOwnAnchor = Object.hasOwn(v.style, 'overflowAnchor');
    v.scrollTop = 1000;
    v.scrollTo = () => {}; // A deterministic interruption gate, not a substitute for the trusted wheel below.
    try {
     reveal.click();
     const start = anchor();
     const event = kind === 'wheel' ? new WheelEvent('wheel', {deltaY:90}) : new KeyboardEvent('keydown', {key:'PageDown'});
     v.dispatchEvent(event);
     return [start, anchor(), Object.hasOwn(v.style, 'overflowAnchor') !== hadOwnAnchor];
    } finally { v.scrollTo = scrollTo; }
   }, kind);
   assert.deepEqual(immediate, [supported ? ['none', ''] : ['', ''], original, false], kind + ' releases anchoring and restores declaration priority');
  }
  await view.hover();
  await page.evaluate(() => {
   const v = document.querySelector('#viewport');
   v.scrollTop = 1000;
   v.dataset.beforeGesture = String(v.scrollTop);
   v.addEventListener('wheel', event => {
    if (event.isTrusted) v.dataset.wheelReceived = 'yes';
   }, {capture:true, once:true, passive:true});
   document.querySelector('#reveal').click();
  });
  await page.mouse.wheel(0, 330);
  const movedDown = () => {
   const v = document.querySelector('#viewport');
   return v.dataset.wheelReceived === 'yes' && v.scrollTop > Number(v.dataset.beforeGesture) + 16;
  };
  await page.waitForFunction(movedDown);
  // Observe past the usual smooth-scroll window to catch a late pull back.
  await page.waitForTimeout(500);
  assert.ok(await page.evaluate(movedDown), 'wheel position survives the programmatic return');
  assert.deepEqual((await state()).slice(1), original, 'original inline declaration survives trusted input');
  await view.evaluate(e => e.scrollTop = 900);
  await page.evaluate(() => { const b = document.querySelector('#reveal'); b.click(); b.click(); });
  await page.waitForFunction(([value, priority]) => {
   const v = document.querySelector('#viewport');
   return v.scrollTop === 0 && v.style.getPropertyValue('overflow-anchor') === value
    && v.style.getPropertyPriority('overflow-anchor') === priority;
  }, original);
  assert.deepEqual(await state(), [0, ...original], 'rapid reveals restore the original declaration');
  await page.emulateMedia({reducedMotion:'reduce'});
  await view.evaluate(e => e.scrollTop = 900);
  await reveal.click();
  assert.deepEqual(await state(), [0, ...original], 'reduced motion settles without lingering override');
  assert.deepEqual(errors,[]);
  console.log('PASS scroll handoff: wheel / keyboard, rapid reveal, reduced motion; overflow-anchor supported=' + supported);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
