const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||process.env.CHROMIUM_PATH||undefined});
 try {
  const page=await browser.newPage({viewport:{width:900,height:700}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(resolve(process.env.SCROLL_FIXTURE||require('node:path').join(__dirname,'../examples/scroll-handoff.html'))).href);
  const view=page.locator('#viewport'), reveal=page.locator('#reveal');
  const state=()=>view.evaluate(e=>[e.scrollTop,e.style.overflowAnchor]);
  const immediate=await page.evaluate(()=>{
   const v=document.querySelector('#viewport'), reveal=document.querySelector('#reveal');
   const scrollTo=v.scrollTo;
   v.scrollTo=()=>{}; // Hold the synthetic trip in flight without relying on engine timing.
   try {
    v.scrollTop=1000;
    reveal.click();
    const start=v.style.overflowAnchor;
    v.dispatchEvent(new WheelEvent('wheel',{deltaY:90}));
    return [start,v.style.overflowAnchor];
   }finally{v.scrollTo=scrollTo;}
  });
  assert.deepEqual(immediate,['none','auto'],'user input synchronously releases anchoring');
  await view.evaluate(e=>e.scrollTop=1000);
  await reveal.click();
  assert.equal((await state())[1],'none','briefly suppress scroll anchoring');
  await view.hover();
  await page.mouse.wheel(0,330);
  await page.waitForFunction(()=>document.querySelector('#viewport').style.overflowAnchor==='auto');
  await page.waitForTimeout(500);
  assert.ok((await state())[0]>100,'wheel takes over rather than being pulled back to top');
  await view.evaluate(e=>e.scrollTop=900);
  await page.evaluate(()=>{const b=document.querySelector('#reveal'); b.click(); b.click();});
  await page.waitForFunction(()=>{const e=document.querySelector('#viewport');return e.scrollTop===0&&e.style.overflowAnchor==='auto'});
  await page.emulateMedia({reducedMotion:'reduce'});
  await view.evaluate(e=>e.scrollTop=900);
  await reveal.click();
  assert.deepEqual(await state(),[0,'auto'],'reduced motion settles without lingering override');
  assert.deepEqual(errors,[]);
  console.log('PASS scroll handoff: wheel wins; rapid reveal and reduced motion restore original anchoring');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
