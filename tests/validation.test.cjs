const assert = require('node:assert/strict');
const { execFileSync, execSync } = require('node:child_process');
const { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { hooks } = require('../.codex/hooks.json');
const reviewer = { agent_id: 'child', agent_type: 'reviewer', turn_id: 'child-turn' };
const approval = {
  verdict: 'pass', structure: 'Single responsibility', code: 'Build and lint passed',
  existingTests: 'Three selected tests passed', changedTests: 'Existing coverage suffices',
};

function project(t, { initialCommit = true } = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'cem review '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cwd = path.join(root, 'nested');
  mkdirSync(cwd);
  const git = (...args) => execFileSync('git', ['-c', 'user.name=Test',
    '-c', 'user.email=test@example.invalid', ...args], { cwd: root });
  function edit(text, file = 'code.js') {
    const target = path.join(root, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, text);
  }
  git('init', '--quiet');
  git('config', 'core.autocrlf', 'false');
  cpSync(path.join(__dirname, '../hooks'), path.join(root, 'hooks'), { recursive: true });
  edit('original');
  if (initialCommit) {
    git('add', 'code.js', 'hooks');
    git('commit', '-qm', 'baseline');
  }

  function send(hook_event_name, fields = {}) {
    const input = { cwd, session_id: 'parent', turn_id: 'task', hook_event_name, ...fields };
    const [group] = hooks[hook_event_name];
    if (group.matcher && !new RegExp(group.matcher).test(fields.agent_type)) return {};
    return JSON.parse(execSync(group.hooks[0].command, { cwd, input: JSON.stringify(input) }));
  }
  const finish = (verdict, agent = reviewer) => send('SubagentStop', {
    ...agent, last_assistant_message: JSON.stringify(verdict),
  });
  const blocked = (fields) => assert.equal(send('Stop', fields).decision, 'block');
  return { git, edit, send, finish, blocked };
}

test('ordinary docs need no review before or after commit alongside existing code edits', t => {
  const { git, edit, send, blocked } = project(t);
  edit('user edit');
  send('UserPromptSubmit');
  edit('Intro', 'README.md');
  assert.deepEqual(send('Stop'), {});
  edit('Setup', 'GUIDE.md');
  edit('Example', 'nested/docs/First steps.md');
  git('add', 'README.md', 'GUIDE.md', 'nested/docs');
  assert.deepEqual(send('Stop'), {});
  git('commit', '-qm', 'write docs');
  edit('Revised intro', 'README.md');
  assert.deepEqual(send('Stop'), {});
  edit('agent fix');
  blocked();
});

test('the first commit can contain only documentation', t => {
  const { git, edit, send } = project(t, { initialCommit: false });
  send('UserPromptSubmit');
  edit('Intro', 'README.md');
  git('add', 'README.md');
  git('commit', '-qm', 'start docs');
  assert.deepEqual(send('Stop'), {});
});

test('agent instructions, skills, hooks and code in docs still require review', t => {
  const { git, edit, send, blocked } = project(t);
  for (const file of ['AGENTS.md', 'docs/AGENTS.override.md', 'docs/SKILL.md',
    'skills/develop/flows/feature.md', 'hooks/README.md', 'docs/example.js']) {
    send('UserPromptSubmit', { turn_id: file });
    edit('change', file);
    git('add', file);
    blocked({ turn_id: file });
  }
});

test('moving code into a README still requires review after commit', t => {
  const { git, send, blocked } = project(t);
  send('UserPromptSubmit');
  git('mv', 'code.js', 'README.md');
  git('commit', '-qm', 'move code');
  blocked();
});

test('an executable with a documentation name still requires review', t => {
  const { git, edit, send, blocked } = project(t);
  git('config', 'core.filemode', 'false');
  send('UserPromptSubmit');
  edit('#!/bin/sh', 'README.md');
  git('add', '--chmod=+x', 'README.md');
  blocked();
  git('commit', '-qm', 'add executable');
  blocked();

  edit('echo user', 'README.md');
  send('UserPromptSubmit', { turn_id: 'next' });
  edit('echo agent', 'README.md');
  blocked({ turn_id: 'next' });
});

test('pre-existing edits are not a task, but changing the same dirty file is', t => {
  const { edit, send, blocked } = project(t);
  edit('user edit');
  send('UserPromptSubmit');
  assert.deepEqual(send('Stop'), {});
  edit('agent fix');
  send('UserPromptSubmit', { prompt: 'steering' });
  send('UserPromptSubmit', { ...reviewer, prompt: 'child' });
  blocked({ last_assistant_message: JSON.stringify(approval) });
});

test('a clean tree after a commit still needs a review and later commits invalidate it', t => {
  const { git, edit, send, finish, blocked } = project(t);
  assert.deepEqual(send('UserPromptSubmit', { prompt: 'Fix the bug' }), {});
  edit('first');
  git('commit', '-qam', 'first');
  const stop = send('Stop');
  assert.equal(stop.decision, 'block');
  assert.match(stop.reason, /independent reviewer/);
  assert.doesNotMatch(stop.reason, /validate-implementation|\$develop/);
  send('SubagentStart', reviewer);
  finish(approval);
  assert.deepEqual(send('Stop'), {});
  edit('second');
  git('commit', '-qam', 'second');
  blocked({ stop_hook_active: true });
});

test('a mixed change needs approval for the exact code and docs reviewed', t => {
  const { git, edit, send, finish, blocked } = project(t);
  send('UserPromptSubmit');
  edit('feature');
  edit('first', 'README.md');
  git('add', 'code.js', 'README.md');
  git('commit', '-qm', 'mixed');
  blocked();
  send('SubagentStart', reviewer);
  finish(approval);
  assert.deepEqual(send('Stop'), {});
  edit('second', 'README.md');
  blocked();
});

test('changing upstream tracking leaves the reviewed code unchanged', t => {
  const { git, send, edit, finish } = project(t);
  git('branch', 'upstream');
  send('UserPromptSubmit');
  edit('reviewed');
  send('SubagentStart', reviewer);
  finish(approval);
  git('branch', '--set-upstream-to=upstream');
  assert.deepEqual(send('Stop'), {});
});

test('a finding, malformed review or missing evidence cannot approve staged changes', t => {
  const { git, edit, send, finish, blocked } = project(t);
  send('UserPromptSubmit');
  edit('new');
  git('add', 'code.js');
  for (const verdict of ['pass', 'changes_requested', 'blocked']) {
    send('SubagentStart', reviewer);
    finish({ ...approval, verdict, changedTests: verdict === 'pass' ? ' ' : 'Redundant test' });
    blocked();
  }
  send('SubagentStop', { ...reviewer, last_assistant_message: 'LGTM' });
  blocked();
  send('SubagentStart', { ...reviewer, agent_id: 'fresh' });
  finish(approval, { ...reviewer, agent_id: 'fresh' });
  assert.deepEqual(send('Stop'), {});
});

test('an untracked file must match at review start, verdict and completion', t => {
  const { edit, send, finish, blocked } = project(t);
  send('UserPromptSubmit');
  edit('one', 'test case.js');
  send('SubagentStart', reviewer);
  edit('two', 'test case.js');
  finish(approval);
  blocked();
  send('SubagentStart', reviewer);
  finish(approval);
  assert.deepEqual(send('Stop'), {});
  edit('six', 'test case.js');
  blocked();
});

test('another agent, session or old turn cannot authorize the change', t => {
  const { edit, send, finish, blocked } = project(t);
  send('UserPromptSubmit');
  send('UserPromptSubmit', { session_id: 'other' });
  edit('one');
  send('SubagentStart', reviewer);
  finish(approval, { ...reviewer, agent_type: 'worker' });
  finish(approval, { ...reviewer, agent_id: 'other' });
  finish(approval, { ...reviewer, session_id: 'other' });
  blocked();
  send('UserPromptSubmit', { turn_id: 'next' });
  edit('two');
  finish(approval);
  blocked({ turn_id: 'next' });
});

test('a fresh default reviewer can approve without a child prompt event', t => {
  const { edit, send, finish, blocked } = project(t);
  const child = { ...reviewer, agent_type: 'default' };
  send('UserPromptSubmit');
  edit('change');
  const first = send('SubagentStart', child);
  finish(approval, child);
  blocked();
  child.agent_id = 'fresh';
  const fresh = send('SubagentStart', child);
  const token = response => response.hookSpecificOutput.additionalContext.match(/"reviewId":"([^"]+)"/)[1];
  finish({ ...approval, reviewId: token(first) }, child);
  blocked();
  finish({ ...approval, reviewId: token(fresh) }, child);
  assert.deepEqual(send('Stop'), {});
});

test('a retry cannot silently bypass review and a blocker never grants approval', t => {
  const { edit, send, blocked } = project(t);
  const reason = 'VALIDATION BLOCKED: Missing required SDK';
  blocked();
  send('UserPromptSubmit');
  edit('change');
  blocked({ last_assistant_message: reason });
  blocked({ stop_hook_active: true, last_assistant_message: 'Done' });
  const incomplete = send('Stop', { stop_hook_active: true, last_assistant_message: reason });
  assert.match(incomplete.systemMessage, /incomplete/);
  blocked({ stop_hook_active: true });
});

test('a broken hook cannot silently complete a turn', t => {
  const { edit, send, blocked } = project(t);
  send('UserPromptSubmit');
  edit('invalid JavaScript!', 'hooks/worktree.cjs');
  blocked();
  const incomplete = send('Stop', {
    stop_hook_active: true, last_assistant_message: 'VALIDATION BLOCKED: Cannot load hook',
  });
  assert.match(incomplete.systemMessage, /incomplete/);
});
