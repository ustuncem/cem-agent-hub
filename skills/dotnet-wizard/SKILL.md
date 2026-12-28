---
name: dotnet-wizard
description: Check generated C# code, .NET tests and project settings for recurring compatibility, correctness and diagnostic issues in .NET projects.
---

# .NET code quality

Keep the change compatible with every project that consumes it. Use the same constraints to choose an implementation and to review it.

## Establish the project constraints

Read the affected projects and imports, applicable `global.json`, `Directory.Build.*`, `Directory.Packages.props` and `.editorconfig`. Check the effective SDK, target frameworks, C# version, nullable settings and package versions for each affected target. Preserve shared build and NuGet configuration unless the task requires changing it.

## Check the C# changes

- Prefer modern C# idioms when they simplify the code and work on every affected target. Avoid upgrading the language or framework for convenience. Preserve public contracts, including how callers handle missing values and errors.
- Model legitimate absence with nullable types. Validate input at the boundary. Use the null-forgiving operator (`!`) only when you can explain what guarantees a value is present.
- Await asynchronous I/O directly. Look for blocking calls such as `.Result` and `.Wait()` and forward the caller's `CancellationToken` to operations that should stop with it.
- Check when a LINQ query executes. Repeated enumeration can repeat work or side effects. Materialize once when a stable snapshot is needed and avoid unnecessary allocations when a single pass suffices.

Investigate methods over 30 lines, files over 150 lines, nesting deeper than three levels, more than five parameters or cyclomatic complexity over ten. Treat these as review prompts. Identify a responsibility to extract, a simpler expression or a reason to keep the code together. Avoid mechanical splits.

## Check failure evidence

Reproduce the failure with the same project, target framework and configuration. Separate restore, compilation, test discovery and assertion failures. When local and CI results differ, compare the selected SDK, evaluated project settings, runner and filters before changing code or expectations.

## Verify the change

Use the repository's documented commands and CI configuration. Record the commands, targets, relevant diagnostics, test totals and any unverified targets. During independent review, check this evidence against the changed code.

- Build the affected targets with the repository's analyzer settings. Confirm analyzers ran in the chosen configuration. Check compiler, nullable and .NET analyzer diagnostics. Fix warnings at their source and justify any necessary, narrowly scoped suppression.
- Check formatting and style with the repository command or, where supported, `dotnet format <project-or-solution> --verify-no-changes`.
- Check configured Sonar analyzers and the Sonar quality gate for the reviewed revision where applicable. A local build cannot establish a remote gate result. Distinguish absent tooling, unavailable results and failed checks. Never weaken rules, add suppressions to hide defects or publish a scan without authorization.
- Use the containing project's runner and filters. Verify the changed binaries were built for the selected target and configuration before reusing outputs. Confirm the intended cases executed. A zero-match or all-skipped run leaves coverage unverified.
