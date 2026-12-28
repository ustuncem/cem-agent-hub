---
name: typescript-wizard
description: Check TypeScript and TSX changes for lost type safety, unsafe boundary assumptions and mismatches with the project's compiler settings.
---

# TypeScript code quality

Check the types callers actually see under the affected package's compiler settings.

- Trace external input from `unknown` to a validated value. Check that type predicates reject invalid samples and that assertions, non-null operators and `any` cannot hide missing data.
- Look for combinations of optional fields that permit impossible states. When variants have distinct requirements, check that consumers narrow them and handle each supported case.
- Check uses of dictionary lookups, array indexing and optional properties against actual absence at runtime. Preserve the distinction between a missing field and an explicit empty value where it affects the contract.
- Inspect changes to exported types through their consumers. Confirm the affected files participate in the project's type check. Flag silenced diagnostics, weakened settings and generated declarations edited by hand.
