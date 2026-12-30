const { execFileSync } = require('node:child_process');
const { constants, copyFileSync, lstatSync, mkdirSync, readFileSync, readdirSync,
  realpathSync, writeFileSync } = require('node:fs');
const { homedir } = require('node:os');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { isSkillMetadata } = require('./scripts/profiles.cjs');
const { trackingOptions, planTracking } = require('./scripts/issue-tracking.cjs');
const { vendor, sources, verifiedFiles } = require('./scripts/vendor.cjs');

function instructions(plan, directory, profile, keep) {
  const target = path.join(directory, 'AGENTS.md');
  const override = path.join(directory, 'AGENTS.override.md');
  if (keep) {
    const active = lstatSync(override, { throwIfNoEntry: false }) ? override : target;
    if (!lstatSync(active, { throwIfNoEntry: false })?.isFile()) {
      throw new Error('Merge the instructions first. Missing ' + active);
    }
    console.log('Keeping manually merged instructions at ' + active);
  } else {
    if (lstatSync(override, { throwIfNoEntry: false })) {
      throw new Error('Existing override takes priority. Merge instructions into ' + override);
    }
    plan.set(target, path.join(__dirname, 'instructions', profile, 'AGENTS.md'));
  }
}

function userFiles(plan, keep) {
  const home = homedir();
  instructions(plan, process.env.CODEX_HOME || path.join(home, '.codex'), 'base', keep);
  const source = path.join(__dirname, 'skills');
  for (const entry of readdirSync(source, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath, entry.name);
    const relative = path.relative(source, file);
    if (!entry.name.endsWith('.md') && !isSkillMetadata(relative.split(path.sep))) continue;
    plan.set(path.join(home, '.agents', 'skills', relative), file);
  }

  // Keep relative wizard links intact without registering upstream skills as entry points.
  const target = path.join(home, '.agents', 'vendor');
  plan.set(path.join(target, 'versions.json'), path.join(vendor, 'versions.json'));
  for (const entry of sources(vendor)) {
    const owner = entry.repo.split('/')[0];
    const directory = path.join(vendor, owner);
    for (const file of verifiedFiles(directory, entry)) {
      plan.set(path.join(target, owner, file), path.join(directory, file));
    }
  }
}

async function projectFiles(plan, profile, directory, values) {
  const profiles = readdirSync(path.join(__dirname, 'instructions'), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && entry.name !== 'base').map(entry => entry.name);
  if (!profiles.includes(profile)) throw new Error('Choose a profile from ' + profiles.join(', '));

  const project = realpathSync(directory);
  const root = realpathSync(execFileSync('git', ['rev-parse', '--show-toplevel'], {
    cwd: project, encoding: 'utf8',
  }).trimEnd());
  const relative = path.relative(root, project);
  if (relative.split(path.sep)[0] === '..' || path.isAbsolute(relative)) {
    throw new Error('Project must be inside its Git worktree');
  }
  // Check overrides and file conflicts after the user has finished answering.
  const tracking = await planTracking(root, values);
  instructions(plan, project, profile, values['keep-instructions']);
  for (const name of ['hooks/worktree.cjs', 'hooks/validation.cjs',
    '.codex/agents/reviewer.toml', '.codex/hooks.json']) {
    plan.set(path.join(root, name), path.join(__dirname, name));
  }
  return tracking;
}

function missing(target, source) {
  // Reject redirects in destination directories before writing any file.
  for (let dir = path.dirname(target); dir !== path.dirname(dir); dir = path.dirname(dir)) {
    const stat = lstatSync(dir, { throwIfNoEntry: false });
    if (stat && !stat.isDirectory()) throw new Error('Expected a directory at ' + dir);
  }
  const stat = lstatSync(target, { throwIfNoEntry: false });
  const expected = readFileSync(source);
  if (!stat) return true;
  if (!stat.isFile() || !readFileSync(target).equals(expected)) {
    throw new Error('Conflict at ' + target + '. Compare with ' + source + ' and merge manually.');
  }
  return false;
}

async function setup() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { ...trackingOptions, 'dry-run': { type: 'boolean' }, 'keep-instructions': { type: 'boolean' } },
  });
  const [scope, profile, directory] = positionals;
  const plan = new Map();
  let tracking;
  if (scope === 'user' && positionals.length === 1 && !values.tracker && !values.destination) {
    userFiles(plan, values['keep-instructions']);
  } else if (scope === 'project' && positionals.length === 3 && directory) {
    tracking = await projectFiles(plan, profile, directory, values);
  } else {
    throw new Error('Usage: node setup.cjs (user | project <profile> <directory> [--tracker <name>] [--destination <target>]) [--dry-run] [--keep-instructions]');
  }

  const additions = [...plan].filter(([target, source]) => missing(target, source));
  if (tracking) {
    if (!values['dry-run']) {
      mkdirSync(path.dirname(tracking.file), { recursive: true });
      writeFileSync(tracking.file, tracking.data, { flag: 'wx' });
    }
    console.log((values['dry-run'] ? 'Would create ' : 'Created ') + tracking.file);
  }
  for (const [target, source] of additions) {
    if (values['dry-run']) {
      console.log('Would create ' + target);
      continue;
    }
    mkdirSync(path.dirname(target), { recursive: true });
    copyFileSync(source, target, constants.COPYFILE_EXCL);
    console.log('Created ' + target);
  }
  if (!additions.length && !tracking) console.log('Already up to date.');
}

setup().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
