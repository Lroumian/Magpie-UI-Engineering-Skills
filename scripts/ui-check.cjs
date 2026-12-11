'use strict';
const { spawnSync } = require('node:child_process');
const { join, resolve } = require('node:path');

const ROOT = resolve(__dirname,'..');
const ENGINES = ['chromium','webkit'];
const GROUPS = {
  motion: ['matrix','host-layer-lifecycle','policy-cues'],
  interaction: ['copy-recovery','layered-menu','live-hover','parallel-cancel','parallel-checks'],
  layout: ['action-bar-budget','nested-scroll','policy-preview','priority-toolbar','protected-form','resizable-workspace','toolbar-localization'],
  components: ['advanced-disclosure','capability-setting','refresh-anchor','save-verify','tooltip','touch-help'],
  'design-system': ['client-alias','client-identity'],
};
const SUITES=['quick','all',...Object.keys(GROUPS)];
const QUICK=new Set(['host-layer-lifecycle','layered-menu','priority-toolbar']);
const CHECKS=Object.entries(GROUPS).flatMap(([group,files])=>
  files.map(id=>({id,group,file:'skills/magpie-'+group+'/tests/'+id+'.cjs'})));
const usage='Usage: node scripts/ui-check.cjs [--list | --json] [--suite '+SUITES.join('|')+'] [--engine chromium|webkit] ...';

function parse(args) {
  let suite, list=false, help=false, json=false;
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
    } else if(flag==='--engine'){
      const engine=args[++i];
      if(!ENGINES.includes(engine)) throw Error('Unknown or missing engine: '+(engine||'(missing)'));
      if(!engines.includes(engine))engines.push(engine);
    } else throw Error('Unknown argument: '+flag);
  }
  if(list&&json) throw Error('cannot combine --list and --json');
  return {suite:suite || (list?'all':'quick'),engines:engines.length?engines:['chromium'],list,help,json};
}

function select(suite) {
  if(!SUITES.includes(suite))throw Error('Unknown suite: '+suite);
  return CHECKS.filter(check=>suite==='all'||suite===check.group||(suite==='quick'&&QUICK.has(check.id)));
}

function run(opts,{invoke=spawnSync,write=console.log}={}) {
  const checks=select(opts.suite);
  if(opts.help) {write(usage);return {exitCode:0};}
  if(opts.list) {
    for(const c of checks)write(c.group+' / '+c.id+'  '+c.file);
    return {exitCode:0};
  }
  const stdio=opts.json ? ['ignore',2,2] : 'inherit';
  const child=(file,engine,timeout)=>invoke(process.execPath,[file,engine],{cwd:ROOT,stdio,shell:false,timeout});
  const report={schemaVersion:1,suite:opts.suite,engines:opts.engines,
    preflight:[],checks:[],summary:{passed:0,failed:0,blocked:0},exitCode:0};
  for(const engine of opts.engines){
    const probe=child(join(__dirname,'ui-browser-probe.cjs'),engine,30000);
    const ready=!probe.error&&probe.status===0;
    const probeReason=ready?null:probe.status===10?'playwright_load':probe.status===11?'browser_launch':'probe_process';
    report.preflight.push({engine,status:ready?'ready':'blocked',reason:probeReason});
    write((ready?'READY ':'BLOCKED ')+engine+(probeReason?' ('+probeReason+')':''));
    for(const c of checks){
      const label=engine+' / '+c.group+' / '+c.id;
      if(!ready){
        report.summary.blocked++;
        report.checks.push({engine,group:c.group,id:c.id,status:'blocked',reason:probeReason});
        continue;
      }
      write('\nRUN '+label);
      const result=child(join(ROOT,c.file),engine,180000);
      const reason=result.error?.code==='ETIMEDOUT'?'test_timeout':result.error?'test_spawn':
        result.signal?'test_signal':result.status!==0?'test_exit':null;
      const status=reason?'failed':'passed';
      report.summary[status]++;
      report.checks.push({engine,group:c.group,id:c.id,status,reason});
      write((reason?'FAIL ':'PASS ')+label+(reason?' ('+reason+')':''));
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
