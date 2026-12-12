'use strict';
const assert = require('node:assert/strict');
const {resolve, join} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium, webkit} = require('playwright');

(async () => {
  for (const engine of process.argv.slice(2).length ? process.argv.slice(2) : ['chromium']) {
    const browser = await {chromium, webkit}[engine].launch({
      executablePath: engine === 'chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined,
    });
    try {
      for (const width of [320, 900]) {
        const reduced = width === 320;
        const page = await browser.newPage({viewport:{width,height:760}, reducedMotion:reduced ? 'reduce' : 'no-preference',
          colorScheme:reduced ? 'dark':'light'});
        try {
          page.setDefaultTimeout(2000);
          let network = 0;
          await page.route(/^https?:/, route => { network++; return route.abort(); });
          const now = new Date('2025-01-01T00:00:00Z');
          await page.clock.install({time:now});
          await page.clock.pauseAt(new Date(+now + 1000));
          await page.goto(pathToFileURL(resolve(process.env.SYNC_HANDOFF_FIXTURE ||
            join(__dirname, '../examples/sync-handoff.html'))).href);
          const open = page.getByRole('button',{name:'Edit backup destination'});
          const dialog = page.getByRole('dialog');
          const connect = dialog.getByRole('button',{name:'Verify destination'});
          const cancel = dialog.getByRole('button',{name:'Cancel verification'});
          const save = dialog.getByRole('button',{name:'Save destination'});
          const folder = dialog.getByLabel('Backup folder');
          const chooser = dialog.getByLabel('Simulated provider reply');
          const status = dialog.getByRole('status');
          const active = page.locator('#saved-destination');
          const footerY = () => dialog.locator('footer').evaluate(el=>el.getBoundingClientRect().top);
          const focusIs = el => el.evaluate(node=>node===document.activeElement);
          await open.press('Enter');
          assert.equal(await focusIs(folder),true);
          await folder.fill('Quarterly review');
          const y = await footerY();
          await connect.press('Enter');
          assert.match(await status.textContent(),/Waiting/);
          const pulse = dialog.locator('.activity-dot');
          assert.equal(await pulse.evaluate(n=>getComputedStyle(n).animationName==='none'),reduced);
          assert.equal(await save.isDisabled(),true,'starting verification cannot enable save');
          assert.ok(Math.abs(await footerY()-y)<=1,'feedback at this width must not displace the footer');
          await page.clock.runFor(200);
          await cancel.press('Enter');
          assert.equal(await focusIs(connect),true);
          assert.equal(await folder.inputValue(),'Quarterly review');
          await chooser.selectOption('reject');
          await connect.press('Space');
          await page.clock.runFor(410); // Attempt 1 resolves while attempt 2 is still pending.
          assert.match(await status.textContent(),/Waiting/,'late first result must not replace the second waiting state');
          assert.equal(await save.isDisabled(),true);
          await page.clock.runFor(200);
          assert.match(await status.textContent(),/declined/);
          assert.equal(await folder.inputValue(),'Quarterly review');
          assert.match(await active.textContent(),/Team archive/);
          await chooser.selectOption('accept');
          await connect.press('Enter');
          await page.keyboard.press('Escape');
          assert.equal(await dialog.isVisible(),false);
          assert.equal(await focusIs(open),true);
          await open.press('Enter');
          await page.clock.runFor(650);
          assert.match(await status.textContent(),/Not verified/,'closing invalidates the pending result in a new editor');
          assert.equal(await save.isDisabled(),true);
          assert.match(await active.textContent(),/Team archive/);
          assert.equal(await folder.inputValue(),'Team archive','closing discards the local draft');
          await folder.fill('Quarterly review');
          await connect.press('Enter');
          await page.clock.runFor(620);
          assert.match(await status.textContent(),/verified.*not saved/i);
          assert.match(await active.textContent(),/Team archive/,'verified is not yet saved');
          assert.equal(await save.isEnabled(),true);
          await folder.fill('Revised folder');
          assert.equal(await save.isDisabled(),true,'editing a verified draft invalidates its verification');
          await connect.press('Enter');
          await page.clock.runFor(620);
          await save.press('Enter');
          assert.match(await active.textContent(),/Revised folder/);
          assert.equal(await focusIs(open),true);
          assert.equal(network,0);
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
          console.log(`PASS ${engine} ${width}px: late/cancel/close, verify versus save, focus and motion`);
        } finally { await page.close(); }
      }
    } finally { await browser.close(); }
  }
})().catch(err=>{ console.error(err); process.exitCode=1; });
