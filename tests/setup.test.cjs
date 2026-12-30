const assert = require('node:assert/strict');
const { execFileSync, execSync, spawn, spawnSync } = require('node:child_process');
const { once } = require('node:events');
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

test('user preview is read-only and installation includes flows and skills', t => {
  const { home, install } = fixture(t);
  const skills = path.join(home, '.agents/skills');
  const defaults = path.join(home, 'codex/AGENTS.md');
  assert.match(install('user', '--dry-run'), /feature\.md/);
  assert.ok(!existsSync(path.join(home, '.agents')) && !existsSync(defaults));
  install('user');
  assert.equal(read(defaults), source('instructions/base/AGENTS.md'));
  for (const file of ['business-analyst/SKILL.md', 'business-analyst/publishing.md',
    'business-analyst/agents/openai.yaml', 'debug/SKILL.md', 'debug/agents/openai.yaml', 'verify/SKILL.md',
    'deslop/SKILL.md', 'develop/SKILL.md', 'develop/agents/openai.yaml',
    'develop/flows/bug-fix.md', 'develop/flows/feature.md',
    'grill-me/SKILL.md', 'grill-me/agents/openai.yaml', 'grill-me/LICENSE.md',
    'validate-implementation/SKILL.md', 'dotnet-wizard/SKILL.md',
    'typescript-wizard/SKILL.md']) {
    assert.equal(read(path.join(skills, file)), source('skills/' + file));
  }
  assert.match(install('user'), /Already up to date/);
});

test('setup preserves standalone research and tdd until they are removed', t => {
  const { home, setup, install } = fixture(t);
  const skills = path.join(home, '.agents/skills');
  const names = ['research', 'tdd'];
  for (const name of names) {
    mkdirSync(path.join(skills, name), { recursive: true });
    writeFileSync(path.join(skills, name, 'SKILL.md'), 'personal ' + name);
  }
  assert.equal(setup('user').status, 1);
  assert.ok(!existsSync(path.join(skills, 'develop/SKILL.md')));
  for (const name of names) {
    const file = path.join(skills, name, 'SKILL.md');
    assert.equal(read(file), 'personal ' + name);
    rmSync(file);
  }
  install('user');
  for (const name of names) {
    const hubSkill = read(path.join(skills, name, 'SKILL.md'));
    assert.ok(hubSkill.split(/\r?\n/).includes('name: ' + name), name);
  }
});

test('installed wizards reach pinned sources, companion files and licenses offline', t => {
  const { home, install } = fixture(t);
  const agents = path.join(home, '.agents');
  install('user');
  const expected = {
    'typescript-wizard': ['cursor/typescript-best-practices'],
    'dotnet-wizard': ['aaronontheweb/csharp-coding-standards', 'openai/aspnet-core',
      'dotnet/optimizing-ef-core-queries'],
  };
  for (const [wizard, references] of Object.entries(expected)) {
    const directory = path.join(agents, 'skills', wizard);
    const text = read(path.join(directory, 'SKILL.md'));
    for (const ref of references) assert.ok(text.includes(`](../../vendor/${ref}/SKILL.md)`), ref);
    for (const [, link] of text.matchAll(/\]\((\.\.\/\.\.\/vendor\/[^)]+)\)/g)) {
      assert.ok(existsSync(path.resolve(directory, link)), link);
    }
  }
  const { sources, vendor, verifiedFiles } = require('../scripts/vendor.cjs');
  const installed = path.join(agents, 'vendor');
  assert.deepEqual(sources(installed), sources(vendor));
  for (const entry of sources(installed)) {
    verifiedFiles(path.join(installed, entry.repo.split('/')[0]), entry);
  }
  assert.ok(!existsSync(path.join(agents, 'skills/vendor')));
});

test('a conflicting vendor license prevents a partial offline install', t => {
  const { home, setup, install } = fixture(t);
  const agents = path.join(home, '.agents');
  const license = path.join(agents, 'vendor/dotnet/LICENSE');
  mkdirSync(path.dirname(license), { recursive: true });
  writeFileSync(license, 'local copy');
  assert.match(setup('user').stderr, /Conflict.*LICENSE/);
  assert.equal(read(license), 'local copy');
  assert.ok(!existsSync(path.join(agents, 'skills')));
  assert.ok(!existsSync(path.join(agents, 'vendor/versions.json')));
  rmSync(license);
  install('user');
  assert.equal(read(license), source('vendor/dotnet/LICENSE'));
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

test('manual issue tracking setup shares the Git root and preserves the first choice', t => {
  const { root, setup, install } = fixture(t);
  const api = path.join(root, 'api');
  mkdirSync(api);
  const file = path.join(root, '.codex/issue-tracking.json');
  const args = ['project', 'go', api, '--tracker', 'linear', '--destination', 'Orders team'];
  assert.equal(setup('user', '--tracker', 'github').status, 1);
  assert.match(install(...args, '--dry-run'), /Would create .*issue-tracking\.json/);
  assert.ok(!existsSync(file));
  install(...args);
  assert.match(install('project', 'go', api), /Already up to date/);
  assert.equal(setup('project', 'go', root, '--tracker', 'other').status, 1);
  assert.ok(!existsSync(path.join(root, 'AGENTS.md')));
  assert.deepEqual(JSON.parse(read(file)), { tracker: 'linear', destination: 'Orders team' });
});

test('manual issue tracking rechecks destinations changed during the prompt', async t => {
  const { root, home } = fixture(t);
  const conflict = path.join(root, 'AGENTS.md');
  const interactive = path.join(home, 'interactive.cjs');
  writeFileSync(interactive, 'process.stdin.isTTY = process.stdout.isTTY = true;');
  const child = spawn(process.execPath, ['--require', interactive, path.resolve(__dirname, '../setup.cjs'),
    'project', 'go', root], { cwd: root, timeout: 10000 });
  const closed = once(child, 'close');
  let error = '';
  child.stderr.on('data', chunk => { error += chunk; });
  child.stdout.once('data', () => {
    writeFileSync(conflict, 'concurrent edit');
    child.stdout.once('data', () => child.stdin.end('OPS\n'));
    child.stdin.write('jira\n');
  });
  const [status] = await closed;
  assert.equal(status, 1);
  assert.match(error, /Conflict.*AGENTS\.md/);
  assert.equal(read(conflict), 'concurrent edit');
  assert.ok(!existsSync(path.join(root, '.codex')));
  assert.ok(!existsSync(path.join(root, 'hooks')));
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
