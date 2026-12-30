---
name: debug
description: Test one explanation for a reproducible failure with runtime evidence and temporary instrumentation. Return findings without implementing a fix.
---

# Debug one hypothesis

Give the person deciding what to fix evidence that distinguishes one explanation from its alternatives. A direct request ends with the experiment report. An assigned investigator goes straight to the experiment and never delegates.

## Assign the experiment

The supervisor states the hypothesis and the observation that would support or contradict it. For a direct request, derive these from the reported failure and the affected code. Keep simple inspections local. For a runtime experiment, spawn a fresh worker with `fork_turns="none"` and `reasoning_effort="high"`, even when the supervisor could run it directly.

Send only the requested workflow, this skill's location, applicable project instructions, hypothesis ID and prediction, relevant prior observations, reproduction steps, target revision and environment, permitted files and actions, and cleanup boundaries. Keep raw logs and unrelated history out of the handoff. If delegation is unavailable, report that and perform the same bounded check locally with filtered output.

## Run the experiment

1. [Prepare the environment](../verify/SKILL.md#prepare-the-environment) within the assignment. Identify the code where the prediction becomes observable. Trace one input across that boundary and identify the expected output or state transition. If the assignment would require more access, stop and report the gap.
2. Prefer existing traces, breakpoints or listeners. If needed and authorized, check existing edits and add temporary, identifiable probes only at the relevant inputs, decisions and outputs. Capture the minimum safe values and a correlation ID. Keep changes diagnostic only.
3. [Exercise the affected surface](../verify/SKILL.md#exercise-the-relevant-surface) under the reported conditions. Filter output at the source by run, time or ID. Compare the prediction with the first observed divergence. For intermittent failures, repeat controlled runs and count failures. A missing event means little until the probe is known to work.
4. Even on failure, stop listeners you started, remove only your probes and clean up your test data. Check the diff against the starting state. Preserve concurrent edits and flag anything you cannot safely restore. Never commit, implement a fix or pursue another hypothesis.

## Return a compact report

- **Hypothesis and verdict.** Give the ID and one of supported, rejected, inconclusive or blocked. Distinguish a failure to reproduce from evidence against the hypothesis.
- **Experiment and evidence.** Give the target, action, predicted and observed results, counts where relevant, and precise code or trace references. Keep raw output local. Exclude credentials and personal data.
- **Remaining uncertainty.** Identify conflicting observations, any new lead and the next check that would distinguish alternatives.
- **Cleanup.** State what was removed and any remaining changes or side effects.

The supervisor checks decisive evidence against its source and resolves contradictions before relying on the result. A supported prediction alone does not prove causation.
