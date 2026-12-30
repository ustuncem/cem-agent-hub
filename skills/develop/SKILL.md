---
name: develop
description: Coordinate software work from a goal. Route features, bug fixes, refactoring, performance improvements and read-only investigations across project boundaries.
---

# Develop

Start with who needs what and how to recognize success. The primary agent coordinates one outcome across all affected projects. A request for a plan, explanation or review stays read-only unless the user asks for changes.

## Select the flow

For ordinary documentation alone, follow the documentation-only rule in the engineering defaults and skip the implementation flows below.

Read the linked document for the requested outcome. Resolve all links relative to the containing file. Follow the flow's preparation before entering the shared implementation steps below.

| Intent | Flow |
| --- | --- |
| Add or deliberately change behavior | [Feature](flows/feature.md) |
| Restore expected behavior | [Bug fix](flows/bug-fix.md) |
| Preserve behavior while changing structure | [Refactoring](flows/refactoring.md) |
| Improve a measured cost | [Performance](flows/performance.md) |
| Explain, diagnose or assess without changing anything | [Investigation](flows/investigation.md) |

Choose by desired result. “Why is this slow?” is an investigation. “Reduce latency” is performance work. Separate mixed requests when they require different evidence. Clarify a material ambiguity before committing to the wrong behavior.

Read the engineering defaults and each affected project's instructions, including nested profiles, before making decisions. For each relevant wizard named by a profile, read `../<wizard-name>/SKILL.md` relative to this file and apply its checks to the corresponding code. Report missing guidance. Use [investigate](../investigate/SKILL.md) for discovery across flows. Preserve approval boundaries when delegating. Resolve questions and approvals through the primary agent.

## Reasoning effort

Choose effort by responsibility across all flows, including read-only investigations. Classify each piece separately. A routine change follows a proven pattern with clear behavior and limited risk. Treat unfamiliar, tightly coupled or high-risk work as complex, even when the diff is small.

| Responsibility | Reasoning effort |
| --- | --- |
| Investigate requirements, diagnose failures, run experiments and verify integrated behavior | `high` |
| Generate, rank and reassess hypotheses and confirm the cause in the bug-fix flow | `xhigh` |
| Assess impact, design architecture and contracts, decompose or replan work | `xhigh` |
| Decide whether to generalize code or migrate callers, subject to user approval | `xhigh` |
| Decide whether a test is needed and what it should cover | `xhigh` |
| Implement code or tests | `medium` for routine work, `high` for complex work |
| Review each piece, including its tests | `high` for routine work, `xhigh` for complex work |

For delegated steps in the table, set `reasoning_effort` explicitly at spawn. Use a fresh context (`fork_turns="none"`) and supply the relevant evidence and instructions. A supervisor already running at or above the required level can handle a step directly unless the skill requires delegation. Otherwise delegate it at the required level. Report any effort the runtime cannot provide or confirm.

If risk increases or a worker encounters a decision outside its assignment, return that part to the supervisor for reassessment. Keep the independent final review separate. Use the `reviewer` profile's configured effort even for its default-agent fallback.

## Deliver each change

These steps apply only to authorized implementation. Keep one supervisor responsible for decisions, the dependency graph and integration.

1. **Settle the design.** Consider reach, risk, uncertainty, coupling and effort. For a local change following a proven pattern, cite the example and proceed as one piece. For larger changes, new conventions or work crossing boundaries, use [architect](../architect/SKILL.md) to trace the complete use case. Reuse a design already checked during preparation.
2. **Plan the work.** For larger changes, use [decompose](../decompose/SKILL.md) once responsibilities and contracts are clear. Show the plan and resolve required approvals before assigning affected work.
3. **Decide coverage before implementation.** For each ready piece, the supervisor uses [testing](../testing/SKILL.md) to identify the regression, choose the check and decide whether to work test-first. Record the reason and assign an owner to any scenario deferred to integration.
4. **Assign ownership.** Use [implement-slice](../implement-slice/SKILL.md) for each piece. For large changes, launch worker subagents in parallel for all ready, independent pieces up to available capacity. Give each the relevant design trace (precedent, rule owners, contracts and agreed departures), scenario, coverage decision, owned code and test paths, applicable instructions, exclusions, check and skill locations. Isolate overlapping writes or serialize them. In a shared checkout the supervisor alone stages and commits. If delegation is unavailable, keep the same boundaries and report the limitation.
5. **Review immediately.** Before committing each piece or releasing dependents, have the supervisor or a separate read-only agent inspect the code and test diff, coverage decision and focused results. For a directly implemented piece, request a separate read-only check when available. Check scope, quality, reuse and the applicable wizards.
   - Compare the implementation with the chosen precedent and design using the diff, immediate callers and dependencies, without rerunning tests. Verify that the intended owner actually makes each decision and that dependencies follow project boundaries. Consider one more case to spot hidden coupling or unnecessary abstractions.
   - Return defects for correction and revisit coverage if new risks emerge. After edits, rerun affected checks and review the corrected piece. For structural problems, revisit the design and dependency graph. Pause only affected work.
6. **Commit each verified piece in dependency order.** Start newly ready work immediately.
7. **Accept the result.** Integrate all pieces and resolve deferred coverage. Use [verify](../verify/SKILL.md) against the flow's original expectations. Investigate failures and repeat the affected steps. Report required checks that cannot run as incomplete.

After the last commit and all workers finish, run [validate-implementation](../validate-implementation/SKILL.md) on the entire change. Give the fresh reviewer the original scenarios, design trace, decisions and actual results. Incremental checks never authorize completion. After corrections, renew affected evidence and final review.
