const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

(async () => {
  const target = process.env.LAYERED_MENU_FIXTURE || join(__dirname,'../examples/layered-menu.html');
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['chromium']) {
    const engine = {chromium,webkit}[name];
    if (!engine) throw Error('Expected chromium or webkit');
    const browser = await engine.launch({executablePath:name==='chromium'?process.env.CHROMIUM_EXECUTABLE:undefined});
    try {
      for (const width of [320,960]) {
        const page = await browser.newPage({viewport:{width,height:690}});
        try {
          const errors=[];
          page.on('pageerror',err=>errors.push(err.message));
          await page.goto(pathToFileURL(resolve(target)).href);
          const key=k=>page.keyboard.press(k);
          const focused=()=>page.evaluate(()=>document.activeElement.id);
          const layer=async(root,sub)=>{
            assert.equal(await page.locator('#main-menu').isVisible(),root,'parent menu has incorrect visibility');
            assert.equal(await page.locator('#sub-menu').isVisible(),sub,'submenu has incorrect visibility');
            assert.equal(await page.locator('#actions').getAttribute('aria-expanded'),String(root));
            assert.equal(await page.locator('#export').getAttribute('aria-expanded'),String(sub));
          };
          await key('Tab');
          assert.equal(await focused(),'actions');
          await key('Enter');
          assert.equal(await focused(),'save');
          await key('ArrowUp');
          assert.equal(await focused(),'duplicate');
          await key('ArrowDown');
          assert.equal(await focused(),'save');
          await key('ArrowDown');
          assert.equal(await focused(),'export');
          await key('ArrowRight');
          await layer(true,true);
          assert.equal(await focused(),'html');
          await key('End');
          assert.equal(await focused(),'text');
          await key('Escape');
          await layer(true,false);
          assert.equal(await focused(),'export','first Escape must restore submenu trigger');
          await key('Escape');
          await layer(false,false);
          assert.equal(await focused(),'actions','second Escape must restore root trigger');
          await key('ArrowUp');
          assert.equal(await focused(),'duplicate');
          await key('ArrowUp');
          await key('Enter');
          await layer(true,true);
          await key('ArrowLeft');
          await layer(true,false);
          assert.equal(await focused(),'export');
          await key('ArrowRight');
          await key('Tab');
          await layer(false,false);
          assert.equal(await focused(),'workspace-note','Tab must leave both menus');
          await key('Shift+Tab');
          await key('Enter');
          await key('ArrowDown');
          await key('ArrowRight');
          await key('Shift+Tab');
          await layer(false,false);
          assert.equal(await focused(),'actions','Shift+Tab must leave both menus');
          await key('Enter');
          await key('ArrowDown');
          await key('ArrowRight');
          await key('Enter');
          await layer(false,false);
          assert.equal(await focused(),'actions');
          assert.equal(await page.getByRole('status').innerText(),'Export HTML selected.');
          await page.locator('#actions').click();
          await page.locator('#export').click();
          await layer(true,true);
          await page.locator('#workspace-note').click();
          await layer(false,false);
          assert.equal(await focused(),'workspace-note','outside click must not pull focus back');
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
          assert.deepEqual(errors,[]);
          console.log(name+' '+width+': Escape layer order, keyboard and pointer dismissal PASS');
        } finally {await page.close();}
      }
    } finally {await browser.close();}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
