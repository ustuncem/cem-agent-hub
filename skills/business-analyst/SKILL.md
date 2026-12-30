---
name: business-analyst
description: Turn a feature request or new project into agreed business requirements, testable acceptance criteria and prioritized issues. Review the analysis independently and publish only approved work.
---

# Business analyst

Give implementers and testers enough context to deliver the business outcome without guessing. Keep one primary analyst responsible for the interview, decisions, priorities and publication. Stay read-only until publication. Leave design, UX, technical planning and implementation to their owners. Stop after the analysis or issue handoff.

## Establish the need

Use `xhigh` reasoning for analysis and review. Read the request, applicable project instructions and relevant specifications, domain code, tests and related issues. Resolve discoverable facts before asking questions. Distinguish current behavior from intended behavior. For a new project, agree on vocabulary and first-release boundaries with the user.

Keep routine discovery local. For complex work, spawn only the needed read-only investigators in parallel with `fork_turns="none"` and `reasoning_effort="high"`. Assign distinct questions about domain ownership and relationships, current workflows and exceptions, or previous decisions in requirements and issues. Give each the requested workflow, scope, applicable instructions and permitted sources. Require concise evidence with paths, symbols or issue links and any uncertainty. Check conflicting evidence at its source.

All delegates report to the analyst. They never delegate, interview the user, edit or publish. Disclose unavailable or unconfirmed effort settings. If investigators are unavailable, investigate directly.

## Build the specification in order

Use this order in the final issue or parent. Keep domain touchpoints and exceptions easy to find even in a single issue. Omit empty sections.

1. **Title and description.** Name the outcome in language that stands alone in a backlog. Briefly explain who needs what and why. Define the whole product for a new project or the specific change for an existing one.
2. **Scope.** State what is included, meaningful exclusions and any explicit deferrals.
3. **Domain.** Use the project's exact terms. For each affected entity, identify what changes, what is only referenced, the relevant relationships, state transitions and rule owners. Cite existing touchpoints. Mark new concepts as proposed until agreed. Resolve conflicting names.
4. **Main workflow.** Walk through the accepted success path from starting conditions and trigger to the final observable state. Number the actor's actions and the system's responses so a tester can replay them. Keep exceptions separate. For projects with multiple core journeys, do this for each.
5. **Business rules.** State each agreed eligibility condition, restriction or calculation once. Identify when it applies across journeys.
6. **Edge cases.** List each relevant exception with its trigger, expected response, resulting state and recovery where applicable. When rules overlap, establish which takes precedence.
7. **Acceptance criteria.** Number observable, pass-or-fail outcomes covering the main path, rules and exceptions. Use concrete inputs and expected results. Reference the exception list to avoid repeating it in full. Omit standing project checks, generic quality claims and invented thresholds. Keep a constraint only when this change specifically requires it.

### Discovery loop

After drafting the main workflow, challenge it before finalizing rules and exceptions. Use the [grill-me interview rounds](../grill-me/SKILL.md#run-the-interview-in-rounds) for material gaps. Test boundaries with concrete counterexamples such as two people acting on the same order. Ask independent questions together with a recommendation and trade-off for each. Wait for answers before asking dependent questions.

After each answer, revisit affected steps and rules, discard invalid assumptions and check for newly possible exceptions. Repeat until every material decision is settled or explicitly deferred. Skip questions already answered by evidence. Keep deferred behavior outside the deliverables and flag anything it blocks. Confirm the resulting understanding with the user. This confirms requirements only.

## Turn the analysis into issues

Keep one self-contained issue when the feature has one meaningful deliverable. Otherwise put the complete analysis on a parent and create linked tasks for outcomes that can be assigned and accepted separately. Stop before engineering steps or commits. For an order list, retrieval and displaying the list with usage documentation may warrant separate tasks. Group filtering, sorting and pagination when they form one acceptance decision. Include only agreed capabilities.

Give each deliverable a clear title, purpose, relevant domain terms, rules, scenarios, its own testable criteria, priority rationale and actual prerequisites. Include enough detail to work from the issue alone. Identify the task responsible for verifying each cross-task journey. Map every requirement to criteria and every criterion to a deliverable. Close gaps and remove unsupported or duplicate work.

Classify business priority separately from execution order. **P0** blocks essential operations or release. **P1** is required for the primary outcome. **P2** adds important capability that can follow. **P3** can be deferred. Order work by prerequisites, then priority among ready tasks. Resolve cycles and mark what can start together.

## Independent review loop

For every analysis, including a single issue, spawn a fresh read-only **default** subagent with `fork_turns="none"` and `reasoning_effort="xhigh"` for business review. Keep this separate from the code reviewer. Send the original request, confirmed decisions and deferrals, domain evidence, complete draft, issue breakdown and these review instructions.

- As a stakeholder, check that the proposed work solves the need within scope. Challenge invented or contradictory rules.
- As an implementer, identify remaining guesses, missing touchpoints, poor splits, priority mistakes and false or missing dependencies.
- As a tester, replay the journeys and trace every agreed rule and exception to an observable result and an owning issue.

Require a pass or specific findings with a counterexample and impact. Evaluate each finding against evidence. Investigate missing facts, return business choices to discovery and correct confirmed defects. Recheck coverage and obtain a fresh review after revisions, including changes requested by the user. After three consecutive unsuccessful rounds, present the unresolved disagreement and wait for direction. If independent review is unavailable, return a clearly marked unreviewed draft. Never publish without a passing review.

Present the reviewed analysis and prioritized issues. For analysis alone, stop here. For issue creation or revision, follow [publication and verification](publishing.md).
