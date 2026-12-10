// Requires the optional Playwright package and a Chromium installation.
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'), path=require('node:path');
(async()=>{
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,args:['--no-sandbox']});
try{
const page=await browser.newPage({viewport:{width:900,height:650}}), errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.goto(pathToFileURL(path.join(__dirname,'../examples/reorder.html')).href);
const row=()=>page.locator('li').allTextContents();
await page.getByRole('button',{name:'下移：排班'}).focus();
await page.keyboard.press('Enter');
assert.match((await row())[0],/论坛/);
assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-label')),'下移：排班');
assert.match(await page.locator('#feedback').textContent(),/第 2 位/);
const p=await page.getByRole('button',{name:'排序：排班'}).boundingBox(), target=await page.locator('li').first().boundingBox();
await page.mouse.move(p.x+p.width/2,p.y+p.height/2);
await page.mouse.down();
await page.mouse.move(target.x+15,target.y+10,{steps:5});
assert.equal(await page.locator('.preview').count(),1);
await page.keyboard.press('Escape');
await page.mouse.up();
assert.match((await row())[0],/论坛/);
assert.equal(await page.locator('.preview').count(),0);
await page.mouse.move(p.x+p.width/2,p.y+p.height/2);
await page.mouse.down();
await page.mouse.move(target.x+15,target.y+10,{steps:5});
await page.mouse.up();
assert.match((await row())[0],/排班/);
assert.match(await page.locator('#feedback').textContent(),/第 1 位/);
console.log('PASS interaction: keyboard reorder, focus, live text, Esc rollback, pointer commit');
assert.deepEqual(errors,[]);
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
