const assert = require('node:assert/strict');
const { execFileSync, execSync, spawnSync } = require('node:child_process');
const { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync,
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
  function project(name, cli = hub) {
    const root = path.join(directory, name);
    execFileSync('git', ['init', '--quiet', root], { env });
    function run(...args) {
      const result = spawnSync(process.execPath, [path.join(cli, 'cli.cjs'), ...args],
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
  return { ...project('my repo'), directory, home, codex, env, project };
}

function checkAssets(root, wizards, owners) {
  const skills = path.join(root, '.agents/skills');
  const vendor = path.join(root, '.agents/vendor');
  for (const file of ['develop/flows/feature.md', 'grill-me/SKILL.md',
    'grill-me/agents/openai.yaml', 'grill-me/LICENSE.md']) {
    assert.equal(read(path.join(skills, file)), read(path.join(hub, 'skills', file)));
  }
  assert.ok(!existsSync(path.join(skills, 'grilling')));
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
    assert.match(read(path.join(repo, '.codex/agents/reviewer.toml')), /~\/\.agents\/skills\//);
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

function previousRelease(directory) {
  const copy = path.join(directory, 'previous');
  for (const name of ['cli.cjs', 'scripts', 'hooks', 'instructions', 'skills', 'vendor',
    '.codex/agents/reviewer.toml', '.codex/hooks.json']) {
    cpSync(path.join(hub, name), path.join(copy, name), { recursive: true });
  }
  writeFileSync(path.join(copy, 'package.json'), JSON.stringify({ version: '0.0.1' }));
  writeFileSync(path.join(copy, 'skills/develop/SKILL.md'), 'previous skill');
  writeFileSync(path.join(copy, 'skills/develop/retired.md'), 'retired');
  mkdirSync(path.join(copy, 'skills/retired/agents'), { recursive: true });
  writeFileSync(path.join(copy, 'skills/retired/agents/openai.yaml'), 'interface: {}');
  writeFileSync(path.join(copy, 'hooks/validation.cjs'), 'previous hook');
  return copy;
}

test('update previews and applies a new release, restores missing files and respects local edits', t => {
  const { root, directory, install, run, project } = fixture(t);
  project('my repo', previousRelease(directory)).install('init', 'react');
  const skill = path.join(root, '.agents/skills/develop/SKILL.md');
  const retired = path.join(root, '.agents/skills/develop/retired.md');
  const metadata = path.join(root, '.agents/skills/retired/agents/openai.yaml');
  const custom = path.join(root, '.agents/skills/develop/personal.md');
  const hook = path.join(root, 'hooks/validation.cjs');
  const license = path.join(root, '.agents/vendor/cursor/LICENSE');
  const manifest = path.join(root, state);
  const before = read(manifest);
  writeFileSync(custom, 'mine');
  rmSync(license);
  assert.match(install('update', '--dry-run'), /Would update .*validation.cjs/);
  assert.equal(read(skill), 'previous skill');
  assert.ok(!existsSync(license) && existsSync(retired) && existsSync(metadata));
  writeFileSync(hook, 'edited');
  assert.match(run('update').stderr, /Conflict.*validation.cjs/);
  assert.equal(read(hook), 'edited');
  assert.equal(read(skill), 'previous skill');
  assert.equal(read(manifest), before);
  assert.ok(!existsSync(license) && existsSync(retired));
  rmSync(hook);
  writeFileSync(retired, 'keep this edit');
  assert.match(run('update').stderr, /Conflict.*retired.md/);
  assert.equal(read(retired), 'keep this edit');
  writeFileSync(retired, 'retired');
  install('update');
  assert.equal(read(hook), read(path.join(hub, 'hooks/validation.cjs')));
  assert.equal(read(skill), read(path.join(hub, 'skills/develop/SKILL.md')));
  assert.ok(!existsSync(retired) && !existsSync(metadata));
  assert.equal(read(custom), 'mine');
  checkAssets(root, ['react', 'typescript'], ['cursor']);
  assert.match(install('update'), /Already up to date/);
});

test('update requires initialization and explicit permission to update shared files', t => {
  const { root, directory, home, run, install, project } = fixture(t);
  assert.match(run('update').stderr, /init/);
  const previous = previousRelease(directory);
  project('other repo', previous).install('init', 'typescript', '--global');
  project('my repo', previous).install('init', 'go', '--global');
  const skill = path.join(home, '.agents/skills/develop/SKILL.md');
  assert.match(run('update').stderr, /--global/);
  assert.equal(read(skill), 'previous skill');
  install('update', '--global');
  checkAssets(home, ['go', 'typescript'], ['cursor']);
  assert.equal(read(skill), read(path.join(hub, 'skills/develop/SKILL.md')));
  assert.equal(read(path.join(root, 'hooks/validation.cjs')), read(path.join(hub, 'hooks/validation.cjs')));
  assert.ok(!existsSync(path.join(root, '.agents')));
});

test('an invalid project manifest cannot choose arbitrary files to delete or write', t => {
  const { root, install, run } = fixture(t);
  install('init', 'go');
  assert.equal(run('update', 'dotnet').status, 1);
  assert.equal(run('init', 'dotnet').status, 1);
  assert.equal(run('update', '--global').status, 1);
  const manifest = path.join(root, state);
  const saved = JSON.parse(read(manifest));
  const custom = '.agents/skills/grill-me/agents/personal.yaml';
  const metadata = '.agents/skills/grill-me/agents/openai.yaml';
  const contents = read(path.join(root, metadata));
  writeFileSync(path.join(root, custom), contents);
  saved.files[custom] = saved.files[metadata];
  writeFileSync(manifest, JSON.stringify(saved));
  assert.match(run('update').stderr, /Unexpected managed path.*personal\.yaml/);
  assert.equal(read(path.join(root, custom)), contents);
  delete saved.files[custom];
  const other = path.join(root, 'personal.md');
  writeFileSync(other, read(path.join(root, 'AGENTS.md')));
  saved.files['.agents/skills/../../personal.md'] = saved.files['AGENTS.md'];
  writeFileSync(manifest, JSON.stringify(saved));
  assert.equal(run('update').status, 1);
  assert.equal(read(other), read(path.join(root, 'AGENTS.md')));
  writeFileSync(manifest, '{');
  assert.equal(run('update').status, 1);
});

test('the npm tarball runs offline with npx outside the hub checkout', t => {
  const { root, directory, env } = fixture(t);
  env.npm_config_cache = path.join(directory, 'npm cache');
  env.npm_config_offline = 'true';
  const [packed] = JSON.parse(execSync('npm pack --json --ignore-scripts', {
    cwd: hub, env: { ...env, npm_config_pack_destination: directory },
  }));
  const files = packed.files.map(file => file.path);
  assert.deepEqual(files.filter(file => file.startsWith('.codex/')).sort(),
    ['.codex/agents/reviewer.toml', '.codex/hooks.json']);
  assert.ok(!files.some(file => /^(tests\/|tmp\/|scripts\/sync-vendor)/.test(file)));
  renameSync(path.join(directory, packed.filename), path.join(root, 'hub.tgz'));
  const options = { cwd: root, env, encoding: 'utf8' };
  execSync('npx --yes ./hub.tgz init dotnet', options);
  checkAssets(root, ['dotnet'], ['aaronontheweb', 'dotnet', 'openai']);
  assert.match(execSync('npx --yes ./hub.tgz update', options), /Already up to date/);
});
