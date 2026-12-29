const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync,
  symlinkSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { sources, verifiedFiles } = require('../scripts/vendor.cjs');

const hub = path.resolve(__dirname, '..');
const read = file => readFileSync(file, 'utf8');
const state = '.codex/cem-agent-hub.json';

function fixture(t) {
  const directory = mkdtempSync(path.join(tmpdir(), 'cem cli '));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const home = path.join(directory, 'user');
  const codex = path.join(home, 'custom codex');
  const env = { ...process.env, HOME: home, USERPROFILE: home, CODEX_HOME: codex };
  mkdirSync(home);
  function project(name) {
    const root = path.join(directory, name);
    execFileSync('git', ['init', '--quiet', root], { env });
    function run(...args) {
      const result = spawnSync(process.execPath, [path.join(hub, 'cli.cjs'), ...args],
        { cwd: root, env, encoding: 'utf8' });
      if (result.error) throw result.error;
      return result;
    }
    function install(...args) {
      const result = run(...args);
      assert.equal(result.status, 0, result.stderr);
      return result.stdout;
    }
    return { root, run, install };
  }
  return { ...project('my repo'), home, codex, project };
}

function checkAssets(root, wizards, owners) {
  const skills = path.join(root, '.agents/skills');
  const vendor = path.join(root, '.agents/vendor');
  assert.equal(read(path.join(skills, 'develop/flows/feature.md')),
    read(path.join(hub, 'skills/develop/flows/feature.md')));
  assert.ok(existsSync(path.join(skills, 'validate-implementation/SKILL.md')));
  assert.deepEqual(readdirSync(skills).filter(name => name.endsWith('-wizard')).sort(),
    wizards.map(name => name + '-wizard').sort());
  for (const name of wizards) {
    const directory = path.join(skills, name + '-wizard');
    for (const [, link] of read(path.join(directory, 'SKILL.md')).matchAll(/\]\((\.\.\/\.\.\/vendor\/[^)]+)\)/g)) {
      assert.ok(existsSync(path.resolve(directory, link)), link);
    }
  }
  if (!owners.length) return assert.ok(!existsSync(vendor));
  assert.deepEqual(readdirSync(vendor).filter(name => !name.includes('.')).sort(), owners);
  const entries = sources(vendor);
  assert.deepEqual(entries.map(entry => entry.repo.split('/')[0]).sort(), owners);
  for (const entry of entries) verifiedFiles(path.join(vendor, entry.repo.split('/')[0]), entry);
}

for (const [profile, wizards, owners] of [
  ['dotnet', ['dotnet'], ['aaronontheweb', 'dotnet', 'openai']],
  ['go', ['go'], []],
  ['typescript', ['typescript'], ['cursor']],
  ['react', ['react', 'typescript'], ['cursor']],
  ['react-native', ['react-native', 'react', 'typescript'], ['cursor']],
]) {
  test('init ' + profile + ' installs a self-contained project with only relevant references', t => {
    const { root, home, install } = fixture(t);
    install('init', profile);
    assert.deepEqual(readdirSync(home), []);
    checkAssets(root, wizards, owners);
    const instructions = read(path.join(root, 'AGENTS.md'));
    for (const name of ['base', profile]) {
      assert.ok(instructions.includes(read(path.join(hub, 'instructions', name, 'AGENTS.md')).trim()));
    }
    for (const name of ['hooks/worktree.cjs', 'hooks/validation.cjs', '.codex/hooks.json']) {
      assert.equal(read(path.join(root, name)), read(path.join(hub, name)));
    }
    const reviewer = read(path.join(root, '.codex/agents/reviewer.toml'));
    assert.match(reviewer, / \.agents\/skills\/validate-implementation\/SKILL.md/);
    assert.doesNotMatch(reviewer, /~\//);
    assert.match(install('init', profile), /Already up to date/);
  });
}

test('global setup shares the union of selected profiles while each project keeps its own review files', t => {
  const { root, home, codex, install, project } = fixture(t);
  install('init', 'dotnet', '--global');
  checkAssets(home, ['dotnet'], ['aaronontheweb', 'dotnet', 'openai']);
  assert.equal(read(path.join(codex, 'AGENTS.md')), read(path.join(hub, 'instructions/base/AGENTS.md')));
  const frontend = project('frontend');
  frontend.install('init', 'react', '--global');
  checkAssets(home, ['dotnet', 'react', 'typescript'], ['aaronontheweb', 'cursor', 'dotnet', 'openai']);
  for (const [repo, name] of [[root, 'dotnet'], [frontend.root, 'react']]) {
    assert.ok(!existsSync(path.join(repo, '.agents')));
    assert.equal(read(path.join(repo, 'AGENTS.md')), read(path.join(hub, 'instructions', name, 'AGENTS.md')));
    assert.ok(existsSync(path.join(repo, 'hooks/validation.cjs')));
    assert.match(read(path.join(repo, '.codex/agents/reviewer.toml')), /~\/.agents\/skills\//);
  }
});

test('preview, invalid requests and conflicts leave both scopes untouched', t => {
  const { root, home, run, install } = fixture(t);
  assert.match(install('init', 'react', '--global', '--dry-run'), /Would create .*react-wizard/);
  for (const args of [['init'], ['init', 'base'], ['init', '../base'], ['init', 'go', '--force'],
    ['init', 'go', 'react'], ['unknown']]) {
    assert.equal(run(...args).status, 1, args.join(' '));
  }
  assert.deepEqual(readdirSync(root), ['.git']);
  const override = path.join(root, 'AGENTS.override.md');
  writeFileSync(override, 'custom');
  assert.match(run('init', 'go').stderr, /override/);
  rmSync(override);
  mkdirSync(path.join(root, '.codex'));
  const hooks = path.join(root, '.codex/hooks.json');
  writeFileSync(hooks, 'custom');
  assert.match(run('init', 'react', '--global').stderr, /Conflict.*hooks.json/);
  assert.equal(read(hooks), 'custom');
  assert.deepEqual(readdirSync(home), []);
  assert.ok(!existsSync(path.join(root, state)) && !existsSync(path.join(root, 'AGENTS.md')));
});

test('init rejects redirects before writing project files', t => {
  const { root, home, run } = fixture(t);
  symlinkSync(home, path.join(root, '.agents'), process.platform === 'win32' ? 'junction' : 'dir');
  assert.match(run('init', 'go').stderr, /directory.*\.agents/);
  assert.ok(!existsSync(path.join(root, 'AGENTS.md')));
  assert.deepEqual(readdirSync(home), []);
});
