const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');

const round = n => Math.round(n * 1000) / 1000;
function delta(before, after) {
  const diff = name => {
    if (!Number.isFinite(before[name]) || !Number.isFinite(after[name])) throw new Error('missing CDP metric: ' + name);
    if (after[name] < before[name]) throw new Error('counter moved backwards: ' + name);
    return after[name] - before[name];
  };
  return {layouts:diff('LayoutCount'), layoutMs:round(1000*diff('LayoutDuration')), styleMs:round(1000*diff('RecalcStyleDuration'))};
}
function percentile(values, fraction) {
  if (!values.length) throw new Error('no samples');
  const sorted = [...values].sort((a,b) => a-b);
  return sorted[Math.ceil(fraction*sorted.length)-1];
}
function summarize(samples) {
  const p50 = key => percentile(samples.map(x => x[key]), .5);
  const gaps = samples.flatMap(x => x.frameGaps);
  return {samples:samples.length, layoutsMedian:p50('layouts'), layoutMsMedian:p50('layoutMs'),
    styleMsMedian:p50('styleMs'), rafGapP95Ms:round(percentile(gaps,.95)), rafIntervals:gaps.length};
}
module.exports = { delta, percentile, summarize };

async function main() {
  const { chromium } = require('playwright');
  const viewport = {width:760,height:640};
  const rate = Number(process.env.PERF_CPU_RATE ?? 4);
  const repeats = Number(process.env.PERF_RUNS ?? 5);
  assert.ok(Number.isFinite(rate) && rate >= 1 && rate <= 20, 'PERF_CPU_RATE must be 1–20');
  assert.ok(Number.isInteger(repeats) && repeats >= 3 && repeats <= 30, 'PERF_RUNS must be 3–30');
  const fixture = join(__dirname,'../skills/magpie-motion/examples/disclosure-shell.html');
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE || undefined});
  const report = {schema:1, chromium:browser.version(), os:process.platform, architecture:process.arch,
    playwright:require('playwright/package.json').version, viewport, cpuRate:rate, requestedWindowMs:320,
    fixtureSha256:createHash('sha256').update(readFileSync(fixture)).digest('hex'), repeats, cases:[]};
  try {
    for (const extraFields of [12,60,180]) {
      const page = await browser.newPage({viewport});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.setDefaultTimeout(6000);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Performance.enable');
      await cdp.send('Emulation.setCPUThrottlingRate', {rate});
      await page.goto(pathToFileURL(fixture).href);
      await page.evaluate(count => {
        const root = document.querySelector('#options');
        for (let i=0; i<count; i++) {
          const label = document.createElement('label');
          label.textContent = 'Archive route ' + (i+1) + ' ';
          const input = document.createElement('input');
          input.type = 'text';
          input.value = 'region-' + (i%6);
          label.append(input);
          root.append(label);
        }
      }, extraFields);
      await page.getByRole('button',{name:'Edit retention'}).click();
      const waitClosed = () => page.waitForFunction(() =>
        document.querySelector('#options').hidden && !document.getAnimations().length);
      const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name,m.value]));
      const samples = {height:[],light:[],instant:[]};
      for (let i=-1; i<repeats; i++) {
        const modes = Object.keys(samples);
        const offset = (i+1)%modes.length;
        const order = [...modes.slice(offset),...modes.slice(0,offset)];
        for (const mode of order) {
          await page.locator('dialog').evaluate(e => e.close());
          await page.locator('#motion-policy').selectOption(mode === 'light' ? 'light' : 'height');
          await page.emulateMedia({reducedMotion:mode === 'instant' ? 'reduce' : 'no-preference'});
          await page.locator('#launch').click();
          await waitClosed();
          const before = await metrics();
          const observation = await page.evaluate(windowMs => new Promise((resolve,reject) => {
            const toggle = document.querySelector('#toggle');
            toggle.click();
            const initialTracks = document.getAnimations().length;
            requestAnimationFrame(first => {
              const gaps = [];
              let previous = first;
              function collect(now) {
                gaps.push(now - previous);
                previous = now;
                if (now-first > 2500) reject(new Error('motion did not settle before the benchmark deadline'));
                else if (now-first < windowMs || document.getAnimations().length) requestAnimationFrame(collect);
                else resolve({initialTracks, frameGaps:gaps, observedWindowMs:now-first,
                  open:toggle.getAttribute('aria-expanded') === 'true' && !document.querySelector('#options').hidden});
              }
              requestAnimationFrame(collect);
            });
          }), report.requestedWindowMs);
          assert.equal(observation.initialTracks,{height:2,light:1,instant:0}[mode], 'must compare the intended motion policies');
          assert.ok(observation.open, 'benchmark must actually open the fold');
          const d = delta(before,await metrics());
          if (i >= 0) samples[mode].push({...d, frameGaps:observation.frameGaps.map(round), observedWindowMs:round(observation.observedWindowMs)});
          await page.locator('#toggle').evaluate(e => e.click());
          await waitClosed();
        }
      }
      assert.deepEqual(errors, []);
      report.cases.push({extraFields, modes:Object.fromEntries(
        Object.entries(samples).map(([mode,rows]) => [mode,{summary:summarize(rows), samples:rows}]))});
      await page.close();
    }
  } finally {
    await browser.close();
  }
  process.stdout.write(JSON.stringify(report,null,2)+'\n');
}

if (require.main===module) main().catch(error => {console.error(error);process.exitCode=1;});
