// No engine is skipped silently. With no arguments, verify all three.
const { spawnSync } = require('node:child_process');
const { join } = require('node:path');
const engines = process.argv.slice(2);
for (const engine of engines.length ? engines : ['chromium', 'firefox', 'webkit']) {
 for (const test of ['chromium', 'anchored-resize', 'scroll-handoff', 'disclosure-shell', 'disclosure-light', 'reduced-live', 'eased-reversal', 'dialog-fallback']) {
  const run = spawnSync(process.execPath, [join(__dirname, test + '.cjs')], {
   env: { ...process.env, MOTION_BROWSER: engine },
   stdio: 'inherit',
   timeout: 45000,
  });
  if (run.error) console.error(run.error.message);
  if (run.status !== 0) {
   process.exitCode = 1;
   console.error('FAIL ' + engine + ' / ' + test);
  }
 }
}
