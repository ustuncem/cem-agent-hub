---
name: dotnet-wizard
description: Check C# code, ASP.NET Core applications, EF Core data access, .NET tests and build settings for compatibility, correctness and diagnostic issues.
---

# .NET code quality

Keep the change compatible with every project that consumes it. Use the same constraints to choose an implementation and to review it.

## Establish the project constraints

Run `dotnet --version` from the build's working directory. Read the affected projects and imports, applicable `global.json`, `Directory.Build.*`, `Directory.Packages.props` and `.editorconfig`. Check the selected SDK against CI and confirm the target frameworks, C# version, nullable settings and package versions for each affected target.

With MSBuild 17.8 or later, inspect the [evaluated properties](https://learn.microsoft.com/visualstudio/msbuild/evaluate-items-and-properties) for each affected framework and configuration.

```sh
dotnet msbuild <project> -p:TargetFramework=<tfm> -p:Configuration=<configuration> -getProperty:LangVersion,Nullable
```

A newer SDK alone does not establish which language features and APIs are available. Preserve shared build and NuGet configuration unless the task requires changing it.

## Follow the affected behavior

During design, implementation, debugging and review, read each matching reference. Apply its checks within the project's supported versions and contracts. Skip unrelated references.

| When the change affects | Read |
| --- | --- |
| C# code or tests, including library and worker code | [Modern C# coding standards](references/modern-csharp-coding-standards.md) |
| ASP.NET Core hosting, request handling, endpoints or UI | [ASP.NET Core](references/aspnet-core.md) |
| EF Core queries, writes or context lifetime, including behind a repository | [Optimizing EF Core queries](references/optimizing-ef-core-queries.md) |

A C# endpoint that reads through EF Core uses all three. A C# library that processes an in-memory list needs only the C# reference.

Investigate methods over 30 lines, files over 150 lines, nesting deeper than three levels, more than five parameters or cyclomatic complexity over ten. Treat these as review prompts. Identify a responsibility to extract, a simpler expression or a reason to keep the code together. Avoid mechanical splits.

## Check failure evidence

Reproduce the failure with the same project, target framework and configuration. Separate restore, compilation, test discovery and assertion failures. When local and CI results differ, compare the selected SDK, evaluated project settings, runner and filters before changing code or expectations.

## Verify the change

Use the repository's documented commands and CI configuration. Record the commands, targets, relevant diagnostics, test totals and any unverified targets. During independent review, check this evidence against the changed code.

- Build the affected targets with the repository's analyzer settings. Confirm analyzers ran in the chosen configuration. Check compiler, nullable and .NET analyzer diagnostics. Fix warnings at their source and justify any necessary, narrowly scoped suppression.
- Check formatting and style with the repository command or, where supported, `dotnet format <project-or-solution> --verify-no-changes`.
- Check configured Sonar analyzers and the Sonar quality gate for the reviewed revision where applicable. A local build cannot establish a remote gate result. Distinguish absent tooling, unavailable results and failed checks. Never weaken rules, add suppressions to hide defects or publish a scan without authorization.
- Use the containing project's runner and filters. Verify the changed binaries were built for the selected target and configuration before reusing outputs. Confirm the intended cases executed. A zero-match or all-skipped run leaves coverage unverified.
