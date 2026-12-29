---
name: typescript-wizard
description: Check TypeScript and TSX changes for lost type safety, unsafe boundary assumptions and mismatches with the project's compiler settings.
---

# TypeScript code quality

Check that callers can use the change safely on every supported target. Apply the same checks during design, implementation, debugging and review.

## Establish the project constraints

For each affected package, check its scripts, lockfile and CI. Run `tsc --version` through the package's local toolchain. Follow `extends` and project references to the configs for the changed code and tests. Inspect effective options with `tsc -p <config> --showConfig` where supported.

Match syntax and imports to the supported compiler, runtime, target, module resolution and JSX settings. For example, use `satisfies` only with TypeScript 4.9 or later. Keep the project's toolchain and settings unless the task requires changing them.

## Check the types

Read pstack's [type system guidance](../../vendor/cursor/principle-type-system-discipline/SKILL.md) and [TypeScript best practices](../../vendor/cursor/typescript-best-practices/SKILL.md). For external input, include [boundary validation](../../vendor/cursor/principle-boundary-discipline/SKILL.md). Consult the [examples](../../vendor/cursor/typescript-best-practices/references/patterns.md) as needed.

Use these references for type design, schema-derived types, narrowing and exhaustive handling of variants. Project constraints, existing contracts and the hub's approval and verification rules take precedence. Avoid unrelated changes to APIs, dependencies or logging.

- Try malformed input against changed guards. Check that assertions, `!` and `any` cannot hide missing data.
- Verify what the suggested type actually guarantees. A nonempty tuple guarantees index zero. Other indexes may be absent. A `number` duration can still be negative.
- Check `strictNullChecks`, `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. Trace missing array elements and dictionary keys even if the compiler accepts the lookup. Distinguish omitted fields, explicit `undefined` and empty values where callers rely on the difference.

## Verify the change

Confirm the changed files participate in the check (`tsc -p <config> --listFilesOnly` where supported). Run the project's type check and tests. Check exported types through their consumers. Flag silenced diagnostics, weakened settings and generated declarations edited by hand. Report the compiler version, configs checked and any unverified targets.
