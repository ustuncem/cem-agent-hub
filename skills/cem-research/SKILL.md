---
name: cem-research
description: Delegate focused questions about local code, project documents or external technical sources during a complex investigation. Return cited evidence to the supervisor.
---

# Research a question

Give the supervisor evidence for a specific decision. Keep discovery read-only. The supervisor owns the decision and any questions for the user.

## Dispatch only the research needed

Identify the open question, the decision it affects and what would disprove the current assumption. Choose the relevant sources.

- **Local.** Trace the affected code, callers, tests, project instructions, design records and history. Cite paths and symbols or revisions. Distinguish observed behavior from intended behavior.
- **Web.** Check primary sources such as official documentation, specifications and upstream implementations for the applicable version. Cite the supporting URLs. Keep private code, identifiers and data out of queries. Honor offline requests and report any claims that remain unverified.

For each needed source type, the supervisor starts a read-only subagent with a fresh context (`fork_turns="none"`) and `reasoning_effort="high"`. Supply the question, scope, known constraints, relevant instructions and source restrictions. Run independent questions in parallel. If the web question depends on a local version or provider, establish that fact first. Continue unaffected work while waiting.

Researchers return findings directly. They never edit files, delegate again or make external changes. If delegation is unavailable, the supervisor performs the same checks directly and reports the limitation.

## Evaluate the evidence

Each researcher links claims to sources and reports constraints, conflicting evidence, alternatives with trade-offs and remaining uncertainty. State which question each gap leaves open.

Before relying on the result, the supervisor reconciles findings with the actual project and checks any disagreement against the source that owns the behavior. Explain what changed the recommendation. Save notes only when the user requests them or an authorized change needs a lasting decision record.
