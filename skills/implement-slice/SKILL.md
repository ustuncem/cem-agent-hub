---
name: implement-slice
description: Implement a bounded software change with agreed behavior, ownership and a focused check. Use for a delegated piece or a single small change.
---

# Implement one piece

Deliver one verifiable outcome without disturbing adjacent work. A delegated worker owns only its assigned edits. The primary agent owns integration and final review.

1. Confirm the expected behavior, prerequisites, owned files and check. Read applicable project instructions and quality checks. Inspect existing edits and the cited production example or architecture reference. Search for an implementation that already fits. Before editing, challenge even an assigned contract if it permits contradictory outcomes, conflicts with the precedent or shifts a decision to the wrong owner. Return unresolved design choices to the supervisor for the affected work.
2. Confirm the coverage decision before editing. As the primary agent, use [testing](../testing/SKILL.md) if the decision is missing. As a worker, return missing or invalid decisions to the supervisor before proceeding with the affected behavior.
3. Recheck adjacent edits and preserve other contributors' work. Implement test-first scenarios with [tdd](../tdd/SKILL.md), one behavior at a time. For other scenarios, follow the agreed checks and make the smallest complete change. In a shared checkout leave staging and commits to the supervisor.
4. If the change needs an unapproved decision, a different contract or another owner's files, stop that part and explain the dependency. If responsibilities multiply, surface the reason to reconsider the split. Avoid hiding the problem behind a new wrapper.
5. Run the focused check on the current change. Report what actually ran, the result, changed paths, remaining risks and any potential coverage gap. Include failing and passing observations for test-first cases and identify any deferred checks.

A worker returns to its supervisor after this handoff. When invoked as the primary agent, follow the project's commit and final validation rules.
