---
name: react-wizard
description: Check React components and hooks for rendering, state, effect and identity bugs during implementation and review.
---

# React code quality

Check a component across mounting, changing input and unmounting.

- Trace each piece of state to its owner. Flag copied props and effects that only synchronize derived values when render-time calculation would preserve the intended behavior.
- Check hook ordering and dependencies. Look for stale closures, subscriptions without cleanup and earlier requests that can overwrite newer results.
- Keep render pure. Check that user actions occur once per intended interaction and that repeated effect setup and cleanup leave external resources consistent.
- Check identity across filtering, insertion and reordering. Keys should preserve the intended item's state. Check rerender costs with evidence before suggesting memoization.
