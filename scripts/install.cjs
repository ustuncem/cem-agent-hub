const { createHash, randomUUID } = require('node:crypto');
const { constants, copyFileSync, lstatSync, mkdirSync, readFileSync, renameSync,
  rmSync, writeFileSync } = require('node:fs');
const { homedir } = require('node:os');
const path = require('node:path');
const { version } = require('../package.json');
const { profiles, defaults, projectFiles, skillFiles, isSkillMetadata } = require('./profiles.cjs');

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
  let state;
  try {
    state = JSON.parse(bytes);
  } catch {
    throw new Error('Invalid installation record at ' + file);
  }
  if (state?.scope !== scope || typeof state.version !== 'string' || !state.version ||
      !Array.isArray(state.profiles) || !state.profiles.length ||
      !state.profiles.every(name => profiles.includes(name)) ||
      (scope !== 'shared' && state.profiles.length !== 1) ||
      !state.files?.['AGENTS.md'] ||
      !Object.values(state.files).every(hash => typeof hash === 'string' && /^[a-f0-9]{64}$/.test(hash))) {
    throw new Error('Invalid installation or different scope at ' + file + '. Check --global.');
  }
  return { ...state, bytes };
}

// Only retired assets need paths from a potentially checked-in installation record.
function assetPath(name) {
  if (name === '.agents/vendor/versions.json' || name === '.agents/vendor/.gitattributes') return true;
  const [agents, kind, ...parts] = name.split('/');
  if (agents !== '.agents' || parts.length < 2 ||
      !parts.every(part => /^[\w-][\w.-]*$/.test(part) && !part.endsWith('.'))) return false;
  if (kind === 'skills') return name.endsWith('.md') || isSkillMetadata(parts);
  return kind === 'vendor' && /^(LICENSE(\.txt)?|.+\.(md|png|yaml))$/.test(parts.at(-1));
}

function retiredFiles(root, scope, files, previous) {
  const removals = [];
  const names = new Set([...files.keys()].map(name => name.toLowerCase()));
  for (const [name, hash] of Object.entries(previous?.files || {})) {
    if (files.has(name)) continue;
    if (scope === 'global' || names.has(name.toLowerCase()) || !assetPath(name)) {
      throw new Error('Unexpected managed path: ' + name);
    }
    const file = path.join(root, name);
    const before = current(file);
    if (!before) continue;
    if (digest(name, before) !== hash) throw conflict(file);
    removals.push({ file, before });
  }
  return removals;
}

function conflict(file) {
  return new Error('Conflict at ' + file + '. Back up local edits and move the file aside before retrying.');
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
  const changes = retiredFiles(root, scope, files, previous);
  const hashes = {};
  for (const name of [...files.keys()].sort()) {
    const data = files.get(name);
    const file = path.resolve(name === 'AGENTS.md' ? instructions : root, name);
    const before = current(file);
    hashes[name] = digest(name, data);
    if (before) {
      const actual = digest(name, before);
      if (actual === hashes[name]) continue;
      if (actual !== previous?.files[name]) throw conflict(file);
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
  if (data === undefined) {
    if (!current(file)?.equals(before)) throw new Error('Changed during installation: ' + file);
    return rmSync(file);
  }
  if (!before) mkdirSync(path.dirname(file), { recursive: true });
  const temp = file + '.' + randomUUID();
  try {
    writeFileSync(temp, data, { flag: 'wx' });
    const actual = current(file);
    if (before ? !actual?.equals(before) : actual) throw new Error('Changed during installation: ' + file);
    if (before) renameSync(temp, file);
    else copyFileSync(temp, file, constants.COPYFILE_EXCL);
  } finally {
    rmSync(temp, { force: true });
  }
}

function install(root, { profile, global, dryRun }) {
  const manifest = path.join(root, '.codex/cem-agent-hub.json');
  const scope = global ? 'global' : 'local';
  const previous = load(manifest, scope);
  profile ??= previous?.profiles[0];
  if (!profile) throw new Error('No installation found. Run cem-agent-hub init <profile> first.');
  if (previous && previous.profiles[0] !== profile) {
    throw new Error('Project already uses profile ' + previous.profiles[0]);
  }
  const files = projectFiles(profile, global);
  const changes = [];
  if (global) {
    const home = homedir();
    if (!path.relative(root, process.env.CODEX_HOME || path.join(home, '.codex'))) {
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
    const action = change.data === undefined ? ['Would remove', 'Removed']
      : change.before ? ['Would update', 'Updated'] : ['Would create', 'Created'];
    console.log(action[dryRun ? 0 : 1] + ' ' + change.file);
  }
  if (!changes.length) console.log('Already up to date.');
}

module.exports = { install };
