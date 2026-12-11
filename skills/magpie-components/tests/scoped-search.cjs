const assert = require('node:assert/strict');
const {join,resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium,webkit} = require('playwright');
const fixture = process.env.SCOPED_SEARCH_FIXTURE || join(__dirname,'../examples/scoped-search.html');

async function run(name) {
  const engine = {chromium,webkit}[name];
  if(!engine) throw new Error('Expected chromium or webkit');
  const browser = await engine.launch({executablePath:name==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
  try {
    for(const width of [320,960]){
      const page=await browser.newPage({viewport:{width,height:760},colorScheme:width===320?'light':'dark'});
      try{
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        page.setDefaultTimeout(4000);
        const start=new Date('2025-01-01T00:00:00Z');
        await page.clock.install({time:start});
        await page.clock.pauseAt(new Date(start.getTime()+1000));
        await page.goto(pathToFileURL(resolve(fixture)).href);
        const query=page.getByRole('searchbox',{name:'Search term'});
        const scope=page.getByLabel('Search scope');
        const current=page.getByRole('region',{name:'Current workspace'});
        const other=page.getByRole('region',{name:'Other workspaces'});
        const currentStatus=current.getByRole('status'), otherStatus=other.getByRole('status');
        const retry=other.getByRole('button',{name:'Search other workspaces again'});
        const failure=page.getByRole('checkbox',{name:'Simulate other-workspace failure'});
        const search=async value=>{await query.fill(value);await query.press('Enter');};
        await search('relay');
        await page.clock.runFor(200);
        assert.match(await currentStatus.textContent(),/1 match/);
        assert.match(await otherStatus.textContent(),/Indexing.*1 of 3/,'partial indexing is not an empty result');
        assert.doesNotMatch(await otherStatus.textContent(),/no results/i);
        assert.match(await current.getByRole('listitem').textContent(),/Relay deployment/);
        await page.clock.runFor(420);
        assert.match(await otherStatus.textContent(),/1 match/);
        assert.match(await other.getByRole('listitem').textContent(),/Relay handoff/);
        assert.ok(await query.evaluate(el=>el===document.activeElement));
        await search('missing');
        await page.clock.runFor(620);
        assert.match(await currentStatus.textContent(),/No results.*missing/);
        assert.match(await otherStatus.textContent(),/No results.*missing/);
        await failure.check();
        await search('relay');
        await page.clock.runFor(620);
        assert.match(await otherStatus.textContent(),/Could not search other workspaces/,'failure must not masquerade as no matches');
        assert.match(await currentStatus.textContent(),/1 match/);
        await current.getByRole('listitem').evaluate(el=>window.kept=el);
        await failure.uncheck();
        await retry.press('Enter');
        await retry.press('Enter');
        assert.equal(await retry.getAttribute('aria-disabled'),'true');
        await page.clock.runFor(620);
        assert.match(await otherStatus.textContent(),/1 match/);
        assert.ok(await retry.evaluate(el=>el===document.activeElement),'retry completion keeps keyboard focus');
        assert.ok(await current.getByRole('listitem').evaluate(el=>el===window.kept),'retry must not replace unaffected results');
        await search('relay');
        await page.clock.runFor(185);
        await scope.selectOption('current');
        await page.clock.runFor(630);
        assert.equal(await other.isVisible(),false);
        assert.match(await currentStatus.textContent(),/1 match/);
        assert.equal(await page.locator('#other li').count(),0,'late cross-scope response must not write to hidden scope');
        await scope.selectOption('both');
        await search('missing');
        await page.clock.runFor(630);
        assert.match(await otherStatus.textContent(),/No results.*missing/);
        assert.equal(await other.getByRole('listitem').count(),0);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        assert.deepEqual(errors,[]);
        console.log(name,browser.version(),width,'partial/empty/error/retry, scope isolation and stable keyboard focus');
      }finally{await page.close();}
    }
  }finally{await browser.close();}
}
(async()=>{for(const name of process.argv.slice(2).length?process.argv.slice(2):['chromium']) await run(name);})()
  .catch(e=>{console.error(e);process.exitCode=1;});
