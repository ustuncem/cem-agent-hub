---
name: investigate
description: Investigate a software requirement, defect or design question. Use for read-only discovery, evidence gathering and identifying unresolved business decisions.
---

# Investigate

Give the person making the decision a model of the problem they can challenge. Stay read-only during discovery. Return findings and open decisions to the caller.

Handle routine lookups directly. For complex work, use [cem-research](../cem-research/SKILL.md) to delegate any needed local investigation, web research or both. Scope the questions before tracing the full behavior. Use the returned evidence to resolve the steps below.

## Reconstruct the behavior

- Identify the actor, trigger, desired outcome and current observable result. Separate requested behavior from assumptions about a solution.
- Read the relevant project instructions and trace one concrete example from its entry point to the source of truth and back. Locate consumers, similar features, existing tests and any checks the project uses to exercise them. Cite the paths.
- Consult history or decision records for intent. Distinguish what the record proves from your inference. For a defect, identify competing explanations and the observation that would distinguish them.
- For unfamiliar problems or external patterns, check primary documentation and comparable implementations against local constraints. Follow the [web source rules](../cem-research/SKILL.md#dispatch-only-the-research-needed) even for direct lookups.

## Challenge the request

Try to break the proposed behavior with concrete counterexamples. Consider who can act, which states permit it, what happens twice or concurrently, and what must remain true after partial failure. Follow the risks that actually apply.

Resolve questions from evidence first. For each remaining decision that changes the outcome, give a specific scenario, the plausible outcomes and a recommendation. Ask in focused rounds until material ambiguity is resolved. Workers send questions to the supervisor.

Return a short account of what is known, the evidence, and what would prove success or disprove the leading explanation. A request for an explanation ends here.
