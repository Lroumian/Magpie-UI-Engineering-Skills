'use strict';

function classifyMotion(data, reduce) {
  if (!data.supported) return { status: 'blocked', detail: 'component animation sampling unavailable' };
  if (data.preference !== reduce) return { status: 'blocked', detail: 'browser reduced-motion preference did not match' };
  if (data.keys !== 3 || data.frames === 0) return { status: 'blocked', detail: 'three key events and animation frames were not observed' };
  if (data.mismatches > 0) return { status: 'fail', detail: 'sampled frame exposed stale selection, focus or panel' };
  if (reduce) return data.sawMotion
    ? { status: 'fail', detail: 'new native effect ran with reduced motion enabled' }
    : { status: 'pass', detail: 'no new native effect observed; non-native effects are not covered' };
  if (!data.sawMotion) return { status: 'review', detail: 'no native motion sampled; verify visual feedback manually' };
  if (!data.interrupted) return { status: 'review', detail: 'no native effect was active at the next keydown; reversal was not verified' };
  return { status: 'pass', detail: 'native motion interrupted without sampled semantic rollback' };
}

async function scoreMotion(page, list, reduce) {
  const supported = await list.evaluate(listEl => {
    const selected = () => [...listEl.querySelectorAll('[role=tab][aria-selected=true]')];
    const initial = selected()[0];
    const sourcePanel = document.getElementById(initial?.getAttribute('aria-controls') || '');
    let scope = listEl;
    while (scope && !scope.contains(sourcePanel)) scope = scope.parentElement;
    if (!scope || scope === document.body || scope === document.documentElement || !scope.getAnimations ||
        initial?.textContent.trim() !== 'FLOATING') return false;
    const old = new Set(scope.getAnimations({ subtree: true }));
    const active = () => scope.getAnimations({ subtree: true }).filter(a =>
      !old.has(a) && (a.playState === 'running' || a.pending) &&
      Number(a.effect?.getComputedTiming().activeDuration) > 0);
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowLeft'];
    const labels = ['NODE_LOCKED', 'FLOATING', 'NODE_LOCKED'];
    const data = { supported: true, preference: matchMedia('(prefers-reduced-motion: reduce)').matches,
      keys: 0, sawMotion: false, interrupted: false, frames: 0, mismatches: 0 };
    function onKey(e) {
      if (!e.isTrusted || e.key !== keys[data.keys]) return;
      if (data.keys && active().length) data.interrupted = true;
      data.keys++;
    }
    const accessible = el => el && el.getClientRects().length > 0 &&
      !el.closest('[hidden],[aria-hidden=true],[inert]') && getComputedStyle(el).visibility !== 'hidden';
    function onFrame() {
      if (data.keys) {
        const current = selected();
        const tab = current[0];
        const panel = document.getElementById(tab?.getAttribute('aria-controls') || '');
        const accessiblePanels = [...scope.querySelectorAll('[role=tabpanel]')].filter(accessible);
        data.frames++;
        if (active().length) data.sawMotion = true;
        if (current.length !== 1 || tab?.textContent.trim() !== labels[data.keys - 1] ||
            document.activeElement !== tab || accessiblePanels.length !== 1 || accessiblePanels[0] !== panel) {
          data.mismatches++;
        }
      }
      frame = requestAnimationFrame(onFrame);
    }
    listEl.addEventListener('keydown', onKey, true);
    let frame = requestAnimationFrame(onFrame);
    window.__nexusMotionStop = () => {
      listEl.removeEventListener('keydown', onKey, true);
      cancelAnimationFrame(frame);
      delete window.__nexusMotionStop;
      return data;
    };
    return true;
  });
  if (!supported) return classifyMotion({ supported: false }, reduce);
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowLeft']) {
    await page.keyboard.press(key);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
  }
  await page.waitForTimeout(500);
  const evidence = await page.evaluate(() => window.__nexusMotionStop());
  return { ...classifyMotion(evidence, reduce), evidence };
}

module.exports = { classifyMotion, scoreMotion };
