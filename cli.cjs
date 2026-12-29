#!/usr/bin/env node
const { realpathSync } = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { worktree } = require('./hooks/worktree.cjs');
const { profiles } = require('./scripts/profiles.cjs');
const { install } = require('./scripts/install.cjs');

const usage = `Usage: cem-agent-hub init <profile> [--path <directory>] [--global] [--dry-run]
       cem-agent-hub update [--global] [--dry-run]

Profiles: ${profiles.join(', ')}
Run at the Git root. By default all files stay in this project.
  --path     Assign a profile to an existing directory relative to the Git root.
  --global   Share defaults, skills and vendor files across projects.
  --dry-run  Preview changes without writing files.`;

function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      path: { type: 'string', multiple: true },
      global: { type: 'boolean', default: false },
      'dry-run': { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  });
  if (values.help) return console.log(usage);
  if (values.version) return console.log(require('./package.json').version);
  const [command, profile] = positionals;
  const init = command === 'init' && positionals.length === 2 && profiles.includes(profile) &&
    (!values.path || values.path.length === 1);
  const update = command === 'update' && positionals.length === 1 && !values.path;
  if (!init && !update) {
    throw new Error(usage);
  }
  const root = realpathSync(process.cwd());
  if (path.relative(root, realpathSync(worktree(root).root))) {
    throw new Error('Run cem-agent-hub at the Git worktree root.');
  }
  install(root, { profile, directory: values.path?.[0], global: values.global, dryRun: values['dry-run'] });
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
