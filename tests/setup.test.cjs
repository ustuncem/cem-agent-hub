const assert = require('node:assert/strict');
const { execFileSync, execSync, spawnSync } = require('node:child_process');
const { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync,
  writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const test = require('node:test');

function fixture(t) {
  const home = mkdtempSync(path.join(tmpdir(), 'cem setup '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const root = path.join(home, 'my repo');
  mkdirSync(root);
  const env = { ...process.env, HOME: home, USERPROFILE: home, CODEX_HOME: path.join(home, 'codex') };
  execFileSync('git', ['init', '--quiet'], { cwd: root, env });
  function setup(...args) {
    const result = spawnSync(process.execPath, [path.resolve(__dirname, '../setup.cjs'), ...args],
      { cwd: root, env, encoding: 'utf8' });
    if (result.error) throw result.error;
    assert.notEqual(result.status, null);
    return result;
  }
  function install(...args) {
    const result = setup(...args);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  }
  return { root, home, setup, install };
}

const read = file => readFileSync(file, 'utf8');
const source = file => read(path.resolve(__dirname, '..', file));

test('user preview is read-only and installation includes flows, skills and wizard references', t => {
  const { home, install } = fixture(t);
  const skills = path.join(home, '.agents/skills');
  const defaults = path.join(home, 'codex/AGENTS.md');
  assert.match(install('user', '--dry-run'), /feature\.md/);
  assert.ok(!existsSync(skills) && !existsSync(defaults));
  install('user');
  assert.equal(read(defaults), source('instructions/base/AGENTS.md'));
  for (const file of ['develop/SKILL.md', 'develop/flows/feature.md',
    'validate-implementation/SKILL.md', 'dotnet-wizard/SKILL.md',
    'dotnet-wizard/references/licenses.md',
    'typescript-wizard/SKILL.md', 'typescript-wizard/references/pstack.md']) {
    assert.equal(read(path.join(skills, file)), source('skills/' + file));
  }
  assert.match(read(path.join(skills, 'typescript-wizard/SKILL.md')), /\]\(references\/pstack\.md\)/);
  const dotnet = read(path.join(skills, 'dotnet-wizard/SKILL.md'));
  for (const name of ['modern-csharp-coding-standards', 'aspnet-core', 'optimizing-ef-core-queries']) {
    const reference = `references/${name}.md`;
    assert.ok(dotnet.includes(`](${reference})`), reference);
    const file = 'dotnet-wizard/' + reference;
    assert.equal(read(path.join(skills, file)), source('skills/' + file));
  }
  assert.match(install('user'), /Already up to date/);
});

test('preserves existing instructions and supports an explicit manual merge', t => {
  const { home, install, setup } = fixture(t);
  const defaults = path.join(home, 'codex/AGENTS.md');
  mkdirSync(path.dirname(defaults));
  writeFileSync(defaults, 'personal defaults');
  assert.equal(setup('user').status, 1);
  assert.ok(!existsSync(path.join(home, '.agents')));
  const merged = read(defaults) + '\n' + source('instructions/base/AGENTS.md');
  writeFileSync(defaults, merged);
  install('user', '--keep-instructions');
  assert.equal(read(defaults), merged);
  assert.ok(existsSync(path.join(home, '.agents/skills/develop/SKILL.md')));
});

test('a retry fills missing files without replacing local skill edits', t => {
  const { home, install, setup } = fixture(t);
  const skills = path.join(home, '.agents/skills');
  const flow = path.join(skills, 'develop/flows/feature.md');
  const wizard = path.join(skills, 'dotnet-wizard/SKILL.md');
  install('user');
  rmSync(flow);
  writeFileSync(wizard, 'custom checks');
  assert.equal(setup('user').status, 1);
  assert.equal(read(wizard), 'custom checks');
  assert.ok(!existsSync(flow));
  rmSync(wizard);
  install('user');
  assert.equal(read(flow), source('skills/develop/flows/feature.md'));
  assert.equal(read(wizard), source('skills/dotnet-wizard/SKILL.md'));
});

test('nested profiles share one working review hook at the Git root', t => {
  const { root, install } = fixture(t);
  const backend = path.join(root, 'backend');
  const frontend = path.join(root, 'frontend');
  mkdirSync(backend);
  mkdirSync(frontend);
  install('project', 'dotnet', backend);
  install('project', 'react', frontend);
  assert.equal(read(path.join(backend, 'AGENTS.md')), source('instructions/dotnet/AGENTS.md'));
  assert.equal(read(path.join(frontend, 'AGENTS.md')), source('instructions/react/AGENTS.md'));
  assert.ok(!existsSync(path.join(root, 'AGENTS.md')));
  assert.equal(read(path.join(root, '.codex/agents/reviewer.toml')), source('.codex/agents/reviewer.toml'));
  const { hooks } = JSON.parse(read(path.join(root, '.codex/hooks.json')));
  function send(hook_event_name) {
    const input = JSON.stringify({ cwd: frontend, session_id: 'sample', turn_id: 'one', hook_event_name });
    return JSON.parse(execSync(hooks[hook_event_name][0].hooks[0].command, { cwd: frontend, input }));
  }
  assert.deepEqual(send('UserPromptSubmit'), {});
  assert.deepEqual(send('Stop'), {});
  writeFileSync(path.join(backend, 'Program.cs'), 'return 0;');
  assert.equal(send('Stop').decision, 'block');
});

test('invalid profiles, overrides and late file conflicts leave the whole project untouched', t => {
  const { root, setup } = fixture(t);
  const profile = path.join(root, 'AGENTS.md');
  const override = path.join(root, 'AGENTS.override.md');
  for (const type of ['base', '../base', 'unknown']) {
    assert.equal(setup('project', type, root).status, 1);
  }
  writeFileSync(override, 'custom');
  assert.match(setup('project', 'dotnet', root).stderr, /override/);
  rmSync(override);
  mkdirSync(path.join(root, '.codex'));
  const hooks = path.join(root, '.codex/hooks.json');
  writeFileSync(hooks, '{}');
  assert.match(setup('project', 'dotnet', root).stderr, /hooks.json/);
  assert.equal(read(hooks), '{}');
  assert.ok(!existsSync(profile) && !existsSync(path.join(root, 'hooks')));
  assert.ok(!existsSync(path.join(root, '.codex/agents')));
});

test('a redirected hooks directory cannot send project files outside the checkout', t => {
  const { root, home, setup } = fixture(t);
  const other = path.join(home, 'other');
  mkdirSync(other);
  symlinkSync(other, path.join(root, 'hooks'), process.platform === 'win32' ? 'junction' : 'dir');
  assert.equal(setup('project', 'go', root).status, 1);
  assert.ok(!existsSync(path.join(other, 'validation.cjs')));
  assert.ok(!existsSync(path.join(root, 'AGENTS.md')));
});
