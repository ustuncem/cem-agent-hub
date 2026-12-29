---
name: cem-tdd
description: Implement an agreed behavior or bug fix test-first. Run one focused regression test before and after the smallest change that satisfies it.
---

# Test-driven development

Give the caller evidence that the test catches the missing behavior. Start with one agreed outcome and the public interface where the caller can observe it. Use [testing](../testing/SKILL.md) to choose coverage if the decision is still open. An assessment alone stays read-only.

## One behavior at a time

1. **Write one case.** Reuse a failing test or extend an existing case when it already exercises the right path. Otherwise add one focused test. Derive the expectation from the scenario, independently of the implementation. Avoid assertions about private calls or mock interactions that the user cannot observe.
2. **Red.** Run the focused case before implementing the behavior. Confirm it executed and failed for the predicted reason. A broken build, missing fixture, skipped case or empty filter proves nothing about the behavior. For a new interface, add only the agreed signature or minimal stub needed to run the case, then rerun it.
3. **Green.** Make the smallest production change that satisfies the scenario. Run the same case again under the same conditions. Keep its expectations intact. Investigate any remaining failure before moving on.
4. **Repeat.** Choose the next uncovered outcome. Keep previous cases passing. Once the piece is green, review the code and tests together, simplify where useful and rerun the affected checks. Keep tests and implementation together in the verified piece.

## When the evidence changes

If the case passes immediately, check whether the behavior already works or the case missed the relevant path. Correct the reproduction or revisit the coverage decision before changing production code. Never manufacture a failure by breaking working code.

If no reliable failure can be demonstrated, report why and return the coverage decision to the supervisor. Use the closest meaningful check or defer the named scenario to integration. An unavailable required check remains unverified. For example, simulating a write conflict can test the application's response but cannot show that the database detects a stale write.

Return the case, command, observed failure, passing rerun and remaining gaps. Distinguish actual failing-before evidence from checks run only after the change.
