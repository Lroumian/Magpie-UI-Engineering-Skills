'use strict';
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const KNOWN = new Set(['magpie-ui-engineering','magpie-design-system','magpie-motion',
  'magpie-interaction','magpie-components','magpie-layout','magpie-ui-review']);
const hash = value => createHash('sha256').update(value).digest('hex');
const clean = s => s.replace(/\r\n/g,'\n');
const body = value => clean(value).trim().replace(/^---\n[\s\S]*?\n---\n/, '').trim();

function audit(raw, resolveSkill) {
  const events=clean(raw).split('\n').filter(line=>line.trim()).map(line=>JSON.parse(line));
  const toolCalls = events.filter(e=>e.type==='tool_use').map(({part})=>{
    const name=part?.state?.input?.name;
    if (part?.tool !== 'skill' || !KNOWN.has(name)) {
      return { tool:'other-or-unknown', status:part?.state?.status === 'completed'?'completed':'error' };
    }
    const result={ tool:'skill', name, status:part.state.status === 'completed'?'completed':'error',
      exactBody:false };
    if (result.status !== 'completed') return result;
    const output=clean(part.state.output ?? '');
    const start='<skill_content name="'+name+'">\n# Skill: '+name+'\n\n';
    const end=output.indexOf('\n\nBase directory for this skill:',start.length);
    const source=resolveSkill(name);
    if (source && output.startsWith(start) && end>start.length && output.endsWith('</skill_content>') &&
        output.slice(start.length,end).trim()===body(source)) {
      result.exactBody=true;
      result.installedSha256=hash(source);
    }
    return result;
  });
  const seen = new Set();
  const repeated = new Set();
  for (const call of toolCalls) {
    if (!call.exactBody) continue;
    if (seen.has(call.name)) repeated.add(call.name);
    seen.add(call.name);
  }
  const last=events.findLastIndex(e=>e.type==='step_finish');
  const reason=events[last]?.part?.reason;
  const begin=events.slice(0,last).findLastIndex(e=>e.type==='step_start');
  const response=last >= 0 && begin >= 0 && reason==='stop' ?
    events.slice(begin+1,last).filter(e=>e.type==='text').map(e=>e.part?.text??'').join('\n').trim() : '';
  return {
    schemaVersion:1,
    toolCalls,
    repeatedSuccessfulSkills:[...repeated],
    exactMotionLoaded:toolCalls.some(t=>t.name==='magpie-motion' && t.exactBody),
    sessionErrors:events.filter(e=>e.type==='error').length,
    finalAnswerCompleted:/[\p{L}\p{N}]/u.test(response),
    finalAnswerSha256:response?hash(response):null,
  };
}
if (require.main === module) {
  try {
    const [log, installed] = process.argv.slice(2);
    assert.ok(log && installed, 'Usage: node benchmarks/opencode-route-audit.cjs LOG.ndjson INSTALLED_SKILLS_ROOT|none');
    const resolver = installed==='none' ? () => null : name => readFileSync(join(installed,name,'SKILL.md'),'utf8');
    console.log(JSON.stringify(audit(readFileSync(log,'utf8'),resolver),null,2));
  } catch(e) { console.error(e.message);process.exitCode=1; }
}
module.exports={audit};
