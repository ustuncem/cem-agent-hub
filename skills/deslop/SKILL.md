---
name: deslop
description: Assess existing code when the user wants to deslop a specific scope or decide between cleanup and a rewrite. Score its architecture, agree on the desired outcome and hand approved work to develop.
---

# Deslop

Help the maintainer decide what to keep, improve or rebuild before changing working code. Stay read-only through assessment and discussion.

## Assess the requested scope

Name exactly what the user asked to assess. If the boundary is unclear, ask before scoring. Give one score and recommendation for that scope. Assess the whole repository only when requested. For example, when assessing auth, trace a shared dependency only as far as needed to explain its impact on auth. Exclude unrelated problems from the findings, score and proposed work. Ask before expanding scope.

Use [investigate](../investigate/SKILL.md) to recover the rules, observable behavior, failure paths and side effects from specifications, callers, tests and code. Separate confirmed requirements from behavior whose intent is unknown. For a broad scope, cover its major capabilities and their interactions. Disclose any gaps that limit the assessment.

Use [architect](../architect/SKILL.md) to trace a plausible next requirement. Where would the rule change, which callers would have to move together and what could break? Identify what already works. For each anomaly, cite the relevant paths, explain the cost and compare the smallest local improvement with any proposed redesign. Similar code alone does not justify sharing a rule.

## Present the score before asking for goals

Rate each dimension from 1 (catastrophic) to 10 (no identified weaknesses) in whole numbers. Give concrete evidence for each rating. If evidence is too thin to support a score, explain what is missing and resolve that gap first.

| Dimension | Weight | What to check |
| --- | --- | --- |
| Architecture and boundaries | 30% | Responsibilities, dependency direction and isolation |
| Domain design | 25% | Ownership of business rules and invariants |
| Changeability | 20% | Reach and risk of a typical change |
| Reuse and simplicity | 15% | Duplicated decisions and unnecessary abstractions |
| Implementation quality | 10% | Readability, conventions and error handling |

Multiply each rating by its weight and show the exact sum out of 10. Recommend leaving sound code alone at 9 or above, targeted cleanup from 7 to below 9, and incremental redesign from 5 to below 7.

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
