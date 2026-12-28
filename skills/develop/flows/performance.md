# Performance

Improve the user's measured bottleneck while preserving correctness.

1. Define the metric, units, workload, relevant operating conditions and target or decision criterion. Record a reproducible baseline before editing. Distinguish warm-up, steady state, input size, caching and measurement noise where relevant.
2. Profile the workload. Use [investigate](../../investigate/SKILL.md) to connect the observed cost to a specific cause. Test one hypothesis at a time, starting with unnecessary work. Keep unrelated changes out of the comparison.
3. Use [the shared delivery steps](../SKILL.md#deliver-each-change). Repeat the same workload and correctness checks on the final revision. Report baseline, result, change, variability and any trade-offs. Investigate regressions. Treat inconclusive measurements as unverified and avoid claiming a win.
