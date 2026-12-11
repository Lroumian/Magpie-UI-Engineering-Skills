const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

const cases = [
  {lang:'de',dir:'ltr',labels:['Entwurf speichern','Mehr','Gesamten Abrechnungsbericht exportieren','Verknüpfung kopieren']},
  {lang:'ar',dir:'rtl',labels:['حفظ مسودة التقرير','المزيد','تصدير التقرير التشغيلي الكامل','نسخ رابط التقرير للمراجعة']},
];

(async () => {
  const fixture = process.env.PRIORITY_TOOLBAR_FIXTURE || join(__dirname,'../examples/priority-toolbar.html');
  const url = pathToFileURL(resolve(fixture)).href;
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['chromium']) {
    const engine = { chromium, webkit }[name];
    if (!engine) throw Error('Expected chromium or webkit');
    const browser = await engine.launch({ executablePath: name === 'chromium' ? process.env.CHROMIUM_EXECUTABLE : undefined });
    try {
      let count = 0;
      for (const sample of cases) for (const percent of [100,200]) for (const width of [320,960]) {
        const page = await browser.newPage({viewport:{width,height:820}});
        try {
          page.setDefaultTimeout(3000);
          await page.goto(url);
          const update = await page.evaluate(({sample,percent,width}) => {
            const root = document.documentElement, area = document.querySelector('#surface');
            // Apply dir only to the translated fixture region, not the English document.
            const controls = document.querySelector('#controls');
            controls.dir = sample.dir;
            controls.lang = sample.lang;
            ['#save','summary','#export','#copy'].forEach((id,i) => document.querySelector(id).textContent = sample.labels[i]);
            const primary = document.querySelector('#save');
            const before = parseFloat(getComputedStyle(primary).fontSize);
            root.style.fontSize = percent+'%';
            if (width === 960) area.style.maxInlineSize = '352px';
            return { before, after:parseFloat(getComputedStyle(primary).fontSize) };
          },{sample,percent,width});
          assert.ok(Math.abs(update.after/update.before-percent/100)<.01,'computed size must actually change');
          await page.waitForFunction(() => document.querySelector('#surface').dataset.mode === 'overflow');
          const ids = ['#save','summary','#export','#copy'];
          const context = [name,sample.lang,percent,width].join('/');
          async function verify(target) {
            const result = await page.locator(target).evaluate(el => {
              const b = el.getBoundingClientRect();
              const surface = el.closest('#surface').getBoundingClientRect();
              const range = document.createRange();
              range.selectNodeContents(el);
              const lines = [...range.getClientRects()].filter(line=>line.width>0);
              return {
                focused: document.activeElement === el && el.matches(':focus-visible'),
                controlFits: b.left >= surface.left + 2 && b.right <= surface.right - 2,
                textFits: lines.length > 0 && lines.every(line=>line.left >= b.left-1 && line.right <= b.right+1 && line.bottom <= b.bottom+1),
                documentFits: document.documentElement.scrollWidth <= document.documentElement.clientWidth+1,
                bounds: [b.left,b.right,surface.left,surface.right].map(Math.round),
              };
            });
            assert.equal(result.focused,true,context+' '+target+' keyboard focus indicator');
            assert.equal(result.controlFits,true,context+' '+target+' control escapes toolbar: '+result.bounds);
            assert.equal(result.textFits,true,context+' '+target+' label does not fit');
            assert.equal(result.documentFits,true,context+' '+target+' page overflow');
          }
          await page.keyboard.press('Tab');
          await verify(ids[0]);
          await page.keyboard.press('Tab');
          await verify(ids[1]);
          await page.keyboard.press('Enter');
          await page.keyboard.press('Tab');
          await verify(ids[2]);
          await page.keyboard.press('Tab');
          await verify(ids[3]);
          if (width===320 && percent===200 && process.env.TOOLBAR_SCREENSHOTS)
            await page.screenshot({path:join(process.env.TOOLBAR_SCREENSHOTS,name+'-'+sample.lang+'-200.png')});
          await page.keyboard.press('Escape');
          await verify(ids[1]);
          assert.equal(await page.locator('#export').isVisible(),false);
          count++;
        } finally { await page.close(); }
      }
      console.log(name+' '+browser.version()+': '+count+' localization/reflow cases PASS');
    } finally {await browser.close();}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
