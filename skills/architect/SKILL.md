---
name: architect
description: Design or assess software boundaries, contracts, domain rules and reuse options. Use before changes that cross responsibilities or when implementation exposes a design problem.
---

# Architect

Help maintainers place a change where the next business rule will be easiest to understand and verify. A design request alone authorizes analysis and recommendations.

## Choose a precedent

Trace the nearest comparable production capability through its callers and tests. Decide separately for each affected responsibility. A project can have a proven entry point and no example of a use case or persistence. Test fixtures, empty projects and prototypes alone establish no production convention.

Follow explicit user and project decisions, then consistent production practice. For gaps, check the applicable wizard named in the project instructions at `../<wizard-name>/SKILL.md` and follow its architecture reference where it fits the project. Reuse evidence already collected. If sources conflict, explain the trade-off and resolve consequential choices before implementation. Where there is no guidance, favor Clean Architecture with vertical slices and only the boundaries the feature needs.

## Check one complete use case

1. Start with one concrete caller. Trace the input, state transition, result and failure behavior. Name the owner of each invariant, where external data is validated and which side effects can fail separately. Check both sides of each changed contract for contradictory states.
2. Challenge the design with one likely rule change. Where would a maintainer look, which implementation would change and how would they verify it? If changing policy requires understanding unrelated framework or storage details, reconsider the split. Keep necessary atomic operations together.
3. Search for an existing implementation before proposing another. Reuse it unchanged when its business meaning fits. Similar code can encode independently evolving rules. Identify whether callers would have to change together and what simpler local design would work.
4. Apply the approval rules in the engineering defaults before changing contracts or shared implementations. Include the affected callers, compatibility risks and local alternative in the decision. A forecast of future reuse alone cannot justify a shared abstraction.

Return the smallest design that meets the scenarios as a short trace in the plan. Cite the production path or reference section behind each consequential choice, the proposed owners and contracts, justified departures and pending approvals. Reuse this trace across assignments and reviews. For an existing design, identify the first failing assumption and preserve verified work outside its impact.
