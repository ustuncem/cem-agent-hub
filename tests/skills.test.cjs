const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const read = file => readFileSync(file, 'utf8');
const skills = path.join(root, 'skills');

test('every profile names available code quality wizards', () => {
  const instructions = path.join(root, 'instructions');
  for (const profile of readdirSync(instructions).filter(name => name !== 'base')) {
    const text = read(path.join(instructions, profile, 'AGENTS.md'));
    const names = [...text.matchAll(/`([\w-]+-wizard)`/g)].map(match => match[1]);
    assert.ok(names.length, profile);
    for (const name of names) {
      const file = path.join(skills, name, 'SKILL.md');
      assert.ok(read(file).split(/\r?\n/).includes('name: ' + name), file);
    }
  }
});

test('the .NET wizard links to its offline backend reference before the upstream examples', () => {
  const directory = path.join(skills, 'dotnet-wizard');
  const wizard = read(path.join(directory, 'SKILL.md'));
  const reference = 'references/backend-architecture.md';
  const link = wizard.indexOf('](' + reference + ')');
  assert.ok(link >= 0 && link < wizard.indexOf('](../../vendor/'));
  const guide = read(path.join(directory, reference));
  assert.doesNotMatch(guide, /https?:\/\//);
  assert.match(guide, /CommandHandler/);
  assert.match(guide, /QueryHandler/);
  assert.match(guide, /IEntityTypeConfiguration/);
});

test('the backend guide resolves each responsibility to the pinned implementation and tests', () => {
  const directory = path.join(skills, 'dotnet-wizard/references');
  const guide = read(path.join(directory, 'backend-architecture.md'));
  const template = path.join(root, 'vendor/ustuncem');
  const targets = new Set();
  for (const [, link] of guide.matchAll(/\]\(([^)]+)\)/g)) {
    const target = path.resolve(directory, link);
    assert.ok(target.startsWith(template + path.sep), link);
    assert.ok(read(target).trim(), link);
    targets.add(path.basename(target));
  }
  for (const file of ['NotesController', 'ICommandHandler', 'DependencyInjection',
    'CreateNoteCommandValidator', 'ValidationPipelineBehavior', 'CreateNoteCommandHandler',
    'INoteRepository', 'GetNoteQueryHandler', 'ApplicationDbContext', 'ApiErrors',
    'MessagingTests', 'DependencyTests', 'CreationTests', 'ApiTests']) {
    assert.ok(targets.has(file + '.cs'), file);
  }
});

test('develop settles design before decomposition and coverage before implementation', () => {
  const steps = read(path.join(skills, 'develop/SKILL.md')).split(/\r?\n/)
    .filter(line => /^\d+\. /.test(line));
  const design = steps.findIndex(line => line.includes('](../architect/SKILL.md)'));
  const split = steps.findIndex(line => line.includes('](../decompose/SKILL.md)'));
  const coverage = steps.findIndex(line => line.includes('](../testing/SKILL.md)'));
  const implementation = steps.findIndex(line => line.includes('](../implement-slice/SKILL.md)'));
  assert.ok(design >= 0 && design < split && split < coverage, 'Settle ownership before splitting the work');
  assert.ok(coverage >= 0 && coverage < implementation, 'Choose coverage before assigning the piece');
});

test('bug fixes link to debug before delivery and read-only investigations skip it', () => {
  const flows = path.join(skills, 'develop/flows');
  const experiment = '](../../debug/SKILL.md)';
  const fix = read(path.join(flows, 'bug-fix.md'));
  const debug = fix.indexOf(experiment);
  const delivery = fix.indexOf('](../SKILL.md#deliver-each-change)');
  assert.ok(debug >= 0 && debug < delivery, 'Diagnose before delivering a correction');
  assert.ok(!read(path.join(flows, 'investigation.md')).includes(experiment));
});

test('deslop links to the develop workflow for implementation', () => {
  const deslop = read(path.join(skills, 'deslop/SKILL.md'));
  assert.ok(deslop.includes('](../develop/SKILL.md)'));
});

test('the entry point reaches every flow and its local instructions travel with the skills', () => {
  const develop = path.join(skills, 'develop');
  const pending = [path.join(develop, 'SKILL.md')];
  const visited = new Set();
  while (pending.length) {
    const file = pending.pop();
    if (visited.has(file)) continue;
    visited.add(file);
    for (const [, link] of read(file).matchAll(/\]\(([^)]+)\)/g)) {
      if (/^https?:/.test(link)) continue;
      const [target, anchor] = link.split('#');
      const next = target ? path.resolve(path.dirname(file), target) : file;
      assert.ok(next.startsWith(skills + path.sep), link);
      if (anchor) {
        const headings = [...read(next).matchAll(/^#+ (.+)$/gm)];
        assert.ok(headings.some(([, title]) =>
          title.toLowerCase().replace(/ +/g, '-') === anchor), link);
      }
      pending.push(next);
    }
  }
  const flows = path.join(develop, 'flows');
  for (const name of readdirSync(flows)) {
    assert.ok(visited.has(path.join(flows, name)), 'Unreachable flow ' + name);
  }
  for (const name of ['research', 'tdd']) {
    assert.ok(visited.has(path.join(skills, name, 'SKILL.md')), 'Unreachable skill ' + name);
  }
});
