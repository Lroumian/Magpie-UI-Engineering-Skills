const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const run = promisify(execFile);
const script = join(__dirname, 'capture.cjs');
const tasks = ['overlay','queue','archive'];

async function checkFiles(out, expected) {
  const m = JSON.parse(await fs.readFile(join(out,'manifest.json'), 'utf8'));
  assert.equal(m.complete, expected.complete);
  assert.equal(m.task, expected.task);
  assert.equal(m.engine, expected.engine);
  assert.equal(m.case, expected.case || null);
  assert.equal(m.assets.length, 6, 'each view keeps three known state slots');
  assert.deepEqual([...new Set(m.assets.map(x => x.width))].sort((a,b)=>a-b), [320,960]);
  for (const a of m.assets) {
    if (!m.complete) {
      assert.equal(a.status, 'not_captured');
      assert.equal(a.file, null);
      continue;
    }
    assert.equal(a.status, 'captured');
    assert.match(a.file, /^(320|960)-[a-z-]+\.png$/);
    const pixels = await fs.readFile(join(out,a.file));
    assert.equal(pixels.readUInt32BE(16), a.width);
    assert.equal(pixels.readUInt32BE(20), 660);
    assert.equal(createHash('sha256').update(pixels).digest('hex'),a.sha256);
  }
  return m;
}

(async () => {
  const dir = await fs.mkdtemp(join(tmpdir(),'magpie-review-capture-'));
  const types = process.argv.length > 2 ? process.argv.slice(2) : ['chromium'];
  const args = (task,out,engine) => [script,task,out,'--engine',engine];
  try {
    for (const engine of types) {
      await Promise.all(tasks.map(async task => {
        const out = join(dir,task+'-'+engine);
        await run(process.execPath,args(task,out,engine),{timeout:35000});
        await checkFiles(out,{complete:true, task, engine});
      }));
      console.log('PASS',engine,'all 18 viewport/state images and SHA-256 entries');
    }
    if (!types.includes('chromium')) return;
    const missing = join(dir,'internal-group-names-do-not-ship.html');
    await fs.writeFile(missing,'<!doctype html><title>Missing workflow</title><p>No controls.</p>');
    const incomplete = join(dir,'incomplete');
    await assert.rejects(run(process.execPath,[...args('archive',incomplete,'chromium'),
      '--fixture',missing,'--case','c02'],{timeout:25000}),error => error.code === 1);
    const m = await checkFiles(incomplete,{complete:false, task:'archive',engine:'chromium',case:'c02'});
    assert.ok(!JSON.stringify(m).includes('internal-group-names'));
    await assert.rejects(run(process.execPath,args('archive',incomplete,'chromium'),{timeout:10000}),error => error.code === 1);
    await checkFiles(incomplete,{complete:false, task:'archive',engine:'chromium',case:'c02'});
    assert.deepEqual(await fs.readdir(incomplete), ['manifest.json']);
    console.log('PASS unresolved states stay marked missing; no source path or stale overwrite');
  } finally {
    await fs.rm(dir, { recursive:true, force:true });
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
