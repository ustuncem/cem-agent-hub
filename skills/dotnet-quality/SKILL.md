---
name: dotnet-quality
description: Check C# structure, language features, analyzers, formatting and test execution during .NET implementation review.
---

# Review .NET changes

Verify that the changed code meets the consuming project's standards. Use its documented commands and CI configuration. Give the reviewer the commands, targets, relevant diagnostics and test totals.

## Structure

Investigate methods over 30 lines, files over 150 lines, nesting deeper than three levels, more than five parameters or cyclomatic complexity over ten. Treat these as review prompts. Identify a responsibility to extract, a simpler expression or a reason to keep the code together. Avoid mechanical splits.

## Code quality

- Inspect the project, applicable `global.json`, `Directory.Build.*`, `Directory.Packages.props` and `.editorconfig`. Check the effective settings for each affected target. Look for simpler supported C# idioms, unnecessary allocations, blocking async calls and lost cancellation. Avoid language or framework upgrades for convenience.
- Build the affected targets with the repository's analyzer settings. Verify compiler, nullable and .NET analyzer diagnostics. Confirm analyzers ran in the chosen configuration. Check formatting and style with the repository command or, where supported, `dotnet format <project-or-solution> --verify-no-changes`.
- Check configured Sonar analyzers and the Sonar quality gate for the reviewed revision where applicable. A local build cannot establish a remote gate result. Distinguish absent tooling, unavailable results and failed checks. Never weaken rules, add suppressions to hide defects or publish a scan without authorization.

## Test evidence

Use the containing project's runner and filters. Verify the changed binaries were built before reusing outputs. Check that the intended cases actually executed. A zero-match or all-skipped run leaves coverage unverified. Distinguish restore, compilation, discovery and assertion failures.
