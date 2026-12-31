const { execFileSync } = require('node:child_process');
const { lstatSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const { vendor, sources, snapshot, verifiedFiles, backend, backendFile } = require('./vendor.cjs');

function destinationPath({ repo, root, license }, file) {
  if (repo === backend) {
    // npm drops .gitignore. The .NET template restores its name during generation.
    const name = file === '.gitignore' ? 'template-ignore.txt' : file;
    if (backendFile(name)) return name;
  } else {
    const relative = file === license && !file.startsWith(root + '/')
      ? path.posix.basename(file) : file.slice(root.length + 1);
    if (relative.split('/').every(part => part && !part.startsWith('.') && !part.endsWith('.')) &&
        (file === license || /\.(md|png|yaml)$/.test(file))) return relative;
  }
  throw new Error('Review unexpected vendor path: ' + file);
}

// Inspect a bare repository. Upstream checkouts, hooks and build scripts are unnecessary.
function download(source, url, ref, destination) {
  const { repo, root, include, license } = source;
  const bare = destination + '.git';
  const git = (...args) => execFileSync('git', ['-C', bare, ...args], { maxBuffer: 8 * 1024 * 1024 });
  mkdirSync(bare);
  git('init', '--bare', '--quiet');
  git('remote', 'add', 'origin', url);
  git('fetch', '--quiet', '--depth=1', '--no-tags', 'origin', ref);
  const commit = git('rev-parse', 'FETCH_HEAD').toString().trim();
  const template = repo === backend;
  const selected = include.map(name => path.posix.join(root, name));
  const tree = git('ls-tree', '-rz', commit, '--', ...selected, license).toString();
  const required = new Set([license, ...selected.map(name =>
    template || name.endsWith('.md') ? name : name + '/SKILL.md')]);

  for (const entry of tree.split('\0').filter(Boolean)) {
    const match = /^100644 blob ([a-f0-9]+)\t([\w./-]+)$/.exec(entry);
    if (!match) throw new Error('Unsupported vendor entry in ' + repo + ': ' + entry);
    const [, id, file] = match;
    required.delete(file);
    if (template) required.delete(file.split('/')[0]);
    const target = path.join(destination, destinationPath(source, file));
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, git('cat-file', 'blob', id), { flag: 'wx' });
  }
  if (required.size) throw new Error(repo + ' is missing ' + [...required].join(', '));
  return commit;
}

function prepare(entries, directory, stage, update, remote) {
  const changes = [];
  for (const source of entries) {
    const owner = source.repo.split('/')[0];
    const target = path.join(directory, owner);
    const next = path.join(stage, owner);
    const present = lstatSync(target, { throwIfNoEntry: false });
    if (present) verifiedFiles(target, source);
    const commit = download(source, remote(source.repo), update ? 'HEAD' : source.commit, next);
    const { sha256 } = snapshot(next);
    if (!update && source.sha256 && source.sha256 !== sha256) {
      throw new Error('Pinned files differ for ' + source.repo);
    }
    if (present && source.sha256 === sha256) continue;
    changes.push({ source, target, next, present, commit, sha256 });
  }
  return changes;
}

function sync(directory, update, remote = repo => 'https://github.com/' + repo + '.git') {
  const entries = sources(directory);
  const stage = mkdtempSync(path.join(directory, '.sync-'));
  let keepBackups = false;
  try {
    const changes = prepare(entries, directory, stage, update, remote);
    if (!changes.length) return;
    if (JSON.stringify(entries) !== JSON.stringify(sources(directory))) {
      throw new Error('Vendor manifest changed during sync');
    }

    // Keep backups until the manifest is in place.
    const undo = [];
    let manifestChanged = false;
    try {
      for (const { source, target, next, present, commit, sha256 } of changes) {
        if (present) {
          const backup = next + '.old';
          renameSync(target, backup);
          undo.push(() => renameSync(backup, target));
          verifiedFiles(backup, source);
        }
        renameSync(next, target);
        undo.push(() => renameSync(target, next));
        // Restoring missing files does not advance a pin for an unrelated upstream commit.
        if (source.sha256 !== sha256) {
          Object.assign(source, { commit, sha256 });
          manifestChanged = true;
        }
        console.log(source.repo + ' @ ' + source.commit);
      }
      if (!manifestChanged) return;
      const manifest = path.join(stage, 'versions.json');
      writeFileSync(manifest, JSON.stringify(entries, null, 2) + '\n');
      renameSync(manifest, path.join(directory, 'versions.json'));
    } catch (error) {
      keepBackups = true;
      for (const restore of undo.reverse()) restore();
      keepBackups = false;
      throw error;
    }
  } finally {
    if (keepBackups) console.error('Incomplete rollback. Recover backups from ' + stage);
    else rmSync(stage, { recursive: true, force: true });
  }
}

if (require.main === module) {
  const { values } = require('node:util').parseArgs({ options: { update: { type: 'boolean' } } });
  sync(vendor, values.update);
}

module.exports = { sync };
