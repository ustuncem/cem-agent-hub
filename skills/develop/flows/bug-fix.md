# Bug fix

Restore the expected behavior and show why the defect occurred.

1. Use [investigate](../../investigate/SKILL.md) to separate the expected contract from the observed failure. Record a minimal reproduction on the affected version, inputs and configuration before editing.
2. Compare competing causes against runtime evidence. Narrow the first incorrect state with a targeted check or temporary instrumentation. If the failure is intermittent, capture the conditions and use repeated controlled runs. Report an unconfirmed cause honestly and avoid speculative patches.
3. Use [the shared delivery steps](../SKILL.md#deliver-each-change) for the smallest correction supported by the evidence. Remove diagnostic changes that do not belong in the fix. Replay the original reproduction and a relevant unaffected case on the same surface. Show the failing and passing observations and the regression coverage decision.
