'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium, webkit } = require('playwright');

const trackFrames = `<script>
  const nativeRequest = window.requestAnimationFrame.bind(window);
  const nativeCancel = window.cancelAnimationFrame.bind(window);
  window.fixtureFrameCount = 0;
  window.fixtureQueuedFrames = new Set();
  window.requestAnimationFrame = cb => {
    const id = nativeRequest(t => {
      window.fixtureQueuedFrames.delete(id);
      window.fixtureFrameCount++;
      cb(t);
    });
    window.fixtureQueuedFrames.add(id);
    return id;
  };
  window.cancelAnimationFrame = id => { window.fixtureQueuedFrames.delete(id); nativeCancel(id); };
</script>`;

async function fixture(browser, text, scenario, width = 320, reducedMotion = 'no-preference') {
  const page = await browser.newPage({ viewport:{width,height:640}, reducedMotion });
  try {
    await page.clock.install({ time: 0 });
    await page.clock.pauseAt(1000);
    await page.setContent(text.replace('<main>',trackFrames+'<main>'));
    const story = {
      snapshot: () => page.evaluate(() => {
        const group = document.querySelector('.rail');
        const labels = [...group.querySelectorAll('label')];
        const y = el => el.getBoundingClientRect().top - group.getBoundingClientRect().top;
        const radios = [...group.querySelectorAll('input')];
        return { y:y(document.querySelector('.ribbon')), rows:labels.map(y),
          focused:radios.indexOf(document.activeElement), checked:radios.findIndex(r=>r.checked),
          native:document.getAnimations().length, frames:window.fixtureFrameCount, pending:window.fixtureQueuedFrames.size };
      }),
      key: key => page.keyboard.press(key),
      advance: ms => page.clock.runFor(ms),
      skip: ms => page.clock.fastForward(ms),
      lifecycle: (name, persisted) => page.evaluate(({name,persisted}) => {
        window.dispatchEvent(new PageTransitionEvent(name, { persisted }));
      }, {name,persisted}),
      setChoice: value => page.evaluate(value => {
        const option = [...document.querySelectorAll('.rail input')][value];
        option.checked = true;
        option.dispatchEvent(new Event('change', { bubbles:true }));
      }, value),
      reduce: async reducedMotion => {
        await page.evaluate(() => {
          window.preferenceEvent = new Promise(resolve =>
            matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', resolve, { once:true }));
        });
        await page.emulateMedia({ reducedMotion });
        let watchdog;
        try {
          await Promise.race([
            page.evaluate(() => window.preferenceEvent.then(() => true)),
            new Promise((_, reject) => watchdog = setTimeout(() => reject(Error('preference event not delivered')), 2500)),
          ]);
        } finally { clearTimeout(watchdog); }
      },
    };
    await scenario(story);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  } finally { await page.close(); }
}
const near = (a, b, message) => assert.ok(Math.abs(a - b) <= 1, message + ': ' + a + ' vs ' + b);

async function motion({snapshot, key, advance}) {
  await key('Tab');
  const initial = await snapshot();
  near(initial.y, initial.rows[0], 'initial highlight');
  await key('ArrowDown');
  const selected = await snapshot();
  assert.equal(selected.checked, 1, 'selection must not wait for decoration');
  assert.equal(selected.focused, 1);
  near(selected.y, initial.y, 'initial trigger does not snap');
  await advance(64);
  const mid = await snapshot();
  assert.equal(mid.native, 0, 'fixture deliberately has no native animation tracks');
  assert.ok(mid.y > mid.rows[0] + 2 && mid.y < mid.rows[1] - 2, 'visible intermediate geometry');
  await advance(32);
  const turn = await snapshot();
  assert.ok(turn.y > mid.y + 1 && turn.y < turn.rows[1] - 1, 'second sample moves toward the target');
  await key('ArrowUp');
  const retarget = await snapshot();
  assert.equal(retarget.focused, 0);
  assert.equal(retarget.checked, 0);
  near(retarget.y, turn.y, 'retarget must continue from the visible frame');
  await advance(48);
  const reverse = await snapshot();
  assert.ok(reverse.y < turn.y - 2 && reverse.y > reverse.rows[0] + 2, 'reverse trajectory');
  await advance(300);
  const end = await snapshot();
  near(end.y, end.rows[0], 'settle on the latest row');
  assert.equal(end.pending, 0, 'no queued RAF after settle');
  await advance(128);
  assert.equal((await snapshot()).frames, end.frames, 'no queued RAF after settle');
}

async function liveReduce({snapshot,key,advance,reduce}) {
  await key('Tab');
  await key('ArrowDown');
  await advance(64);
  await reduce('reduce');
  await advance(32);
  const on = await snapshot();
  near(on.y,on.rows[1],'live reduced motion settles on active row');
  assert.equal(on.checked, 1);
  assert.equal(on.focused, 1);
  await advance(128);
  assert.equal((await snapshot()).frames,on.frames,'reduce cancels the old loop');
  await key('ArrowDown');
  const changed = await snapshot();
  near(changed.y,changed.rows[2],'reduced motion moves directly');
  assert.equal(changed.checked,2);
  await reduce('no-preference');
  await advance(128);
  const off = await snapshot();
  near(off.y,off.rows[2],'clearing reduce does not replay');
  assert.equal(off.frames,changed.frames,'clearing reduce does not queue a loop');
}

async function droppedFrames({snapshot,key,advance,skip}) {
  await key('Tab');
  const initial = await snapshot();
  await key('ArrowDown');
  await advance(32);
  const beforeGap = await snapshot();
  await skip(130);
  const afterGap = await snapshot();
  assert.equal(afterGap.frames - beforeGap.frames, 1, 'gap must deliver only one RAF callback');
  assert.ok(afterGap.y > initial.rows[0] + .75 * (initial.rows[1] - initial.rows[0]) &&
    afterGap.y < initial.rows[1], 'a late frame uses elapsed time, not callback count');
  await key('ArrowDown');
  const newTarget = await snapshot();
  near(newTarget.y,afterGap.y,'first retarget after gap starts where the marker is');
  assert.equal(newTarget.checked,2);
  await skip(48);
  const again = await snapshot();
  assert.ok(again.y > afterGap.y && again.y < initial.rows[2], 'new target is in flight');
  await key('ArrowUp');
  await key('ArrowUp');
  const latest = await snapshot();
  near(latest.y,again.y,'coalesced retarget must not reset position');
  assert.equal(latest.checked,0);
  assert.equal(latest.focused,0);
  assert.equal(latest.pending,1,'only the newest intent owns RAF');
  await skip(330);
  const end = await snapshot();
  near(end.y,initial.rows[0],'first callback past the deadline settles at newest target');
  assert.equal(end.frames - latest.frames,1,'the resume got one callback, not replayed frames');
  assert.equal(end.pending,0,'no pending motion after late settlement');
  await advance(128);
  const idle = await snapshot();
  assert.equal(idle.frames,end.frames,'no older queued motion after late settlement');
  near(idle.y,initial.rows[0],'late callbacks cannot move the settled marker');
}

async function restore({snapshot,key,advance,skip,lifecycle,setChoice}) {
  await key('Tab');
  await key('ArrowDown');
  await advance(64);
  const beforeHide = await snapshot();
  assert.ok(beforeHide.y > beforeHide.rows[0]+2 && beforeHide.y < beforeHide.rows[1]-2);
  await lifecycle('pagehide',true);
  const hidden = await snapshot();
  assert.equal(hidden.pending,0,'leaving must cancel the pending callback');
  await setChoice(2); // Simulate retained DOM state changing; not a real input while cached.
  const hiddenUpdate = await snapshot();
  assert.equal(hiddenUpdate.checked,2);
  assert.equal(hiddenUpdate.pending,0,'suspended page must not schedule motion');
  await skip(500);
  const stillHidden = await snapshot();
  assert.equal(stillHidden.frames,beforeHide.frames,'leaving disconnects the old frame work');
  near(stillHidden.y,beforeHide.y,'do not paint while suspended');
  await lifecycle('pageshow',true);
  const restored = await snapshot();
  near(restored.y,restored.rows[2],'restoring must align with the actual current selection');
  assert.equal(restored.focused,beforeHide.focused,'restoring decoration must not steal focus');
  assert.equal(restored.checked,2);
  assert.equal(restored.pending,0,'restoring must not animate from the stale position');
  await advance(160);
  assert.equal((await snapshot()).frames,restored.frames,'restore has no frame replay');
  await setChoice(0);
  const newIntent = await snapshot();
  assert.equal(newIntent.pending,1,'fresh input after restoring can animate');
  near(newIntent.y,restored.y,'fresh input starts at the restored geometry');
  await advance(250);
  near((await snapshot()).y,restored.rows[0],'fresh input settles normally');
}

async function main() {
  const name = process.argv[2] || 'chromium';
  const engine = {chromium,webkit}[name];
  if (!engine) throw Error('Expected chromium or webkit');
  const source = await fs.readFile(path.join(__dirname,'../examples/frame-sampled-marker.html'),'utf8');
  const browser = await engine.launch(name === 'chromium' && process.env.CHROMIUM_EXECUTABLE ?
    { executablePath:process.env.CHROMIUM_EXECUTABLE } : {});
  try {
    for (const width of [320,960]) {
      for (const scenario of [motion,liveReduce,droppedFrames,restore]) await fixture(browser,source,scenario,width);
      console.log('PASS',name,width,'RAF geometry, reverse, frame gaps, restore, idle and reduced motion');
    }
    for (const [label,anchor,replacement,scenario,pattern] of [
      ['snap','const from = position;','if (true) { paint(goal); return; } const from = position;',motion,/initial trigger does not snap/],
      ['jump on reversal','const from = position;','if (goal < position) paint(goal); const from = position;',motion,/retarget must continue/],
      ['idle loop','if (fraction < 1) frame =','if (true) frame =',motion,/no queued RAF/],
      ['frame count instead of elapsed time','function animate(now) {\n      frame = 0;\n      const fraction = Math.max(0, Math.min(1, (now - started) / 220));',
        'let frames = 0; function animate(now) {\n      frame = 0;\n      const fraction = Math.min(1, ++frames / 14);',droppedFrames,/a late frame uses elapsed time/],
      ['duplicate owners','function move(goal) {\n    stop();','function move(goal) {\n    /* old callback not cancelled */',droppedFrames,/only the newest intent owns RAF/],
      ['keeps old frame when leaving','suspended = true;\n    stop();','suspended = true;',restore,/leaving must cancel/],
      ['requeues while suspended','    if (suspended) return;','    /* suspension ignored */',restore,/suspended page must not schedule/],
      ['leaves frozen position on return',"window.addEventListener('pageshow', restore);","/* restore listener disconnected */",restore,/restoring must align/],
      ['ignores live reduce',"reduce.addEventListener('change', preferenceChanged);","/* disconnected preference listener */",liveReduce,/live reduced motion settles/],
    ]) {
      const altered = source.replace(anchor,replacement);
      assert.notEqual(altered,source,'seed must affect fixture');
      await assert.rejects(fixture(browser,altered,scenario),pattern,label);
      console.log('DETECTED',name,label);
    }
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
