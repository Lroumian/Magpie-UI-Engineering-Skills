'use strict';
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');

function verify(rawEvents, installed, { requireReply = true } = {}) {
  const events = rawEvents.split(/\r?\n/).filter(line => line.trim()).map(line => JSON.parse(line));
  const tools = events.filter(event => event.type === 'tool_use').map(event => event.part);
  const expected = 'magpie-motion';
  const body = installed.replace(/\r\n/g,'\n').trim().replace(/^---\n[\s\S]*?\n---\n/, '').trim();
  assert.ok(body.startsWith('# '), 'installed skill has no usable body');
  assert.equal(events.filter(event => event.type === 'error').length,0,'session reported an error');
  assert.equal(tools.length,1,'expected exactly one host tool result');
  const tool = tools[0];
  assert.equal(tool.tool,'skill');
  assert.equal(tool.state?.status,'completed','skill call did not finish');
  assert.equal(tool.state.input?.name,expected,'unexpected skill selection');
  assert.equal(tool.state.title,'Loaded skill: '+expected);
  const output = tool.state.output.replace(/\r\n/g,'\n');
  const start = '<skill_content name="'+expected+'">\n# Skill: '+expected+'\n\n';
  assert.ok(output.startsWith(start),'missing named content wrapper');
  const at = output.indexOf('\n\nBase directory for this skill:',start.length);
  assert.ok(at>start.length && output.endsWith('</skill_content>'),'missing content boundary');
  assert.equal(output.slice(start.length,at).trim(),body,'tool did not return the installed body');
  const atTool = events.findIndex(event => event.type === 'tool_use');
  const steps = events.slice(atTool+1);
  const finalStep = steps.findLastIndex(event => event.type === 'step_finish');
  const finalStart = steps.slice(0,finalStep).findLastIndex(event => event.type === 'step_start');
  const finalTextAfterTool = finalStep >= 0 && steps[finalStep].part?.reason === 'stop' &&
    finalStart >= 0 && steps.slice(finalStart+1,finalStep)
      .some(event => event.type === 'text' && /[\p{L}\p{N}]/u.test(event.part?.text ?? ''));
  if (requireReply) assert.ok(finalTextAfterTool, 'no completed final model step after load');
  return {
    schemaVersion:1, skill:expected, toolCalls:tools.length, completed:true, exactInstalledBody:true,
    installedSkillSha256:createHash('sha256').update(installed).digest('hex'),
    finalTextAfterTool,
  };
}

if (require.main === module) {
  try {
    const [logFile, skillFile, flag, ...extra] = process.argv.slice(2);
    if (!logFile || !skillFile || extra.length || (flag && flag !== '--tool-only')) {
      throw Error('Usage: node benchmarks/opencode-skill-receipt.cjs RUN.ndjson SKILL.md [--tool-only]');
    }
    const result = verify(readFileSync(logFile,'utf8'),readFileSync(skillFile,'utf8'), { requireReply:!flag });
    console.log(JSON.stringify(result,null,2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { verify };
