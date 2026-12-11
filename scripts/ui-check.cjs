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
const usage='Usage: node scripts/ui-check.cjs [--list] [--suite '+SUITES.join('|')+'] [--engine chromium|webkit] ...';

function parse(args) {
  let suite, list=false, help=false;
  const engines=[];
  for(let i=0;i<args.length;i++){
    const flag=args[i];
    if(flag==='--list'){list=true;continue;}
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
  return {suite:suite || (list?'all':'quick'),engines:engines.length?engines:['chromium'],list,help};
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
  let passed=0,failed=0;
  for(const engine of opts.engines){
    for(const c of checks){
      const label=engine+' / '+c.group+' / '+c.id;
      write('\nRUN '+label);
      const result=invoke(process.execPath,[join(ROOT,c.file),engine],{
        cwd:ROOT,stdio:'inherit',shell:false,timeout:180000,
      });
      if(result.error||result.status!==0){
        failed++;
        const reason=result.error?.message||result.signal||'exit '+result.status;
        write('FAIL '+label+' ('+reason+')');
      }else{
        passed++;
        write('PASS '+label);
      }
    }
  }
  write('\n'+passed+' passed, '+failed+' failed ('+opts.engines.join(', ')+').');
  return {passed,failed,exitCode:failed?1:0};
}
if(require.main===module){
  try {process.exitCode=run(parse(process.argv.slice(2))).exitCode;}
  catch(err){console.error(err.message+'\n'+usage);process.exitCode=2;}
}
module.exports={parse,select,run};
