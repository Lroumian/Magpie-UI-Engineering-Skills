'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {audit}=require('./opencode-route-audit.cjs');
const text='# Motion\n\nStop before switching.';
const line=(tool='magpie-motion',output=text)=>({type:'tool_use',part:{tool:'skill',state:{
  input:{name:tool},status:'completed',
  output:'<skill_content name="'+tool+'">\n# Skill: '+tool+'\n\n'+output+'\n\nBase directory for this skill: /example\n</skill_content>',
}}});
const answer={type:'text',part:{text:'Loaded motion.'}};
const start={type:'step_start'};
const finish={type:'step_finish',part:{reason:'stop'}};
const run=(source,...events)=>audit(events.map(e=>JSON.stringify(e)).join('\n'),() => source);

test('unprompted route receipt requires a completed tool result and exact body',()=>{
  assert.equal(run(text,line(),start,answer,finish).exactMotionLoaded,true);
  assert.equal(run(null,start,answer,finish).exactMotionLoaded,false);
  assert.equal(run(text,line('magpie-motion','stale'),start,answer,finish).exactMotionLoaded,false);
});
test('separates wrong route, none, and unfinished response',()=>{
  const other=run(text,line('magpie-layout'),start,answer,finish);
  assert.equal(other.toolCalls[0].name,'magpie-layout');
  assert.equal(other.exactMotionLoaded,false);
  assert.deepEqual(run(null,start,answer,finish).toolCalls,[]);
  assert.equal(run(text,line(),start,answer).finalAnswerCompleted,false);
});

test('reports a failed native call without inferring that Markdown was read',()=>{
  const failed=line();
  failed.part.state.status='error';
  const r=run(text,failed,{type:'error'});
  assert.equal(r.toolCalls[0].status,'error');
  assert.equal(r.exactMotionLoaded,false);
  assert.equal(r.sessionErrors,1);
});

test('counts a repeated body as duplicate loading, not a new route',()=>{
  const r=run(text,line('magpie-interaction'),line('magpie-interaction'),start,answer,finish);
  assert.equal(r.toolCalls.length,2);
  assert.deepEqual(r.repeatedSuccessfulSkills,['magpie-interaction']);
  assert.equal(r.exactMotionLoaded,false);
});
