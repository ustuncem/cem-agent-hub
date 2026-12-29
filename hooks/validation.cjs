const { createHash, randomUUID } = require('node:crypto');
const { mkdirSync, readFileSync, renameSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const { isDeepStrictEqual } = require('node:util');
const { worktree, snapshot, requiresReview } = require('./worktree.cjs');

const stages = ['structure', 'code', 'existingTests', 'changedTests'];

function passed(message, reviewId) {
  try {
    const review = JSON.parse(message);
    if (reviewId && review.reviewId !== reviewId) return false;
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
    reason: reason + ' Follow the validate-implementation skill. ' +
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

function stop(event, state, root, current) {
  if (!state || state.turn !== event.turn_id) {
    return requestReview(event, 'Missing task baseline. Check UserPromptSubmit hook trust.');
  }
  if (state.review?.approved && isDeepStrictEqual(state.review.snapshot, current)) return {};
  if (!requiresReview(root, state.baseline, current)) return {};
  return requestReview(event, 'The current changes lack a passing independent review.');
}

async function reviewEvent(event, file, state, root) {
  const { hook_event_name: kind, agent_type: role, agent_id: agent, turn_id: turn } = event;
  // Codex can deliver a delegated task without a child UserPromptSubmit.
  if (kind === 'SubagentStart' && ['default', 'reviewer'].includes(role)) {
    const reviewId = role === 'default' ? randomUUID() : undefined;
    state.review = { agent, role, turn, reviewId, snapshot: await snapshot(root) };
    save(file, state);
    if (!reviewId) return {};
    return { hookSpecificOutput: {
      hookEventName: kind,
      additionalContext: 'Only if your assignment begins with "Independent final review", ' +
        'follow .codex/agents/reviewer.toml read-only and include "reviewId":"' + reviewId + '" in the verdict.',
    } };
  }
  const review = state.review;
  if (kind === 'SubagentStop' && review?.agent === agent &&
      review.role === role && review.turn === turn) {
    review.approved = passed(event.last_assistant_message, review.reviewId) &&
      isDeepStrictEqual(review.snapshot, await snapshot(root));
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
  if (kind === 'Stop') return stop(event, state, root, await snapshot(root));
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
