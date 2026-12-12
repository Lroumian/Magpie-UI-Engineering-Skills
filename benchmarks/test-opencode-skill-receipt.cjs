'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { verify } = require('./opencode-skill-receipt.cjs');

const body = '# Motion\n\nStop old motion before settling.';
const installed = '---\nname: magpie-motion\ndescription: test\n---\n\n' + body + '\n';
const output = markdown => '<skill_content name="magpie-motion">\n# Skill: magpie-motion\n\n' + markdown +
  '\n\nBase directory for this skill: /example\n</skill_content>';
const called = (markdown=body) => ({type:'tool_use',part:{tool:'skill',state:{
  status:'completed', input:{name:'magpie-motion'}, title:'Loaded skill: magpie-motion', output:output(markdown),
}}});
const begin = {type:'step_start'};
const done = {type:'step_finish',part:{reason:'stop'}};
const answer = {type:'text',part:{text:'Check that old motion has stopped.'}};
const log = (...events) => events.map(e=>JSON.stringify(e)).join('\n');

test('requires a completed tool with exact installed Markdown before the answer', () => {
  const r = verify(log(called(),begin,answer,done),installed);
  assert.equal(r.toolCalls,1);
  assert.equal(r.exactInstalledBody,true);
  assert.equal(r.finalTextAfterTool,true);
});
test('rejects a prose claim, stale tool output, and an answer before the tool call', () => {
  assert.throws(()=>verify(log(answer),installed),/one host tool result/);
  assert.throws(()=>verify(log(called('# ignored'),answer),installed),/installed body/);
  assert.throws(()=>verify(log(answer,called()),installed),/no completed final model step/);
});

test('reports incomplete output separately when only the load is under review', () => {
  const r = verify(log(called(),begin,answer),installed,{requireReply:false});
  assert.equal(r.exactInstalledBody,true);
  assert.equal(r.finalTextAfterTool,false);
});
