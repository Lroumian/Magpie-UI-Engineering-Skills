'use strict';
// Probe the local browser and rendered text; never navigate or install.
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
    await page.setContent('<style>p{font:16px/20px sans-serif;margin:0}#wide{width:680px}#narrow{width:110px}</style>'+
      '<p id="wide">Studio console motion checks need visible text.</p>'+
      '<p id="narrow">Studio console motion checks need visible text.</p>',{timeout:4000});
    const metrics=await page.evaluate(()=>{
      const wide=document.getElementById('wide'), narrow=document.getElementById('narrow');
      const range=document.createRange();
      range.selectNodeContents(wide);
      return {glyphWidth:range.getBoundingClientRect().width,wide:wide.offsetHeight,narrow:narrow.offsetHeight};
    });
    if(!(metrics.glyphWidth>5 && metrics.wide>=20 && metrics.narrow>metrics.wide)){
      console.error('Browser preflight failed for '+name+': usable text fonts and wrapping are required.');
      process.exitCode=13;
    }
    await page.close();
    await browser.close();
  } catch(err) {
    console.error('Browser preflight failed for '+name+':',err.message);
    process.exitCode=11;
    if(browser) await browser.close().catch(()=>{});
  }
})();
