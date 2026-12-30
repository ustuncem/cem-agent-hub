const assert = require('node:assert/strict');
const { existsSync, readdirSync, readFileSync } = require('node:fs');
const path = require('node:path');

const source = path.resolve(__dirname, '../skills');
const read = file => readFileSync(file, 'utf8');
const isWizard = name => name.endsWith('-wizard');
const catalog = readdirSync(source, { withFileTypes: true })
  .filter(entry => entry.isDirectory()).map(entry => entry.name);

// Use the checkout even when the installer runs from a packed release.
function assertInstalledSkills(skills, wizards) {
  const selected = wizards ? wizards.map(name => name + '-wizard') : catalog.filter(isWizard);
  const expected = [...catalog.filter(name => !isWizard(name)), ...selected];
  const installed = readdirSync(skills);
  assert.deepEqual(installed.filter(isWizard).sort(), selected.sort());
  assert.deepEqual(installed.filter(name => existsSync(path.join(skills, name, 'SKILL.md'))).sort(),
    expected.sort());

  for (const name of expected) {
    const directory = path.join(source, name);
    const target = path.join(skills, name);
    const markdown = readdirSync(directory, { recursive: true }).filter(file => file.endsWith('.md'));
    for (const file of markdown) {
      assert.equal(read(path.join(target, file)), read(path.join(directory, file)), path.join(name, file));
    }
    const policy = read(path.join(target, 'agents/openai.yaml'));
    assert.equal(policy, read(path.join(directory, 'agents/openai.yaml')), name);
    assert.match(policy, /^policy:\r?\n  allow_implicit_invocation: false\r?$/m, name);
  }
  for (const wizard of selected) {
    const directory = path.join(skills, wizard);
    const text = read(path.join(directory, 'SKILL.md'));
    for (const [, link] of text.matchAll(/\]\((\.\.\/\.\.\/vendor\/[^)]+)\)/g)) {
      assert.ok(existsSync(path.resolve(directory, link)), link);
    }
  }
  assert.ok(existsSync(path.join(skills, 'grill-me/LICENSE.md')));
  assert.ok(existsSync(path.join(skills, 'validate-implementation/SKILL.md')));
}

module.exports = { assertInstalledSkills };
