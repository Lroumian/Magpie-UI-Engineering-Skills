const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');
const file = resolve(__dirname,'../scripts/ui-check.cjs');
const { parse, select, run } = require(file);

test('default, suite filters, engine list and typo handling',()=>{
  assert.deepEqual(parse([]),{suite:'quick',check:null,engines:['chromium'],list:false,help:false,json:false});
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

test('reports failed processes and blocked engine prerequisites independently',()=>{
  const seen=[], outcomes=[{status:1},{status:null,signal:'SIGTERM'},{error:new Error('missing executable')}];
  const result=run(parse(['--engine','webkit','--engine','chromium']),{
    invoke:(executable,args,options)=>{
      seen.push({executable,args,options});
      if(args[0].endsWith('ui-browser-probe.cjs'))return {status:args[1]==='webkit'?0:11};
      return outcomes.shift();
    },
    write:()=>{},
  });
  assert.deepEqual(result.summary,{passed:0,failed:3,blocked:3});
  assert.equal(result.exitCode,1);
  assert.deepEqual(result.checks.map(x=>x.reason),
    ['test_exit','test_signal','test_spawn','browser_launch','browser_launch','browser_launch']);
  assert.equal(seen.length,5);
  assert.ok(seen.every(x=>x.executable===process.execPath &&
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

test('JSON mode writes only the versioned report and refuses ambiguous listing',()=>{
  const opts=parse(['--suite','quick','--json']);
  const result=run(opts,{
    invoke:(_exec,_args,options)=>{
      assert.deepEqual(options.stdio,['ignore',2,2]);
      return {status:0};
    },
    write:()=>{},
  });
  assert.equal(result.schemaVersion,1);
  assert.deepEqual(result.summary,{passed:3,failed:0,blocked:0});
  assert.ok(result.checks.every(check=>check.reason===null));
  assert.throws(()=>parse(['--json','--list']),/cannot combine/);
});

test('one allowlisted check can be selected, listed and replayed on the same engine',()=>{
  const opts=parse(['--check','layered-menu','--engine','webkit','--json']);
  const paths=[];
  const result=run(opts,{
    invoke:(_exe,args)=>{paths.push(args);return {status:paths.length===1 ? 0 : 1};},
    write:()=>{},
  });
  assert.equal(result.checks.length,1);
  assert.equal(paths.length,2);
  assert.equal(result.checks[0].rule,'skills/magpie-interaction/references/layered-menu.md');
  assert.deepEqual(result.checks[0].rerun,['node','scripts/ui-check.cjs','--check','layered-menu','--engine','webkit']);
  const replay=parse(result.checks[0].rerun.slice(2));
  assert.equal(replay.check,'layered-menu');
  assert.deepEqual(replay.engines,['webkit']);
  for(const args of [['--check'],['--check','../some-file.cjs'],['--check','typo'],
    ['--check','matrix','--suite','motion'],['--suite','all','--check','matrix'],['--check','matrix','--check','tooltip']])
    assert.throws(()=>parse(args));
  const lines=[];
  run(parse(['--list','--check','layered-menu']),{
    invoke:()=>assert.fail('listing must not spawn'),write:line=>lines.push(line),
  });
  assert.equal(lines.length,1);
  assert.match(lines[0],/layered-menu/);
});

test('every UI check links an existing relevant rule and blocked reruns are labeled',()=>{
  const root=resolve(__dirname,'..');
  const lines=[];
  const report=run(parse(['--suite','all']),{
    invoke:()=>({status:11}),write:line=>lines.push(line),
  });
  assert.equal(report.summary.blocked,select('all').length);
  for(const check of report.checks){
    assert.match(check.rule,/^skills\/magpie-[a-z-]+\/(SKILL|references\/[a-z-]+)\.md$/);
    assert.ok(existsSync(join(root,check.rule)),check.rule);
    assert.equal(parse(check.rerun.slice(2)).check,check.id);
  }
  assert.ok(lines.some(line=>line.includes('Fix preflight first')));
});

test('unusable text layout is an environment blocker, not an assertion failure',()=>{
  const calls=[];
  const result=run(parse(['--check','status-resize','--engine','chromium','--json']),{
    invoke:(_executable,args)=>{calls.push(args);return {status:13};},
    write:()=>{},
  });
  assert.equal(calls.length,1,'a blocked probe must not launch the test case');
  assert.deepEqual(result.summary,{passed:0,failed:0,blocked:1});
  assert.equal(result.preflight[0].reason,'font_layout');
  assert.equal(result.checks[0].reason,'font_layout');
  assert.equal(result.exitCode,1);
});

test('sync workflow runs seven checks across three skills without duplicating all',()=>{
  const opts=parse(['--suite','sync-workflow','--engine','chromium','--engine','webkit','--json']);
  const selected=select(opts.suite);
  assert.deepEqual(selected.map(c=>c.id).sort(),[
    'action-bar-budget','protected-form','status-retarget','sync-handoff','sync-preview','sync-undo','sync-workspace',
  ]);
  assert.deepEqual([...new Set(selected.map(c=>c.group))].sort(),['interaction','layout','motion']);
  assert.ok(selected.every(c=>select('all').filter(all=>all.id===c.id).length===1));
  const result=run(opts,{invoke:()=>({status:0}),write:()=>{}});
  assert.deepEqual(result.summary,{passed:14,failed:0,blocked:0});
  assert.equal(result.suite,'sync-workflow');
  assert.equal(result.check,null);
  assert.ok(result.checks.every(c=>parse(c.rerun.slice(2)).check===c.id));
  assert.throws(()=>parse(['--suite','sync-workflow','--check','sync-undo']));
});
