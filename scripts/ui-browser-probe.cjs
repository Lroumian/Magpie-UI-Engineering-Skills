'use strict';
// Probe only the local dependency and browser; never navigate or install.
(async()=>{
  let playwright;
  try { playwright=require('playwright'); }
  catch(err) {
    console.error('Could not load Playwright:',err.message);
    process.exitCode=10;
    return;
  }
  const name=process.argv[2];
  if(!['chromium','webkit'].includes(name)){process.exitCode=12;return;}
  let browser;
  try {
    browser=await playwright[name].launch({
      timeout:12000,
      ...(name==='chromium'&&process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {}),
    });
    const page=await browser.newPage();
    await page.close();
    await browser.close();
  } catch(err) {
    console.error('Browser preflight failed for '+name+':',err.message);
    process.exitCode=11;
    if(browser) await browser.close().catch(()=>{});
  }
})();
