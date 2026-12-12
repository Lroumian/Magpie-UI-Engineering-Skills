'use strict';
const { spawnSync } = require('node:child_process');
const { join, resolve } = require('node:path');

const ROOT = resolve(__dirname,'..');
const ENGINES = ['chromium','webkit'];
const GROUPS = {
  motion: ['matrix','frame-sampled-marker','host-layer-lifecycle','policy-cues','reveal-handoff','reveal-retarget','status-retarget','status-resize','status-locale'],
  interaction: ['copy-recovery','intentional-reveal','layered-menu','live-hover','manual-tab-load','parallel-cancel','parallel-checks','refresh-in-place','split-detail','sync-handoff','sync-preview','sync-undo','sync-workspace','tab-states','update-stages'],
  layout: ['action-bar-budget','nested-scroll','parallel-panes','policy-preview','priority-toolbar','protected-form','resizable-workspace','toolbar-localization'],
  components: ['advanced-disclosure','capability-setting','draft-probe','external-approval','refresh-anchor','save-verify','scoped-search','source-choice','timed-pause','tooltip','touch-help'],
  'design-system': ['client-alias','client-identity','quota-reasons','series-gaps','series-forecast','series-inspect'],
  'ui-review': ['ops-composition'],
};
const SUITES=['quick','all','sync-workflow',...Object.keys(GROUPS)];
const SYNC_WORKFLOW=new Set(['sync-handoff','sync-preview','sync-undo','sync-workspace','protected-form','action-bar-budget','status-retarget']);
const QUICK=new Set(['host-layer-lifecycle','layered-menu','priority-toolbar']);
// Most cases have a same-named reference. These cover shared and cross-skill rules.
const RULE_OVERRIDES={
  matrix:'motion/SKILL.md',
  'status-resize':'motion/references/status-retarget.md',
  'status-locale':'motion/references/status-retarget.md',
  'parallel-cancel':'interaction/references/parallel-checks.md',
  'action-bar-budget':'layout/references/protected-form.md',
  'toolbar-localization':'layout/references/priority-toolbar.md',
  'reveal-retarget':'motion/references/reveal-handoff.md',
  'client-alias':'components/references/alias-filters.md',
};
const CHECKS=Object.entries(GROUPS).flatMap(([group,files])=>
  files.map(id=>({id,group,file:'skills/magpie-'+group+'/tests/'+id+'.cjs',
    rule:'skills/magpie-'+(RULE_OVERRIDES[id]||group+'/references/'+id+'.md')})));
const usage='Usage: node scripts/ui-check.cjs [--list | --json] [--suite '+SUITES.join('|')+' | --check id] [--engine chromium|webkit] ...';

function parse(args) {
  let suite, check=null, list=false, help=false, json=false;
  const engines=[];
  for(let i=0;i<args.length;i++){
    const flag=args[i];
    if(flag==='--list'){list=true;continue;}
    if(flag==='--json'){json=true;continue;}
    if(flag==='--help'||flag==='-h'){help=true;continue;}
    if(flag==='--suite') {
      if(suite) throw Error('--suite can only be supplied once');
      suite=args[++i];
      if(!SUITES.includes(suite)) throw Error('Unknown or missing suite: '+(suite||'(missing)'));
    } else if(flag==='--check'){
      if(check) throw Error('--check can only be supplied once');
      check=args[++i];
      if(!CHECKS.some(c=>c.id===check)) throw Error('Unknown or missing check: '+(check||'(missing)'));
    } else if(flag==='--engine'){
      const engine=args[++i];
      if(!ENGINES.includes(engine)) throw Error('Unknown or missing engine: '+(engine||'(missing)'));
      if(!engines.includes(engine))engines.push(engine);
    } else throw Error('Unknown argument: '+flag);
  }
  if(list&&json) throw Error('cannot combine --list and --json');
  if(check&&suite) throw Error('cannot combine --suite and --check');
  return {suite:check?'single':suite || (list?'all':'quick'),check,engines:engines.length?engines:['chromium'],list,help,json};
}

function select(suite) {
  if(!SUITES.includes(suite))throw Error('Unknown suite: '+suite);
  if(suite==='quick')return CHECKS.filter(check=>QUICK.has(check.id));
  if(suite==='sync-workflow')return CHECKS.filter(check=>SYNC_WORKFLOW.has(check.id));
  return CHECKS.filter(check=>suite==='all'||suite===check.group);
}

function run(opts,{invoke=spawnSync,write=console.log}={}) {
  const checks=opts.check?CHECKS.filter(c=>c.id===opts.check):select(opts.suite);
  if(opts.help) {write(usage);return {exitCode:0};}
  if(opts.list) {
    for(const c of checks)write(c.group+' / '+c.id+'  '+c.file+'  rule: '+c.rule);
    return {exitCode:0};
  }
  const stdio=opts.json ? ['ignore',2,2] : 'inherit';
  const child=(file,engine,timeout)=>invoke(process.execPath,[file,engine],{cwd:ROOT,stdio,shell:false,timeout});
  const report={schemaVersion:1,suite:opts.suite,check:opts.check??null,engines:opts.engines,
    preflight:[],checks:[],summary:{passed:0,failed:0,blocked:0},exitCode:0};
  for(const engine of opts.engines){
    const probe=child(join(__dirname,'ui-browser-probe.cjs'),engine,30000);
    const ready=!probe.error&&probe.status===0;
    const probeReason=ready?null:probe.status===10?'playwright_load':probe.status===11?'browser_launch':probe.status===13?'font_layout':'probe_process';
    report.preflight.push({engine,status:ready?'ready':'blocked',reason:probeReason});
    write((ready?'READY ':'BLOCKED ')+engine+(probeReason?' ('+probeReason+')':''));
    for(const c of checks){
      const label=engine+' / '+c.group+' / '+c.id;
      const rerun=['node','scripts/ui-check.cjs','--check',c.id,'--engine',engine];
      const detail={engine,group:c.group,id:c.id,rule:c.rule,rerun};
      const printGuide=prefix=>{write('  Rule: '+c.rule);write('  '+prefix+rerun.join(' '));};
      if(!ready){
        report.summary.blocked++;
        report.checks.push({...detail,status:'blocked',reason:probeReason});
        write('BLOCKED '+label+' ('+probeReason+')');
        printGuide('Fix preflight first, then rerun: ');
        continue;
      }
      write('\nRUN '+label);
      const result=child(join(ROOT,c.file),engine,180000);
      const reason=result.error?.code==='ETIMEDOUT'?'test_timeout':result.error?'test_spawn':
        result.signal?'test_signal':result.status!==0?'test_exit':null;
      const status=reason?'failed':'passed';
      report.summary[status]++;
      report.checks.push({...detail,status,reason});
      write((reason?'FAIL ':'PASS ')+label+(reason?' ('+reason+')':''));
      if(reason)printGuide('Rerun: ');
    }
  }
  const {passed,failed,blocked}=report.summary;
  write('\n'+passed+' passed, '+failed+' failed, '+blocked+' blocked ('+opts.engines.join(', ')+').');
  report.exitCode=failed||blocked?1:0;
  return report;
}
if(require.main===module){
  try {
    const opts=parse(process.argv.slice(2));
    const result=run(opts,{write:opts.json&&!opts.help?console.error:console.log});
    if(opts.json&&!opts.help) console.log(JSON.stringify(result,null,2));
    process.exitCode=result.exitCode;
  }catch(err){console.error(err.message+'\n'+usage);process.exitCode=2;}
}
module.exports={parse,select,run};
