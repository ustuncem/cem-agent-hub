const { createHash } = require('node:crypto');
const { mkdirSync, readFileSync, renameSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const { worktree, snapshot } = require('./worktree.cjs');

const stages = ['structure', 'code', 'existingTests', 'changedTests'];
const fallbackPrompt = 'Independent final review';

function passed(message) {
  try {
    const review = JSON.parse(message);
    return review.verdict === 'pass' && stages.every(key =>
      typeof review[key] === 'string' && review[key].trim().length > 0);
  } catch {
    return false;
  }
}

function requestReview(event, reason) {
  const blocked = /^VALIDATION BLOCKED: \S[^\r\n]*/.test(event.last_assistant_message);
  if (event.stop_hook_active && blocked) {
    return { systemMessage: 'Validation incomplete. No approval was granted.' };
  }
  return {
    decision: 'block',
    reason: reason + ' Follow skills/validate-implementation/SKILL.md. ' +
      'Run affected checks and request a fresh independent reviewer for the final state. ' +
      'If genuinely blocked, report incomplete work starting with VALIDATION BLOCKED: and the specific reason.',
  };
}

function sessionFile(metadata, session) {
  if (!session) throw new Error('Missing session ID');
  const dir = path.join(metadata, 'cem-validation');
  mkdirSync(dir, { recursive: true });
  return path.join(dir, createHash('sha256').update(session).digest('hex') + '.json');
}

function save(file, state) {
  const temp = file + '.' + process.pid;
  writeFileSync(temp, JSON.stringify(state), { mode: 0o600 });
  renameSync(temp, file);
}

function load(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

function stop(event, state, current) {
  if (!state || state.turn !== event.turn_id) {
    return requestReview(event, 'Missing task baseline. Check UserPromptSubmit hook trust.');
  }
  if (current === state.baseline) return {};
  if (state.review?.approved && state.review.snapshot === current) return {};
  return requestReview(event, 'The current changes lack a passing independent review.');
}

async function reviewEvent(event, file, state, root) {
  const { hook_event_name: kind, agent_type: role, agent_id: agent, turn_id: turn } = event;
  // Only a fresh default agent's first assignment can select the fallback.
  if (kind === 'SubagentStart' && role === 'default') {
    state.candidate = { agent, turn };
    save(file, state);
    return {};
  }
  const named = kind === 'SubagentStart' && role === 'reviewer';
  const firstPrompt = kind === 'UserPromptSubmit' && role === 'default' &&
    state.candidate?.agent === agent && state.candidate.turn === turn;
  if (firstPrompt) {
    delete state.candidate;
    save(file, state);
    if (event.prompt?.split(/\r?\n/, 1)[0] !== fallbackPrompt) return {};
  }
  if (named || firstPrompt) {
    state.review = { agent, role, turn, snapshot: await snapshot(root) };
    save(file, state);
    if (firstPrompt) {
      return { hookSpecificOutput: {
        hookEventName: kind,
        additionalContext: 'Act as the read-only reviewer defined in .codex/agents/reviewer.toml. Follow its output contract.',
      } };
    }
  }
  const review = state.review;
  if (kind === 'SubagentStop' && review?.agent === agent &&
      review.role === role && review.turn === turn) {
    review.approved = passed(event.last_assistant_message) && review.snapshot === await snapshot(root);
    save(file, state);
  }
  return {};
}

async function handle(event) {
  const { hook_event_name: kind, turn_id: turn } = event;
  if (!turn) throw new Error('Missing turn ID');
  const { root, metadata } = worktree(event.cwd);
  const file = sessionFile(metadata, event.session_id);
  const state = load(file);
  if (kind === 'UserPromptSubmit' && !event.agent_id && !event.agent_type) {
    // Steering within the same turn must never reset the original baseline.
    if (state?.turn !== turn) save(file, { turn, baseline: await snapshot(root) });
    return {};
  }
  if (kind === 'Stop') return stop(event, state, await snapshot(root));
  if (!state || !event.agent_id) return {};
  return reviewEvent(event, file, state, root);
}

async function main() {
  let event;
  try {
    event = JSON.parse(readFileSync(0, 'utf8').replace(/^\uFEFF/, ''));
    return await handle(event);
  } catch (error) {
    const reason = 'Validation hook failed: ' + error.message;
    if (event?.hook_event_name === 'Stop' || !event) return requestReview(event ?? {}, reason);
    return { systemMessage: reason };
  }
}

main().then(output => console.log(JSON.stringify(output)));
