const assert = require('node:assert/strict');
const {join, resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium, webkit} = require('playwright');
const fixture = process.env.PARALLEL_PANES_FIXTURE || join(__dirname,'../examples/parallel-panes.html');

async function run(name) {
  const engine = {chromium, webkit}[name];
  if (!engine) throw new Error('Expected chromium or webkit');
  const browser = await engine.launch({executablePath:name==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
  const page = await browser.newPage({viewport:{width:1220,height:740},reducedMotion:'reduce'});
  try {
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(4500);
    const open=async()=>{ await page.goto(pathToFileURL(resolve(fixture)).href); };
    await open();
    const rects=()=>page.evaluate(()=>{
      const box=id=>document.getElementById(id).getBoundingClientRect().toJSON();
      return [box('primary'),box('secondary'),box('queue-port'),box('capacity-port')];
    });
    const settled=()=>page.waitForFunction(()=>{
      const box=document.getElementById('queue-port').getBoundingClientRect();
      return Math.abs(innerHeight-(box.bottom+scrollY)-44)<=2;
    });
    await settled();
    const [left,right,first,second]=await rects();
    assert.ok(right.x>=left.right,'wide panes must be side by side');
    assert.ok(Math.abs(first.bottom-second.bottom)<=1,'wide scrollports share a baseline');
    assert.ok(first.bottom<=740,'wide queues remain inside usable height');
    const queue=page.getByRole('region',{name:'Dispatch queue'});
    const capacity=page.getByRole('region',{name:'Capacity'});
    await page.keyboard.press('Tab');
    assert.ok(await page.getByRole('link',{name:'Jump to capacity'}).evaluate(el=>el===document.activeElement));
    await page.keyboard.press('Tab');
    assert.ok(await queue.evaluate(el=>el===document.activeElement));
    const scroll=()=>page.evaluate(()=>[document.getElementById('queue-port').scrollTop,document.getElementById('capacity-port').scrollTop,window.scrollY]);
    const initial=await scroll();
    await page.keyboard.press('PageDown');
    await page.waitForFunction(()=>document.getElementById('queue-port').scrollTop>0);
    assert.deepEqual((await scroll()).slice(1),initial.slice(1),'queue keyboard scroll must not move sibling or document');
    const task=page.getByRole('button',{name:'Dispatch 01',exact:true});
    await task.press('Enter');
    assert.equal(await task.getAttribute('aria-pressed'),'true');
    await task.evaluate(el=>window.heldTask=el);
    await page.setViewportSize({width:1220,height:1000});
    await page.waitForFunction(h=>document.getElementById('queue-port').clientHeight>=h+200,first.height);
    await settled();
    const tall=await rects();
    assert.ok(Math.abs(tall[2].bottom-tall[3].bottom)<=1,'both panes grow to the same tall baseline');
    await page.evaluate(()=>document.querySelector('.stage').style.paddingBlock='40px');
    await settled();
    const grownHeader=await rects();
    assert.ok(grownHeader[2].height<tall[2].height-45,'the panes give space back to a growing header');
    assert.ok(await task.evaluate(el=>el===document.activeElement));
    // Simulate an enclosing inspector taking space without touching viewport.
    await page.evaluate(()=>document.getElementById('shell').style.inlineSize='470px');
    await page.waitForFunction(()=>document.getElementById('secondary').getBoundingClientRect().top>document.getElementById('primary').getBoundingClientRect().bottom);
    assert.ok(await task.evaluate(el=>el===window.heldTask && el===document.activeElement),'width change preserves active control and node');
    assert.equal(await task.getAttribute('aria-pressed'),'true');
    await page.setViewportSize({width:320,height:640});
    await open();
    const narrow=await rects();
    assert.ok(narrow[1].top>narrow[0].bottom && narrow[1].top<640,'narrow first list must not bury the second pane');
    assert.ok(narrow[2].height<=220,'stacked queue cap is independent of row count');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'capacity-heading','the jump puts keyboard focus at the destination heading');
    await page.keyboard.press('Tab');
    assert.ok(await capacity.evaluate(el=>el===document.activeElement),'Tab after jump enters second pane');
    assert.deepEqual(errors,[]);
    console.log(name,browser.version(),'wide/short, wide/tall, constrained container, 320px; aligned bottoms, independent scroll, stable focus and jump');
  } finally {await browser.close();}
}

(async()=>{for(const name of process.argv.slice(2).length?process.argv.slice(2):['chromium']) await run(name);})()
  .catch(e=>{console.error(e);process.exitCode=1;});
