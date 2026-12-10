const {chromium}=require('playwright');
const {join,resolve}=require('node:path'), {pathToFileURL}=require('node:url'), assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:900,height:550}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(resolve(process.env.OVERLAY_FIXTURE || join(__dirname,'../examples/anchored-overlay.html'))).href);
  const out=await page.evaluate(async()=>{
   const panel=document.getElementById('overlay'), opener=document.getElementById('source');
   const box=el=>{const b=el.getBoundingClientRect();return [b.x,b.y,b.width,b.height];};
   opener.click();
   const before=panel.getAnimations()[0];
   before.pause(); await before.ready; before.currentTime=120;
   const first=box(panel);
   panel.style.width='420px';
   await new Promise(resolve=>{
    const watch=new ResizeObserver(()=>{ if(panel.getAnimations()[0]!==before){watch.disconnect();resolve();} });
    watch.observe(panel);
    setTimeout(()=>{watch.disconnect();resolve();},1000);
   });
   const after=panel.getAnimations()[0];
   const resized=box(panel);
   if(!after||after===before)return {first,resized,failed:'animation not retargeted'};
   const remaining=after.effect.getTiming().duration;
   after.currentTime=60;
   const beforeClose=box(panel);
   const dismiss=document.getElementById('done'); dismiss.focus(); dismiss.click();
   const exit=panel.getAnimations()[0];
   exit.pause();await exit.ready;exit.currentTime=0;
   const closeStart=box(panel);
   exit.finish();await exit.finished;await Promise.resolve();
   return {first,resized,beforeClose,closeStart,remaining,hidden:panel.hidden,inert:panel.inert,restored:document.activeElement===opener};
  });
  assert.equal(out.failed,undefined);
  const maxDiff=(x,y)=>Math.max(...x.map((n,i)=>Math.abs(n-y[i])));
  assert.ok(maxDiff(out.first,out.resized)<=2,JSON.stringify(out));
  assert.ok(maxDiff(out.beforeClose,out.closeStart)<=2,JSON.stringify(out));
  assert.equal(out.remaining,280,JSON.stringify(out));
  assert.ok(out.hidden&&out.inert&&out.restored,JSON.stringify(out));
  assert.deepEqual(errors,[]);
  console.log('PASS: retarget width and interrupt with close without a jump greater than 2 CSS px; retain 280ms budget and restore focus.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
