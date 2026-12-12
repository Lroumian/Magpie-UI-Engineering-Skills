'use strict';
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');
const { chromium, webkit } = require('playwright');

async function main() {
  const name = process.argv[2] || 'chromium';
  const engine = { chromium, webkit }[name];
  if (!engine) throw Error('Expected chromium or webkit');
  const html = await readFile(join(__dirname,'../examples/frame-sampled-marker.html'),'utf8');
  const capture = `<script>
    function sample() {
      const marker = document.querySelector('.ribbon');
      const row = document.querySelector('input:checked').closest('label');
      return {checked:row.textContent.trim(),
        gap:marker.getBoundingClientRect().top-row.getBoundingClientRect().top};
    }
    addEventListener('pagehide', event =>
      sessionStorage.setItem('fixtureExit', JSON.stringify({persisted:event.persisted,...sample()})));
    addEventListener('pageshow', event => {
      window.fixtureArrival = {persisted:event.persisted,...sample()};
    });
  </script>`;
  const server = createServer((req,res) => {
    res.setHeader('Content-Type','text/html; charset=utf-8');
    if (req.url === '/fixture') res.end(html.replace('</html>',capture+'</html>'));
    else if (req.url === '/away') res.end('<!doctype html><title>Away</title><p>Navigation target</p>');
    else { res.statusCode = 404; res.end(''); }
  });
  await new Promise((resolve,reject) => {
    server.once('error',reject);
    server.listen(0,'127.0.0.1',resolve);
  });
  try {
    const origin = 'http://127.0.0.1:' + server.address().port;
    const browser = await engine.launch(name === 'chromium' ? {
      executablePath:process.env.CHROMIUM_EXECUTABLE,
      ignoreDefaultArgs:['--disable-back-forward-cache'],
    } : {});
    try {
      const page = await browser.newPage({viewport:{width:320,height:640}});
      page.setDefaultTimeout(5000);
      await page.goto(origin+'/fixture');
      await page.keyboard.press('Tab');
      await page.keyboard.press('ArrowDown');
      await Promise.all([page.waitForURL(origin+'/away'),page.evaluate(() => { location.href = '/away'; })]);
      await page.goBack();
      await page.waitForFunction(() => window.fixtureArrival);
      const result = await page.evaluate(() => ({
        leaving:JSON.parse(sessionStorage.getItem('fixtureExit')),
        arrival:window.fixtureArrival,
      }));
      console.log(JSON.stringify({engine:name,version:browser.version(),...result}));
      assert.equal(result.leaving?.checked,'Manual review','precondition: navigated away after selecting');
      assert.ok(Math.abs(result.arrival.gap)<=1,'first pageshow must align with restored form state');
    } finally { await browser.close(); }
  } finally { await new Promise(resolve=>server.close(resolve)); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
