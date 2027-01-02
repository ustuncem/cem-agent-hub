const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { execFileSync, execSync, spawnSync } = require('node:child_process');
const { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync,
  symlinkSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { sources, verifiedFiles } = require('../scripts/vendor.cjs');
const { assertInstalledSkills } = require('./installed-skills.cjs');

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
  assertInstalledSkills(skills, wizards);
  assert.ok(!existsSync(path.join(skills, 'grilling')));
  if (wizards.includes('dotnet')) {
    const guide = read(path.join(skills, 'dotnet-wizard/references/backend-architecture.md'));
    assert.match(guide, /https:\/\/github\.com\/ustuncem\/cem-dotnet-backend\/tree\/[a-f0-9]{40}/);
    assert.ok(!existsSync(path.join(vendor, 'ustuncem')));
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

test('business analyst installs with explicit invocation and reachable interview and publishing guidance', t => {
  const { root, install } = fixture(t);
  install('init', 'go', '--tracker', 'markdown', '--destination', 'docs/issues');
  const analyst = path.join(root, '.agents/skills/business-analyst');
  const policy = read(path.join(analyst, 'agents/openai.yaml'));
  assert.match(policy, /^policy:\r?\n  allow_implicit_invocation: false\r?$/m);
  const skill = read(path.join(analyst, 'SKILL.md'));
  const links = [...skill.matchAll(/\]\(([^)]+)\)/g)].map(([, link]) => link);
  assert.ok(links.includes('publishing.md'));
  assert.ok(links.includes('../grill-me/SKILL.md#run-the-interview-in-rounds'));
  for (const link of links) {
    const [file, anchor] = link.split('#');
    const guidance = read(path.resolve(analyst, file));
    if (anchor) {
      const headings = [...guidance.matchAll(/^#+ (.+)$/gm)];
      assert.ok(headings.some(([, title]) => title.toLowerCase().replace(/ +/g, '-') === anchor), link);
    }
  }
  assert.ok(!existsSync(path.join(root, 'docs/issues')));
});

test('issue tracking defaults to GitHub and stays editable across init and update', t => {
  const { root, install, run } = fixture(t);
  const file = path.join(root, '.codex/issue-tracking.json');
  assert.match(install('init', 'go', '--dry-run'), /Would create .*issue-tracking\.json/);
  assert.ok(!existsSync(file));
  install('init', 'go');
  assert.deepEqual(JSON.parse(read(file)), { tracker: 'github' });
  assert.ok(!Object.hasOwn(JSON.parse(read(path.join(root, state))).files, '.codex/issue-tracking.json'));
  const edited = JSON.stringify({ tracker: 'markdown', destination: 'docs/issues' });
  writeFileSync(file, edited);
  assert.match(install('init', 'go'), /Already up to date/);
  assert.match(install('update'), /Already up to date/);
  assert.equal(run('update', '--tracker', 'github').status, 1);
  assert.equal(read(file), edited);
});

test('issue tracking belongs to one worktree even with global skills and multiple profiles', t => {
  const { root, home, install, run, project } = fixture(t);
  for (const dir of ['api', 'web']) mkdirSync(path.join(root, dir));
  const args = ['init', 'go', '--global', '--path', 'api', '--tracker', 'jira', '--destination', 'OPS'];
  install(...args);
  assert.match(install(...args), /Already up to date/);
  const web = ['init', 'go', '--global', '--path', 'web'];
  assert.match(run(...web, '--tracker', 'slack').stderr, /issue-tracking\.json/);
  assert.match(run(...web, '--destination', 'OTHER').stderr, /issue-tracking\.json/);
  assert.ok(!existsSync(path.join(root, 'web/AGENTS.md')));
  install(...web);
  const second = project('second');
  second.install('init', 'go', '--global', '--tracker', 'slack', '--destination', '#orders');
  const settings = dir => JSON.parse(read(path.join(dir, '.codex/issue-tracking.json')));
  assert.deepEqual(settings(root), { tracker: 'jira', destination: 'OPS' });
  assert.deepEqual(settings(second.root), { tracker: 'slack', destination: '#orders' });
  assert.ok(!read(path.join(home, '.agents/cem-agent-hub.json')).includes('OPS'));
});

test('issue tracking rejects invalid options and redirected settings before installation', t => {
  const { root, home, run } = fixture(t);
  for (const options of [['--tracker', 'unknown'], ['--destination', '  '],
    ['--tracker', 'slack', '--tracker', 'github'], ['--destination', 'A', '--destination', 'B']]) {
    assert.equal(run('init', 'go', ...options).status, 1);
  }
  assert.deepEqual(readdirSync(root), ['.git']);
  symlinkSync(home, path.join(root, '.codex'), process.platform === 'win32' ? 'junction' : 'dir');
  assert.match(run('init', 'go').stderr, /Expected a directory/);
  assert.deepEqual(readdirSync(home), []);
  assert.ok(!existsSync(path.join(root, 'AGENTS.md')));
});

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

test('--path installs separate instructions and updates all projects from the Git root', t => {
  const { root, home, install, run } = fixture(t);
  const api = 'services/identity';
  mkdirSync(path.join(root, api), { recursive: true });
  mkdirSync(path.join(root, 'business'));
  const debugging = path.join(root, api, 'DEBUGGING.md');
  writeFileSync(debugging, 'Use the local identity sandbox.');
  const dotnet = ['init', 'dotnet', '--path', api];
  assert.match(install(...dotnet, '--dry-run'), /Would create .*identity[/\\]AGENTS\.md/);
  assert.deepEqual(readdirSync(root).sort(), ['.git', 'business', 'services']);
  install(...dotnet);
  install('init', 'go', '--path', 'business');
  assert.match(install('init', 'dotnet', '--path', './services/identity/'), /Already up to date/);
  const record = read(path.join(root, state));
  assert.deepEqual(JSON.parse(record).projects, { [api]: 'dotnet', business: 'go' });
  assert.equal(run('update', '--path', api).status, 1);
  assert.equal(run('init', 'go', '--path', api).status, 1);
  assert.equal(run('init', 'dotnet').status, 1);
  assert.equal(read(path.join(root, state)), record);
  checkAssets(root, ['dotnet', 'go'], ['aaronontheweb', 'dotnet', 'openai']);
  assert.deepEqual(readdirSync(home), []);
  assert.ok(existsSync(path.join(root, '.codex/hooks.json')));
  assert.ok(existsSync(path.join(root, '.codex/agents/reviewer.toml')));
  const identity = path.join(root, api, 'AGENTS.md');
  const business = path.join(root, 'business/AGENTS.md');
  rmSync(identity);
  writeFileSync(business, 'local changes');
  assert.match(run('update').stderr, /Conflict.*business/);
  assert.ok(!existsSync(identity));
  assert.equal(read(business), 'local changes');
  rmSync(business);
  assert.match(install('update', '--dry-run'), /Would create .*identity/);
  assert.ok(!existsSync(identity) && !existsSync(business));
  install('update');
  assert.equal(read(debugging), 'Use the local identity sandbox.');
  const dockerRule = /Run all \.NET builds and tests in Docker/;
  assert.match(read(identity), dockerRule);
  assert.doesNotMatch(read(path.join(root, 'AGENTS.md')), dockerRule);
  assert.doesNotMatch(read(business), dockerRule);
  for (const [folder, profile] of [['', 'base'], [api, 'dotnet'], ['business', 'go']]) {
    assert.equal(read(path.join(root, folder, 'AGENTS.md')),
      read(path.join(hub, 'instructions', profile, 'AGENTS.md')));
    if (folder) assert.deepEqual(readdirSync(path.join(root, folder)).sort(),
      folder === api ? ['AGENTS.md', 'DEBUGGING.md'] : ['AGENTS.md']);
  }
  assert.match(install('update'), /Already up to date/);
});

test('--path with --global shares wizards and leaves repository defaults to the user', t => {
  const { root, home, codex, install, run } = fixture(t);
  const instructions = path.join(root, 'AGENTS.md');
  writeFileSync(instructions, 'project rules');
  mkdirSync(path.join(root, 'api'));
  mkdirSync(path.join(root, 'web app'));
  const override = path.join(root, 'api/AGENTS.override.md');
  writeFileSync(override, 'local override');
  const args = ['init', 'go', '--path', 'api', '--global'];
  assert.match(run(...args).stderr, /override/);
  assert.deepEqual(readdirSync(home), []);
  rmSync(override);
  install(...args);
  install('init', 'react', '--global', '--path', 'web app');
  for (const [folder, profile] of [['api', 'go'], ['web app', 'react']]) {
    assert.equal(read(path.join(root, folder, 'AGENTS.md')),
      read(path.join(hub, 'instructions', profile, 'AGENTS.md')));
  }
  checkAssets(home, ['go', 'react', 'typescript'], ['cursor']);
  assert.equal(read(path.join(codex, 'AGENTS.md')), read(path.join(hub, 'instructions/base/AGENTS.md')));
  assert.ok(!existsSync(path.join(root, '.agents')));
  assert.equal(read(instructions), 'project rules');
  assert.match(install('update', '--global'), /Already up to date/);
});

test('--path rejects unsafe destinations and existing instructions before installing anything', t => {
  const { root, home, run } = fixture(t);
  const folder = path.join(root, 'api');
  mkdirSync(folder);
  execFileSync('git', ['init', '--quiet', path.join(root, 'nested')]);
  for (const name of ['', '.', '..', '../user', 'api/../api', folder, 'missing', '.git', 'nested']) {
    assert.equal(run('init', 'go', '--path', name).status, 1, name);
  }
  assert.equal(run('init', 'go', '--path', 'api', '--path', 'api').status, 1);
  for (const dir of [root, folder]) {
    const instructions = path.join(dir, 'AGENTS.md');
    writeFileSync(instructions, 'custom');
    assert.match(run('init', 'go', '--path', 'api').stderr, /Conflict.*AGENTS\.md/);
    assert.equal(read(instructions), 'custom');
    rmSync(instructions);
  }
  assert.deepEqual(readdirSync(home), []);
  assert.deepEqual(readdirSync(root).sort(), ['.git', 'api', 'nested']);
  assert.deepEqual(readdirSync(folder), []);
});

test('update validates saved project paths and refuses redirects or deleted directories', t => {
  const { root, home, install, run } = fixture(t);
  const api = path.join(root, 'api');
  mkdirSync(api);
  install('init', 'go', '--path', 'api');
  const manifest = path.join(root, state);
  const saved = read(manifest);
  const invalid = JSON.parse(saved);
  invalid.projects = { '../user': 'go' };
  invalid.files['../user/AGENTS.md'] = invalid.files['api/AGENTS.md'];
  delete invalid.files['api/AGENTS.md'];
  writeFileSync(manifest, JSON.stringify(invalid));
  assert.equal(run('update').status, 1);
  writeFileSync(manifest, saved);
  renameSync(api, path.join(root, 'moved'));
  assert.equal(run('update').status, 1);
  assert.ok(!existsSync(api));
  symlinkSync(home, api, process.platform === 'win32' ? 'junction' : 'dir');
  assert.equal(run('update').status, 1);
  assert.deepEqual(readdirSync(home), []);
  assert.equal(read(manifest), saved);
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
  rmSync(path.join(copy, 'skills/business-analyst'), { recursive: true });
  rmSync(path.join(copy, 'skills/debug'), { recursive: true });
  rmSync(path.join(copy, 'skills/develop/agents/openai.yaml'));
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

test('updates retire only unmodified managed files from the former backend snapshot', t => {
  const { root, install, run } = fixture(t);
  install('init', 'dotnet');
  const manifest = path.join(root, state);
  const saved = JSON.parse(read(manifest));
  const prefix = '.agents/vendor/ustuncem/';
  const files = ['.template.config/template.json', '.github/workflows/verify.yml',
    'src/CemBackend.Api/Program.cs', 'tests/CemBackend.Tests/CemBackend.Tests.csproj'];
  for (const file of files) {
    const name = prefix + file;
    mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    writeFileSync(path.join(root, name), 'original');
    saved.files[name] = createHash('sha256').update('original').digest('hex');
  }
  writeFileSync(manifest, JSON.stringify(saved));
  const custom = path.join(root, prefix, 'src/CemBackend.Api/Custom.cs');
  const edited = path.join(root, prefix, 'src/CemBackend.Api/Program.cs');
  writeFileSync(custom, 'mine');
  writeFileSync(edited, 'edited');
  assert.match(run('update').stderr, /Conflict.*Program\.cs/);
  assert.equal(read(edited), 'edited');
  assert.equal(read(path.join(root, prefix, files[0])), 'original');
  writeFileSync(edited, 'original');
  install('update');
  for (const file of files) assert.ok(!existsSync(path.join(root, prefix, file)), file);
  assert.equal(read(custom), 'mine');
  assert.match(install('update'), /Already up to date/);
});

test('an invalid project manifest cannot choose arbitrary files to delete or write', t => {
  const { root, install, run } = fixture(t);
  install('init', 'go');
  assert.equal(run('update', 'dotnet').status, 1);
  assert.equal(run('init', 'dotnet').status, 1);
  mkdirSync(path.join(root, 'api'));
  assert.equal(run('init', 'go', '--path', 'api').status, 1);
  assert.ok(!existsSync(path.join(root, 'api/AGENTS.md')));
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
  const { root, directory, env, project } = fixture(t);
  env.npm_config_cache = path.join(directory, 'npm cache');
  env.npm_config_offline = 'true';
  const [packed] = JSON.parse(execSync('npm pack --json --ignore-scripts', {
    cwd: hub, env: { ...env, npm_config_pack_destination: directory },
  }));
  const files = packed.files.map(file => file.path);
  assert.ok(files.includes('GUIDE.md'), 'The README links to the setup guide');
  assert.ok(!files.some(file => file.startsWith('vendor/ustuncem/')));
  assert.deepEqual(files.filter(file => file.startsWith('.codex/')).sort(),
    ['.codex/agents/reviewer.toml', '.codex/hooks.json']);
  assert.ok(!files.some(file => /^(tests\/|tmp\/|scripts\/sync-vendor)/.test(file)));
  renameSync(path.join(directory, packed.filename), path.join(root, 'hub.tgz'));
  const options = { cwd: root, env, encoding: 'utf8' };
  execSync('npx --yes ./hub.tgz init dotnet', options);
  checkAssets(root, ['dotnet'], ['aaronontheweb', 'dotnet', 'openai']);
  assert.match(execSync('npx --yes ./hub.tgz update', options), /Already up to date/);

  const multi = project('services').root;
  mkdirSync(path.join(multi, 'identity'));
  mkdirSync(path.join(multi, 'business'));
  cpSync(path.join(root, 'hub.tgz'), path.join(multi, 'hub.tgz'));
  const services = { cwd: multi, env, encoding: 'utf8' };
  execSync('npx --yes ./hub.tgz init dotnet --path identity', services);
  execSync('npx --yes ./hub.tgz init go --path business', services);
  checkAssets(multi, ['dotnet', 'go'], ['aaronontheweb', 'dotnet', 'openai']);
  assert.match(execSync('npx --yes ./hub.tgz update', services), /Already up to date/);
});
