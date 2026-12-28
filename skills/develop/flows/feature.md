# Feature

Give the user the requested behavior across every affected project.

1. Use [investigate](../../investigate/SKILL.md) to understand the need, trace the closest feature and challenge assumptions. Map entry points, affected consumers, existing capabilities and what must be added. Resolve business questions with concrete counterexamples.
2. Define observable acceptance scenarios before design. For each, state the actor and starting state, action, expected outcome and side effects. Include relevant denied, repeated and concurrent actions. For complex business behavior, present these scenarios to the user and wait for explicit approval before implementation. Revisit approval if intended behavior changes.
3. Identify the existing architecture and contract owners. For a local addition, follow the established pattern. If the design crosses boundaries, settle the data and failure contracts with [architect](../../architect/SKILL.md) before splitting the work.
4. Follow [the shared delivery steps](../SKILL.md#deliver-each-change). Verify the approved scenarios on the integrated feature, including any handoff between projects. A passing test for each component alone cannot establish the complete journey.
