---
name: testing
description: Assess whether software changes need new regression coverage, choose a test level, or implement justified tests. Use for test design and review of test value.
---

# Testing

Protect observable behavior with the smallest set of tests that could catch a real mistake. If asked only for an assessment, return the decision without editing.

## Decide before adding a case

1. Name the regression in terms of a caller or user. State what would change if the implementation were wrong.
2. Check existing coverage, including higher-level cases. Confirm the relevant assertions actually execute. Identify whether the current tests would notice that regression.
3. Choose one outcome. Keep sufficient coverage unchanged, strengthen a related case, add a distinct case, or cover the behavior at integration. For deferred coverage, name the exact scenario and owner and verify it before completion.

Choose the cheapest level that can expose the failure. A pure rule may need a unit test, a dependency constraint an architecture test, persistence a real provider, a shared contract an integration test, and an interaction a browser or device. Several pieces may be protected by one scenario. Reject cases justified only by counts or coverage percentages.

## When a test is warranted

For test-first work, follow [cem-tdd](../cem-tdd/SKILL.md) one behavior at a time.

Use the project's harness and exercise the public behavior. Control only the dependencies necessary for a repeatable result. Keep independent business failures distinguishable. For a regression, show the original failing path and the passing fix when feasible. Report the evidence and any limits on reproducing the original failure.
