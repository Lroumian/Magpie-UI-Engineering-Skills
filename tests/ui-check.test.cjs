const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');
const file = resolve(__dirname,'../scripts/ui-check.cjs');
const { parse, select, run } = require(file);

test('default, suite filters, engine list and typo handling',()=>{
  assert.deepEqual(parse([]),{suite:'quick',engines:['chromium'],list:false,help:false});
  const opts = parse(['--suite','motion','--engine','webkit','--engine','chromium','--engine','webkit']);
  assert.deepEqual(opts.engines,['webkit','chromium']);
  assert.equal(opts.suite,'motion');
  for (const input of [['--suite','bad'],['--engine','firefox'],['--engine'],['--listx'],['--suite','layout','--suite','all']])
    assert.throws(()=>parse(input));
});

test('all suite is an explicit, unique set of files; quick is a subset',()=>{
  const all=select('all');
  assert.ok(all.length>=9);
  assert.equal(new Set(all.map(x=>x.id)).size,all.length);
  assert.equal(new Set(all.map(x=>x.file)).size,all.length);
  assert.ok(all.every(x=>existsSync(join(__dirname,'..',x.file))));
  assert.equal(select('quick').length,3);
  for(const suite of ['motion','interaction','layout'])
    assert.ok(select(suite).every(x=>x.group===suite));
});

test('reports failed assertions, signals and missing prerequisites as nonzero',()=>{
  const seen=[], outcomes=[{status:1},{status:null,signal:'SIGTERM'},{error:new Error('missing executable')}];
  const result=run(parse(['--engine','webkit']),{
    invoke:(executable,args,options)=>{seen.push({executable,args,options});return outcomes.shift();},
    write:()=>{},
  });
  assert.deepEqual(result,{passed:0,failed:3,exitCode:1});
  assert.equal(seen.length,3);
  assert.ok(seen.every(x=>x.executable===process.execPath && x.args[1]==='webkit' &&
    x.options.cwd===resolve(__dirname,'..') && x.options.shell===false));
});

test('list works from outside the checkout and does not start the tests',()=>{
  const r=spawnSync(process.execPath,[file,'--list','--suite','layout'],{cwd:__dirname,encoding:'utf8'});
  assert.equal(r.status,0,r.stderr);
  assert.match(r.stdout,/priority-toolbar/);
  assert.doesNotMatch(r.stdout,/host-layer-lifecycle|PASS|Run checks/);
  const bad=spawnSync(process.execPath,[file,'--suite','typo'],{encoding:'utf8'});
  assert.equal(bad.status,2);
  assert.match(bad.stderr,/suite/);
});
