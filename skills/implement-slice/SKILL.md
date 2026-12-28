---
name: implement-slice
description: Implement a bounded software change with agreed behavior, ownership and a focused check. Use for a delegated piece or a single small change.
---

# Implement one piece

Deliver one verifiable outcome without disturbing adjacent work. A delegated worker owns only its assigned edits. The primary agent owns integration and final review.

1. Confirm the expected behavior, prerequisites, owned files and check. Read applicable project instructions and quality checks. Inspect existing edits and search for an implementation that already fits.
2. Implement the smallest complete change within the agreed boundaries. Recheck adjacent edits before writing. Preserve other contributors' work. In a shared checkout leave staging and commits to the supervisor.
3. If the change needs an unapproved decision, a different contract or another owner's files, stop that part and explain the dependency. If responsibilities multiply, surface the reason to reconsider the split. Avoid hiding the problem behind a new wrapper.
4. Run the focused check on the current change. Report what actually ran, the result, changed paths, remaining risks and any potential coverage gap. Leave the test necessity decision to the supervising agent when delegated.

A worker returns to its supervisor after this handoff. When invoked as the primary agent, follow the project's commit and final validation rules.
