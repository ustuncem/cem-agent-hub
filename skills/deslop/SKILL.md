---
name: deslop
description: Assess existing code when the user wants to deslop a specific scope or decide between cleanup and a rewrite. Score its architecture, agree on the desired outcome and hand approved work to develop.
---

# Deslop

Help the maintainer decide what to keep, improve or rebuild before changing working code. Stay read-only through assessment and discussion.

## Assess the requested scope

Name exactly what the user asked to assess. If the boundary is unclear, ask before scoring. Give one score and recommendation for that scope. Assess the whole repository only when requested. For example, when assessing auth, trace a shared dependency only as far as needed to explain its impact on auth. Exclude unrelated problems from the findings, score and proposed work. Ask before expanding scope.

## Run the new graduate test

Choose a routine change in business terms, such as changing when a shipment can be cancelled. Assume a new graduate knows the language and framework and has no project history. For a broad scope, sample representative changes across its major capabilities and interactions.

1. **Predict the route.** Starting with the project structure, names and documentation, predict where to start, who owns the rule, what would change and how to verify it. If you already know the answer, a fresh read-only agent can try the task with just the scope, requirement and applicable instructions. Identify a simulated walkthrough as such.
2. **Check the prediction.** Use [investigate](../investigate/SKILL.md) to trace the actual route through callers, rules, side effects and tests, including failure paths. Separate confirmed requirements from behavior whose intent is unknown. Could the graduate explain the behavior and verify the change without learning unrelated features? Would the same conventions guide the next similar change?
3. **Explain the detours.** Use [architect](../architect/SKILL.md) to separate necessary business interactions from avoidable coupling. Look for cycles, hidden dependencies, scattered decisions, competing owners and needless indirection even inside vertical slices. Cite paths where the prediction held or failed and explain the impact. Observed file or token counts can illustrate the effort but never determine the score.

Compare the smallest local improvement with any proposed redesign. Similar code alone does not justify sharing a rule. Investigate deeper only where it could change the assessment. Disclose gaps in coverage.

## Present the score before asking for goals

Rate each dimension from 1 (catastrophic) to 10 (no identified weaknesses) in whole numbers. Give concrete evidence for each rating. If evidence is too thin to support a score, explain what is missing and resolve that gap first.

| Dimension | Weight | What to check |
| --- | --- | --- |
| Architecture and boundaries | 30% | Discoverability, dependency direction and isolation in the new graduate test |
| Domain design | 25% | Ownership of business rules and invariants |
| Changeability | 20% | Reach and risk of a typical change |
| Reuse and simplicity | 15% | Duplicated decisions and unnecessary abstractions |
| Implementation quality | 10% | Readability, conventions and error handling |

Base the **architecture and boundaries** rating on the demonstrated cost of a typical change within scope. Judge actual dependencies and ownership. A folder layout alone proves little.

| Rating | Evidence from the new graduate test |
| --- | --- |
| 9–10 | The route is clear and consistent. Reserve 10 for cohesive capabilities with obvious owners, predictable effects and straightforward verification without learning unrelated features. |
| 7–8 | A few detours reveal the owner, and changes stay local. |
| 5–6 | Scattered logic or inconsistent conventions demand substantial tracing, but the change can still be isolated. |
| 3–4 | Tight coupling routinely forces a local rule change through unrelated features or multiple competing owners. |
| 1–2 | Entangled responsibilities and hidden effects leave no reliable boundary for changing or verifying the rule safely. |

Show the weighted calculation and report one final score out of 10. **Use the lower of the exact weighted sum and the architecture rating.** For example, a weighted sum of 5.65 with architecture at 4 gives 4/10. Use the final score for every decision below.

Recommend leaving sound code alone at 9 or above, targeted cleanup from 7 to below 9, and incremental redesign from 5 to below 7.

**Below 5**, strongly encourage the user to consider rewriting the requested scope. Below 3, favor rebuilding from verified requirements. Compare the cost of incremental repair with replacement risks, including undocumented behavior and compatibility. A low score never authorizes a rewrite.

For an assessment-only request, stop with the findings and recommendation. Otherwise, if the score is below 5, ask the user to choose between repair and replacement and wait for their decision.

## Agree on the outcome

Ask for the user's expectations in both areas, offering recommendations based on the findings. Reuse decisions already supplied.

- **Technical.** Which dependencies, interfaces and constraints must survive? What measurable improvement would justify the work?
- **Architecture and business.** Who should own each rule? Which user outcomes and side effects must stay the same, and which should deliberately change?

Turn the answers into concrete acceptance scenarios. Resolve conflicts between observed and intended behavior before replacing code. Keep decisions and proposed changes within the agreed boundary.

## Hand off to develop

Once the user agrees on the outcome and authorizes implementation, pass the scope, evidence, chosen strategy, constraints, scenarios and outstanding approvals to [develop](../develop/SKILL.md). Let develop select the flow by outcome and follow its approval and verification steps.

Start a rewrite from verified requirements. A rewrite that must preserve behavior still needs the Refactoring flow to capture and replay the original behavior. Use the Feature flow for deliberate changes to behavior.
