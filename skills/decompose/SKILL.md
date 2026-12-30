---
name: decompose
description: Split a large software change into dependency-ordered, independently verifiable pieces and plan safe parallel work. Use again when implementation exposes hidden coupling.
---

# Decompose

Give each implementer one outcome they can prove and the supervisor a way to integrate it safely.

- Start from the agreed scenarios and contract owners. Split by observable responsibility. Keep a tightly coupled change with its callers and tests when splitting would leave an unbuildable or untestable step.
- For each piece, name its outcome, owned files or boundaries, actual prerequisites, check and review question. A stable contract can unblock parallel work before its implementation exists. If two writers could make conflicting decisions about the same rule, failure or transaction, settle ownership first even when their files are disjoint.
- Split again while a piece contains independently verifiable outcomes. Stop when it has one responsibility and further division would require throwaway interfaces, duplicate work or constant coordination.
- Check for cycles, missing prerequisites and overlapping writes, including generated artifacts, migrations and shared fixtures. Resolve cycles by settling the contract first or combining inseparable work. Assign one writer per shared resource.
- Present a dependency graph or compact list in commit order. Mark all pieces ready to start together. Reserve integration of shared outputs for one owner.

If a new dependency, divergent rule or crowded component appears, identify which assumption failed. Revise only the affected pieces and their dependents. Keep prior evidence only where its inputs remain unchanged.
