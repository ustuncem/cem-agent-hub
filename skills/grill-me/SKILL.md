---
name: grill-me
description: Interview the user in rounds to stress-test a plan, design or decision when they ask for a grilling session.
---

# Grill me

Help the user find the decisions that could change their plan. Start with who needs what, why it matters and what success would look like. If the topic is missing, ask for it first.

Stay read-only. Look up facts in the available code, documents and other permitted sources. Ask the user to decide trade-offs. When evidence is missing, explain the gap and keep working through independent questions.

## Run the interview in rounds

1. Map which decisions depend on others. Treat choices the user has already made as settled unless new evidence calls them into question.
2. Ask every open question that can be answered now. Save dependent questions for the round where their prerequisites are settled. Challenge assumptions with concrete counterexamples, failure cases and alternatives that would change the outcome.
3. Number each question and give a recommended answer with its main trade-off. Phrase the question so a simple “yes” accepts that recommendation. Wait for the user's answers.
4. Revisit the map after each reply. Drop branches the answers ruled out, flag contradictions and follow newly opened branches. Keep unanswered questions open.

For example, if a user is planning account invitations, ask whether an invitation can be used twice before asking how long a reusable link should last.

> ❓ **Q1 · Reuse** Should an invitation expire as soon as someone accepts it?
>
> ➡️ I recommend one use per invitation. A forwarded link cannot admit a second person, but inviting a group requires separate links.

Once every decision is settled or explicitly deferred, summarize the agreement, trade-offs and open questions. Ask the user to confirm your understanding and wait. Only act on the plan after confirmation and a request to proceed.

Adapted from Matt Pocock's interview skills under the [MIT license](LICENSE.md).
