const { lstatSync, readdirSync } = require('node:fs');
const path = require('node:path');
const { profiles } = require('./profiles.cjs');

// A checkout can change between init and update. Check saved paths as well as new ones.
function projectPath(root, input) {
  const parts = input.split(/[\\/]+/).filter(part => part && part !== '.');
  if (!parts.length || path.win32.isAbsolute(input) ||
      parts.some(part => part === '..' || part.includes(':') || /^\.(git|agents|codex)$/i.test(part))) {
    throw new Error('Expected a relative project directory inside this worktree: ' + input);
  }
  let parent = root;
  for (const part of parts) {
    const directory = path.join(parent, part);
    // Match the on-disk spelling so a second casing or Windows alias cannot register twice.
    if (!readdirSync(parent).includes(part) || !lstatSync(directory).isDirectory() ||
        lstatSync(path.join(directory, '.git'), { throwIfNoEntry: false })) {
      throw new Error('Expected an existing project directory in this worktree: ' + directory);
    }
    parent = directory;
  }
  return parts.join('/');
}

function validSelection({ scope, profiles: names, projects, files }) {
  if (projects === undefined) {
    return Array.isArray(names) && names.length > 0 && names.every(name => profiles.includes(name)) &&
      (scope === 'shared' || names.length === 1) && Boolean(files?.['AGENTS.md']);
  }
  if (scope === 'shared' || names !== undefined || (!files?.['AGENTS.md'] && scope !== 'global') ||
      !projects || typeof projects !== 'object' || Array.isArray(projects)) return false;
  const entries = Object.entries(projects);
  return entries.length > 0 && entries.every(([dir, profile]) =>
    profiles.includes(profile) && files?.[dir + '/AGENTS.md']);
}

function selectProjects(root, previous, profile, directory) {
  if (!previous && !profile) throw new Error('No installation found. Run cem-agent-hub init <profile> first.');
  if (previous && profile && Boolean(previous.projects) !== (directory !== undefined)) {
    throw new Error('Cannot mix a root profile and --path projects in one worktree.');
  }
  if (!previous?.projects && directory === undefined) {
    const installed = previous?.profiles[0];
    if (installed && profile && installed !== profile) throw new Error('Project already uses profile ' + installed);
    return { profiles: [profile ?? installed] };
  }

  const projects = new Map(Object.entries(previous?.projects ?? {}));
  for (const dir of projects.keys()) {
    if (projectPath(root, dir) !== dir) throw new Error('Invalid saved project path: ' + dir);
  }
  if (directory !== undefined) {
    const dir = projectPath(root, directory);
    if (projects.has(dir) && projects.get(dir) !== profile) {
      throw new Error(dir + ' already uses profile ' + projects.get(dir));
    }
    projects.set(dir, profile);
  }
  return { projects: Object.fromEntries(projects) };
}

module.exports = { validSelection, selectProjects };
