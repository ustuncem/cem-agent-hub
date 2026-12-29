const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { createReadStream, lstatSync, readlinkSync } = require('node:fs');
const path = require('node:path');

function git(cwd, ...args) {
  return execFileSync('git', ['--no-optional-locks', ...args], {
    cwd, maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function worktree(cwd) {
  const root = git(cwd, 'rev-parse', '--show-toplevel').toString().trimEnd();
  const metadata = git(root, 'rev-parse', '--absolute-git-dir').toString().trimEnd();
  return { root, metadata };
}

function isDocumentation(name, modes = []) {
  // Git uses 000000 for the missing side of an addition or deletion.
  if (modes.some(mode => mode !== '100644' && mode !== '000000')) return false;
  const dirs = name.toLowerCase().split('/');
  const file = dirs.pop();
  if (dirs.some(dir => dir.startsWith('.') ||
      ['agents', 'hooks', 'instructions', 'skills', 'vendor'].includes(dir))) return false;
  if (/^(readme|guide|changelog|contributing)\.(md|markdown|rst|txt)$/.test(file)) return true;
  return (dirs.includes('docs') || dirs.includes('guides')) &&
    /\.(md|markdown|rst)$/.test(file) &&
    !/^(agents|claude|gemini|skill)\./.test(file) &&
    !/\.(agent|instructions|prompt)\.md$/.test(file);
}

function documentationPath(field) {
  if (field.startsWith('? ')) {
    const name = field.slice(2);
    if (isDocumentation(name)) return name;
  } else if (field.startsWith('1 ')) {
    // Porcelain v2 includes HEAD, index and worktree modes before the two object IDs.
    const parts = field.split(' ');
    const name = parts.slice(8).join(' ');
    if (isDocumentation(name, parts.slice(3, 6))) return name;
  }
}

function requiresReview(root, baseline, current) {
  if (baseline.changes !== current.changes) return true;
  if (baseline.head === current.head) return false;
  // Before the first commit, compare against Git's empty tree.
  const from = baseline.head === '(initial)'
    ? git(root, 'hash-object', '-t', 'tree', '--stdin').toString().trim()
    : baseline.head;
  // Raw diff pairs each mode/ID record with a path. Check both sides of moves.
  const diff = git(root, 'diff-tree', '-r', '-z', '--raw', '--no-renames',
    '--ignore-submodules=none', from, current.head, '--').toString().split('\0');
  for (let i = 0; diff[i]; i += 2) {
    const modes = diff[i].slice(1).split(' ', 2);
    if (!isDocumentation(diff[i + 1], modes)) return true;
  }
  return false;
}

// Status includes HEAD, index object IDs, file modes and deletions. Two edits
// to the same dirty file can have identical status, so hash the contents too.
async function snapshot(root) {
  const status = git(root, 'status', '--porcelain=v2', '--branch', '-z',
    '--no-renames', '--untracked-files=all', '--ignore-submodules=none');
  const changes = createHash('sha256');
  const docs = createHash('sha256');
  const docPaths = new Set();
  let head;
  for (const field of status.toString().split('\0')) {
    if (field.startsWith('# branch.oid ')) head = field.slice('# branch.oid '.length);
    if (!field || field.startsWith('# ')) continue;
    const name = documentationPath(field);
    if (name) docPaths.add(name);
    const hash = name ? docs : changes;
    hash.update(field).update('\0');
  }
  if (!head) throw new Error('Missing Git revision');
  const dirty = git(root, 'ls-files', '-z', '--modified', '--others', '--exclude-standard');
  for (const name of dirty.toString().split('\0')) {
    if (!name) continue;
    const file = path.join(root, name);
    const stat = lstatSync(file, { throwIfNoEntry: false });
    if (!stat) continue;
    // A filesystem can omit Git's executable bit. Both must allow the exception.
    const hash = docPaths.has(name) && stat.isFile() && !(stat.mode & 0o100) ? docs : changes;
    hash.update(name).update('\0');
    if (stat.isSymbolicLink()) {
      hash.update(readlinkSync(file)).update('\0');
    } else if (stat.isFile()) {
      hash.update(String(stat.size)).update('\0');
      for await (const chunk of createReadStream(file)) hash.update(chunk);
    }
  }
  return { head, changes: changes.digest('hex'), docs: docs.digest('hex') };
}

module.exports = { worktree, snapshot, requiresReview };
