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

// Status includes HEAD, index object IDs, file modes and deletions. Two edits
// to the same dirty file can have identical status, so hash the contents too.
async function snapshot(root) {
  const status = git(root, 'status', '--porcelain=v2', '--branch', '-z',
    '--no-renames', '--untracked-files=all', '--ignore-submodules=none');
  const hash = createHash('sha256');
  // Keep the commit ID but ignore tracking metadata changed by background fetches.
  for (const field of status.toString().split('\0')) {
    if (field.startsWith('# ') && !field.startsWith('# branch.oid ')) continue;
    hash.update(field).update('\0');
  }
  const dirty = git(root, 'ls-files', '-z', '--modified', '--others', '--exclude-standard');
  for (const name of dirty.toString().split('\0')) {
    if (!name) continue;
    const file = path.join(root, name);
    const stat = lstatSync(file, { throwIfNoEntry: false });
    if (!stat) continue;
    hash.update(name).update('\0');
    if (stat.isSymbolicLink()) {
      hash.update(readlinkSync(file)).update('\0');
    } else if (stat.isFile()) {
      hash.update(String(stat.size)).update('\0');
      for await (const chunk of createReadStream(file)) hash.update(chunk);
    }
  }
  return hash.digest('hex');
}

module.exports = { worktree, snapshot };
