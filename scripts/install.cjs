const { createHash, randomUUID } = require('node:crypto');
const { lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } = require('node:fs');
const { homedir } = require('node:os');
const path = require('node:path');
const { version } = require('../package.json');
const { profiles, defaults, projectFiles, skillFiles } = require('./profiles.cjs');

function current(file) {
  for (let dir = path.dirname(file); dir !== path.dirname(dir); dir = path.dirname(dir)) {
    const stat = lstatSync(dir, { throwIfNoEntry: false });
    if (stat && !stat.isDirectory()) throw new Error('Expected a directory at ' + dir);
  }
  const stat = lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return;
  if (!stat.isFile()) throw new Error('Expected a regular file at ' + file);
  return readFileSync(file);
}

function load(file, scope) {
  const bytes = current(file);
  if (!bytes) return;
  const state = JSON.parse(bytes);
  if (state?.scope !== scope || !Array.isArray(state.profiles) || !state.profiles.length ||
      !state.profiles.every(name => profiles.includes(name)) ||
      (scope !== 'shared' && state.profiles.length !== 1) ||
      !state.files || typeof state.files !== 'object' || Array.isArray(state.files) ||
      !Object.values(state.files).every(hash => /^[a-f0-9]{64}$/.test(hash))) {
    throw new Error('Invalid installation or different scope at ' + file + '. Check --global.');
  }
  return { ...state, bytes };
}

// Git can check text out with CRLF. Pinned vendor files must remain byte-exact.
function digest(name, bytes) {
  const content = /^\.agents\/vendor\/[^/]+\//.test(name) ? bytes : bytes.toString().replaceAll('\r\n', '\n');
  return createHash('sha256').update(content).digest('hex');
}

function plan(root, scope, selected, files, manifest, previous) {
  const instructions = scope === 'shared' ? process.env.CODEX_HOME || path.join(root, '.codex') : root;
  const override = path.resolve(instructions, 'AGENTS.override.md');
  if (current(override)) throw new Error('Existing override takes priority at ' + override);
  const changes = [];
  const hashes = {};
  for (const name of [...files.keys()].sort()) {
    const data = files.get(name);
    const file = path.resolve(name === 'AGENTS.md' ? instructions : root, name);
    const before = current(file);
    hashes[name] = digest(name, data);
    if (before) {
      const actual = digest(name, before);
      if (actual === hashes[name]) continue;
      if (actual !== previous?.files[name]) throw new Error('Conflict at ' + file);
    }
    changes.push({ file, before, data });
  }
  const state = { version, scope, profiles: selected, files: hashes };
  const data = JSON.stringify(state, null, 2) + '\n';
  if (previous?.bytes.toString().replaceAll('\r\n', '\n') !== data) {
    changes.push({ file: manifest, before: previous?.bytes, data });
  }
  return changes;
}

function write({ file, before, data }) {
  mkdirSync(path.dirname(file), { recursive: true });
  if (!before) {
    writeFileSync(file, data, { flag: 'wx' });
    return;
  }
  const temp = file + '.' + randomUUID();
  try {
    writeFileSync(temp, data, { flag: 'wx' });
    if (!current(file)?.equals(before)) throw new Error('Changed during installation: ' + file);
    renameSync(temp, file);
  } finally {
    rmSync(temp, { force: true });
  }
}

function install(root, profile, global, dryRun) {
  const manifest = path.join(root, '.codex/cem-agent-hub.json');
  const scope = global ? 'global' : 'local';
  const previous = load(manifest, scope);
  if (previous && previous.profiles[0] !== profile) {
    throw new Error('Project already uses profile ' + previous.profiles[0]);
  }
  const files = projectFiles(profile, global);
  const changes = [];
  if (global) {
    const home = homedir();
    if (process.env.CODEX_HOME && !path.relative(root, process.env.CODEX_HOME)) {
      throw new Error('CODEX_HOME and the project cannot share AGENTS.md.');
    }
    const shared = path.join(home, '.agents/cem-agent-hub.json');
    const installed = load(shared, 'shared');
    const selected = [...new Set([...(installed?.profiles || []), profile])].sort();
    const assets = skillFiles(selected);
    assets.set('AGENTS.md', defaults);
    changes.push(...plan(home, 'shared', selected, assets, shared, installed));
  } else {
    for (const [name, data] of skillFiles([profile])) files.set(name, data);
  }
  changes.push(...plan(root, scope, [profile], files, manifest, previous));
  for (const change of changes) {
    if (!dryRun) write(change);
    const action = change.before ? ['Would update', 'Updated'] : ['Would create', 'Created'];
    console.log(action[dryRun ? 0 : 1] + ' ' + change.file);
  }
  if (!changes.length) console.log('Already up to date.');
}

module.exports = { install };
