---
name: validate-implementation
description: Validate a complete implementation, review the evidence independently and repeat after corrections.
---

# Validate the implementation

Give the next maintainer the smallest change that satisfies the request and evidence that it works. The primary agent runs checks and owns fixes. A reviewer inspects the change and its evidence and returns a verdict.

## Review in order

At every stage, verify compliance with the project instructions and engineering standards that apply to each affected area. When changes cross project boundaries, check the shared contracts from both sides.

1. **Structure.** Compare the entire task diff with the original requirements and engineering rules.
   - Independently [check the precedent](../architect/SKILL.md#choose-a-precedent) against the starting revision and applicable guidance. For a changed capability, trace a representative decision from caller to implementation and back. In `structure`, cite the precedent, the symbol that makes the decision and where a likely rule change would be verified. Explain any departure. Request changes for violated constraints or demonstrable maintenance costs. Separate personal preferences.
   - Trace dependencies across affected boundaries. Check their direction, look for cycles and hidden coupling, and verify that each business rule has one owner. Consider whether a simpler design meets the same requirements.
   - Challenge every new file, abstraction and responsibility. Look for misplaced business decisions, dead code, duplicate rules and avoidable nesting. Prefer deletion or reuse. Scrutinize long functions and files. Split at meaningful boundaries and reject extra indirection that only lowers line counts.
2. **Implementation.** Trace each requirement through its callers. Identify a plausible failure even if tests pass. Check naming, error handling and compatibility. Verify the applicable build, formatting, type and analysis results against the changed code. Separate new defects from pre-existing failures. Preserve the strength of checks.
3. **Existing tests.** Run the affected suites and verify which cases executed. Investigate failures. Challenge every changed expectation, removal or skip against the required behavior. For a bug fix, confirm the original failure and the passing result exercise the same path.
4. **Changed tests.** For each addition or edit, name the observable regression that could escape without it. Check existing coverage first. For test-first work, confirm the same case failed for the expected reason and passed after the change. Check the rationale and alternative evidence for any change of approach. Remove redundant cases introduced by the task. Extend an existing test, parameterize equivalent inputs or combine related assertions for one business outcome when failures remain clear. Keep independent behaviors distinct. Reject brittle implementation assertions. Zero new tests is valid when existing coverage suffices.

## Independent decision

Once all workers have finished and the primary agent has completed self-review and the final local commit, follow the engineering defaults to request a fresh independent review. Tell the reviewer that the user-requested workflow includes this skill. Supply the original request, constraints, starting revision, task scope, prior edits to exclude and actual check results. Include untracked files. Wait for its verdict. The reviewer inspects the diff and relevant code independently and challenges the evidence for each stage. It must never edit, commit or spawn another agent.

- **Changes requested.** Assess each finding against the requirement. Fix valid issues throughout the change. Give evidence for disputed findings. Rerun affected checks, commit verified fixes and repeat review with a fresh reviewer. Any later edit or commit requires a new verdict.
- **Pass.** Finish only after a pass for the final state with all required checks satisfied. Report remaining limitations honestly.
- **Blocked.** If a required check or reviewer is unavailable, or repeated passes produce the same unresolved issue with no new evidence, finish independent work and report incomplete validation. State the precise blocker and unchecked behavior. If the Stop hook asks again, start the reply with `VALIDATION BLOCKED: <specific reason>`. Never label that outcome successful.
