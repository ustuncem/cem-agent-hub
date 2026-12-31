const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { sync } = require('../scripts/sync-vendor.cjs');
const { vendor, sources, verifiedFiles } = require('../scripts/vendor.cjs');

test('pinned snapshots are intact and their Markdown references resolve offline', () => {
  for (const entry of sources(vendor)) {
    const root = path.join(vendor, entry.repo.split('/')[0]);
    const files = verifiedFiles(root, entry);
    for (const file of files.filter(name => name.endsWith('.md'))) {
      const text = readFileSync(path.join(root, file), 'utf8');
      for (const [, link] of text.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
        if (/^https?:/.test(link)) continue;
        const target = path.posix.join(path.posix.dirname(file), link);
        assert.ok(files.includes(target), file + ' -> ' + link);
      }
    }
  }
});

function fixture(t) {
  const root = mkdtempSync(path.join(tmpdir(), 'cem vendor '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const upstream = path.join(root, 'upstream');
  const dir = path.join(root, 'vendor');
  const manifest = path.join(dir, 'versions.json');
  mkdirSync(dir);
  mkdirSync(path.join(upstream, 'skills/sample'), { recursive: true });
  const git = (...args) => execFileSync('git', ['-c', 'user.name=Test',
    '-c', 'user.email=test@example.invalid', '-c', 'core.autocrlf=false', ...args],
    { cwd: upstream, encoding: 'utf8' }).trim();
  function commit(files) {
    for (const [name, value] of Object.entries(files)) {
      const file = path.join(upstream, name);
      if (value === null) rmSync(file);
      else writeFileSync(file, value);
    }
    git('add', '.');
    git('commit', '-qm', 'fixture');
    return git('rev-parse', 'HEAD');
  }
  git('init', '-q');
  const first = commit({ 'skills/sample/SKILL.md': 'first\r\n', 'skills/sample/old.md': 'old',
    LICENSE: 'license' });
  const entry = { repo: 'org/repo', root: 'skills', include: ['sample'], license: 'LICENSE', commit: first };
  writeFileSync(manifest, JSON.stringify([entry]));
  const read = name => readFileSync(path.join(dir, name), 'utf8');
  const run = update => sync(dir, update, () => upstream);
  return { dir, read, run, commit, manifest, entry };
}

test('restore uses the pin, updates replace selected files and skip unrelated commits', t => {
  const { dir, run, read, commit } = fixture(t);
  const latest = commit({ 'skills/sample/SKILL.md': 'second', 'skills/sample/old.md': null,
    'skills/sample/new.md': 'new', 'unrelated.md': 'ignore' });
  run(false);
  assert.equal(read('org/sample/SKILL.md'), 'first\r\n');
  assert.equal(read('org/LICENSE'), 'license');
  run(true);
  assert.equal(JSON.parse(read('versions.json'))[0].commit, latest);
  assert.equal(read('org/sample/SKILL.md'), 'second');
  assert.equal(read('org/sample/new.md'), 'new');
  assert.ok(!existsSync(path.join(dir, 'org/sample/old.md')));
  const original = read('versions.json');
  commit({ 'unrelated.md': 'other change' });
  run(true);
  assert.equal(read('versions.json'), original);
  rmSync(path.join(dir, 'org'), { recursive: true });
  run(true);
  assert.equal(read('org/sample/new.md'), 'new');
  assert.equal(read('versions.json'), original);
  commit({ LICENSE: 'new license' });
  run(true);
  assert.equal(read('org/LICENSE'), 'new license');
});

test('a missing upstream file leaves earlier snapshots and the manifest untouched', t => {
  const { manifest, entry, run, read, commit } = fixture(t);
  writeFileSync(manifest, JSON.stringify([entry, { ...entry, repo: 'other/repo', license: 'skills/sample/old.md' }]));
  run(false);
  const before = read('versions.json');
  commit({ 'skills/sample/SKILL.md': 'changed', 'skills/sample/old.md': null });
  assert.throws(() => run(true), /missing.*old.md/);
  assert.equal(read('org/sample/SKILL.md'), 'first\r\n');
  assert.equal(read('versions.json'), before);
});

test('an update never overwrites edits in the vendor directory', t => {
  const { dir, run, read, commit } = fixture(t);
  run(false);
  writeFileSync(path.join(dir, 'org/sample/SKILL.md'), 'local');
  commit({ 'skills/sample/SKILL.md': 'upstream' });
  assert.throws(() => run(true), /differ from the manifest/);
  assert.equal(read('org/sample/SKILL.md'), 'local');
});

test('new executable content cannot ride along in a skill update', t => {
  const { run, read, commit } = fixture(t);
  run(false);
  const before = read('versions.json');
  commit({ 'skills/sample/install.js': 'unreviewed script' });
  assert.throws(() => run(true), /unexpected vendor path.*install.js/);
  assert.equal(read('versions.json'), before);
});

test('only the backend template can ship reviewed .NET file types and restore its ignore file', t => {
  const { dir, run, read, commit, entry, manifest } = fixture(t);
  const folder = path.join(path.dirname(dir), 'upstream', 'src', 'Example');
  mkdirSync(folder, { recursive: true });
  const pin = commit({ '.gitignore': 'bin/', 'src/Example/Feature.cs': 'class Feature {}' });
  writeFileSync(manifest, JSON.stringify([{ ...entry, repo: 'ustuncem/cem-dotnet-backend',
    root: '.', include: ['.gitignore', 'src'], commit: pin }]));
  run(false);
  assert.equal(read('ustuncem/template-ignore.txt'), 'bin/');
  assert.equal(read('ustuncem/src/Example/Feature.cs'), 'class Feature {}');
  commit({ 'src/Example/exec.targets': 'unexpected build task' });
  assert.throws(() => run(true), /unexpected vendor path.*exec.targets/);
  assert.ok(!existsSync(path.join(dir, 'ustuncem/src/Example/exec.targets')));
});
