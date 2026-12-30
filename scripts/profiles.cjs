const { readFileSync, readdirSync } = require('node:fs');
const path = require('node:path');
const { vendor, sources, verifiedFiles } = require('./vendor.cjs');

const hub = path.resolve(__dirname, '..');
const read = name => readFileSync(path.join(hub, name));
const profiles = readdirSync(path.join(hub, 'instructions'), { withFileTypes: true })
  .filter(entry => entry.isDirectory() && entry.name !== 'base').map(entry => entry.name).sort();
const instructions = name => read('instructions/' + name + '/AGENTS.md').toString();
const defaults = instructions('base');

function isSkillMetadata(parts) {
  return parts.length === 3 && parts[1] === 'agents' && parts[2] === 'openai.yaml';
}

function projectFiles({ profiles, projects }, global) {
  const files = new Map();
  if (projects) {
    if (!global) files.set('AGENTS.md', defaults);
    for (const [directory, profile] of Object.entries(projects)) {
      files.set(directory + '/AGENTS.md', instructions(profile));
    }
  } else {
    files.set('AGENTS.md', (global ? '' : defaults.trimEnd() + '\n\n') + instructions(profiles[0]));
  }
  for (const file of ['hooks/validation.cjs', 'hooks/worktree.cjs', '.codex/hooks.json']) {
    files.set(file, read(file));
  }
  const reviewer = '.codex/agents/reviewer.toml';
  const config = read(reviewer).toString();
  files.set(reviewer, global ? config : config.replace('~/.agents/skills/', '.agents/skills/'));
  return files;
}

// Follow the same wizard names and relative links that Codex reads.
function wizardsForProfiles(selected) {
  const wizards = new Set();
  for (const profile of selected) {
    const names = [...instructions(profile).matchAll(/`([\w-]+-wizard)`/g)];
    if (!names.length) throw new Error('No wizards in profile ' + profile);
    for (const [, name] of names) wizards.add(name);
  }
  return wizards;
}

function linkedVendorOwners(wizards) {
  const owners = new Set();
  for (const wizard of wizards) {
    const text = read('skills/' + wizard + '/SKILL.md').toString();
    for (const [, owner] of text.matchAll(/\]\(\.\.\/\.\.\/vendor\/([\w-]+)\//g)) owners.add(owner);
  }
  return owners;
}

function skillFiles(selected) {
  const wizards = wizardsForProfiles(selected);
  const owners = linkedVendorOwners(wizards);
  const files = new Map();
  const skills = path.join(hub, 'skills');
  for (const entry of readdirSync(skills, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath, entry.name);
    const parts = path.relative(skills, file).split(path.sep);
    if (!entry.name.endsWith('.md') && !isSkillMetadata(parts)) continue;
    if (parts[0].endsWith('-wizard') && !wizards.has(parts[0])) continue;
    files.set('.agents/skills/' + parts.join('/'), readFileSync(file));
  }

  if (!owners.size) return files;
  const pins = sources(vendor).filter(entry => owners.has(entry.repo.split('/')[0]));
  if (pins.length !== owners.size) throw new Error('Missing vendor pin for ' + [...wizards].join(', '));
  files.set('.agents/vendor/.gitattributes', read('vendor/.gitattributes'));
  files.set('.agents/vendor/versions.json', JSON.stringify(pins, null, 2) + '\n');
  for (const entry of pins) {
    const owner = entry.repo.split('/')[0];
    const directory = path.join(vendor, owner);
    for (const file of verifiedFiles(directory, entry)) {
      files.set('.agents/vendor/' + owner + '/' + file, readFileSync(path.join(directory, file)));
    }
  }
  return files;
}

module.exports = { profiles, defaults, projectFiles, skillFiles, isSkillMetadata };
