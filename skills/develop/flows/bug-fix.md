# Bug fix

Restore the affected user's journey and show what caused the failure. One supervisor keeps the reproduction, evidence and decisions across experiments and projects.

During an active incident, an authorized, reversible containment measure can precede diagnosis. Verify its effect and continue investigating. Report containment separately from a confirmed fix.

## Reproduce the failure

Use [investigate](../../investigate/SKILL.md) for read-only discovery. Establish who did what, the expected contract, the observed failure and the path from entry point to source of truth. Reduce the report to the smallest scenario that still fails.

[Prepare the environment](../../verify/SKILL.md#prepare-the-environment) and reproduce before editing. Record the revision, configuration, starting data, action and actual result. For intermittent failures, capture the triggering conditions and failure count across controlled runs. If the failure will not reproduce, check the environment, ask for the missing input or trace and retry when new evidence arrives.

When reproduction or final verification produces extensive output, delegate that task to a fresh agent with `reasoning_effort="high"` and `fork_turns="none"`. Supply the requested workflow, instructions, verification skill location, scenario, target and permitted actions. Request only results, evidence references and cleanup status. If delegation is unavailable, filter locally and report the limitation.

## Test competing explanations

1. Rank plausible causes by likelihood and explain the ordering from evidence. Keep a compact working table with an ID, hypothesis, priority, predicted observation, status and evidence reference for each candidate. Keep raw logs out of the supervisor's context.
2. Choose the highest-ranked open hypothesis and locate the code where its prediction can be distinguished from alternatives. Use [debug](../../debug/SKILL.md) for one bounded experiment. Run experiments sequentially unless independent checks have isolated code, runtime and data or only read existing evidence.
3. Check the evidence and verify cleanup even if the investigator stopped early. Resolve leftover probes or changes before reusing the environment. Update the table, retain rejected causes with reasons, add new leads and rerank. For an inconclusive result, change the observation or conditions before retrying. Keep blocked checks open.
4. Repeat until the evidence explains how the first incorrect state produced the reported failure. If candidates run out, revisit the reproduction, assumptions and adjacent boundaries. Tell the user what was ruled out, ask for the specific observation that would reopen the search and retry with the new evidence. Leave the cause unconfirmed while blocked. Avoid speculative patches.

## Restore behavior and prevent recurrence

Use [the shared delivery steps](../SKILL.md#deliver-each-change) for every correction. Patch a local defect in one piece. For a widespread failure, stabilize the affected path first, then check which other modules share the cause. Plan and verify the broader correction in stages within the approved scope. Identify remaining exposure and follow-up work.

At coverage selection, preserve the reproduction as a permanent regression case. Reuse an existing failing test. Otherwise strengthen or add a case in the project's API or UI end-to-end suite when applicable. Confirm the case catches the original failure before patching when feasible. If automation is impractical, explain the gap and retain repeatable steps.

At acceptance, confirm temporary instrumentation is gone. [Replay the journey end to end](../../verify/SKILL.md#exercise-the-relevant-surface) on the integrated revision under the original conditions, plus a relevant unaffected case. Verify the original input reached the corrected boundary. For example, show that two checkout attempts produce one invoice. Compare failure counts for intermittent bugs. Reopen diagnosis if the failure persists. Report the cause, before and after evidence, regression coverage and any unverified outcomes.
