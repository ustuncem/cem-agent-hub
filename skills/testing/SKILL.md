---
name: testing
description: Assess whether software changes need new regression coverage, choose a test level, or implement justified tests. Use for test design and review of test value.
---

# Testing

Protect observable behavior with the smallest set of tests that could catch a real mistake. If asked only for an assessment, return the decision without editing.

## Decide coverage before implementation

1. Name the regression in terms of a caller or user. State what would change if the implementation were wrong.
2. Check existing coverage, including higher-level cases. Confirm the relevant assertions actually execute. Identify whether the current tests would notice that regression.
3. For each scenario, keep sufficient coverage unchanged, strengthen a related case, add a distinct case or cover the behavior at integration. For deferred coverage, name the exact scenario and owner and verify it before completion.

Choose the cheapest level that can expose the failure. A pure rule may need a unit test, a dependency constraint an architecture test, persistence a real provider, a shared contract an integration test, and an interaction a browser or device. Several pieces may be protected by one scenario. Reject cases justified only by counts or coverage percentages.

## Choose how to verify the change

- **Test-first.** Default to [cem-tdd](../cem-tdd/SKILL.md) for new or changed behavior and reproducible defects when a focused case can expose the failure reliably. This includes business rules, validation, authorization and state transitions. Reuse an existing failing test when it already proves the gap. A focused integration test can work just as well as a unit test.
- **Existing behavior.** For refactoring, run existing coverage or capture the current behavior before editing. A characterization test should pass before and after the change.
- **Other checks.** If existing checks suffice or a meaningful failing test is impractical, explain why and choose the closest useful verification. Configuration may need a build, visual styling a browser check and provider-specific failures a real test database. Avoid adding brittle mocks or timing-dependent tests to force a failure.

Return the scenario, chosen check, timing and rationale to the implementer. Keep any required reproduction, baseline and integrated verification from the selected flow.

When writing tests, use the project's harness and exercise public behavior. Control only the dependencies necessary for a repeatable result. Keep independent business failures distinguishable. A request for tests alone leaves production code unchanged.
