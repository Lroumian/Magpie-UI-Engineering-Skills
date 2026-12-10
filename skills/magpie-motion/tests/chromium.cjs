// Requires the optional Playwright package and a Chromium installation.
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'), path=require('node:path');
(async()=>{
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,args:['--no-sandbox']});
try{
const page=await browser.newPage({viewport:{width:900,height:650}}), errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.goto(pathToFileURL(path.join(__dirname,'../examples/reversible-panel.html')).href);
await page.evaluate(async()=>{for(let i=0;i<5;i++){document.querySelector('#toggle').click();await new Promise(r=>setTimeout(r,35));}});
await page.waitForFunction(()=>!document.querySelector('#panel').hidden && !document.querySelector('#panel').getAnimations().length);
assert.equal(await page.locator('#toggle').getAttribute('aria-expanded'),'true');
await page.locator('#dismiss').focus();
await page.locator('#dismiss').press('Enter');
assert.equal(await page.evaluate(()=>document.activeElement.id),'toggle');
await page.waitForFunction(()=>document.querySelector('#panel').hidden && document.querySelector('#panel').inert);
await page.emulateMedia({reducedMotion:'reduce'});
await page.locator('#toggle').click();
assert.equal(await page.locator('#panel').evaluate(n=>n.getAnimations().length),0);
await page.emulateMedia({reducedMotion:'no-preference'});
await page.locator('#quiet').check();
await page.locator('#toggle').click();
assert.equal(await page.locator('#panel').evaluate(n=>n.hidden&&n.inert),true);
console.log('PASS motion: reversal, focus return, both reduced-motion branches');
assert.deepEqual(errors,[]);
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
