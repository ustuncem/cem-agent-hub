const { lstatSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { createInterface } = require('node:readline/promises');

const trackers = ['github', 'jira', 'linear', 'slack', 'markdown', 'other'];
const trackingOptions = {
  tracker: { type: 'string', multiple: true },
  destination: { type: 'string', multiple: true },
};

function trackerName(value) {
  const name = value.trim().toLowerCase();
  if (!trackers.includes(name)) throw new Error('Choose a tracker from ' + trackers.join(', '));
  return name;
}

async function askTracker() {
  // Leave line editing to the console. Raw mode can wait for an extra Enter on Windows.
  const terminal = createInterface({ input: process.stdin, output: process.stdout, terminal: false });
  const cancel = new AbortController();
  terminal.once('close', () => cancel.abort());
  const ask = prompt => terminal.question(prompt, { signal: cancel.signal });
  try {
    const answer = await ask('Where should issues be tracked? ' + trackers.join(', ') + ' [github for GitHub Issues + Projects] ');
    const tracker = trackerName(answer.trim() || 'github');
    const destination = await ask('Project, channel or local folder (optional, no credentials): ');
    return { tracker, destination: destination.trim() || undefined };
  } finally {
    terminal.close();
  }
}

// The worktree owns this preference. Keep it outside the managed file checksums.
async function planTracking(root, values) {
  const directory = path.join(root, '.codex');
  const file = path.join(directory, 'issue-tracking.json');
  const parent = lstatSync(directory, { throwIfNoEntry: false });
  if (parent && !parent.isDirectory()) throw new Error('Expected a directory at ' + directory);
  if (values.tracker?.length > 1 || values.destination?.length > 1) {
    throw new Error('Specify only one tracker and destination per worktree.');
  }
  const tracker = values.tracker && trackerName(values.tracker[0]);
  const destination = values.destination?.[0].trim();
  if (destination === '' || /[\r\n]/.test(destination)) throw new Error('Expected a destination on one line.');

  const existing = lstatSync(file, { throwIfNoEntry: false });
  if (existing) {
    if (!existing.isFile()) throw new Error('Expected a regular file at ' + file);
    if (tracker || destination) {
      const saved = JSON.parse(readFileSync(file, 'utf8'));
      if ((tracker && tracker !== saved?.tracker) || (destination && destination !== saved?.destination)) {
        throw new Error('Issue tracking already configured. Edit ' + file + ' to change it.');
      }
    }
    return;
  }

  const prompt = !tracker && !destination && !values['dry-run'] && process.stdin.isTTY && process.stdout.isTTY;
  const settings = prompt ? await askTracker() : { tracker: tracker ?? 'github', destination };
  return { file, data: JSON.stringify(settings, null, 2) + '\n' };
}

module.exports = { trackers, trackingOptions, planTracking };
