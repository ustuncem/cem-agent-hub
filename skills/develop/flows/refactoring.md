# Refactoring

Make a specific maintenance task easier while preserving externally visible behavior.

1. Identify what is difficult today and the callers that depend on it. Capture current behavior before moving code using relevant existing tests, a characterization case or replayable inputs and outputs. Include failure behavior and side effects.
2. Use [architect](../../architect/SKILL.md) to compare the simplest local change with the proposed structure. Get explicit approval before generalizing existing code or migrating consumers. Separate newly discovered behavior changes from this refactor.
3. Follow [the shared delivery steps](../SKILL.md#deliver-each-change). Replay the baseline after each move. Check callers, configuration and indirect references. Finish with evidence of equivalent behavior and a concrete explanation of the responsibility or complexity removed.
