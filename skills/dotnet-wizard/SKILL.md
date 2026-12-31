---
name: dotnet-wizard
description: Guide .NET backend architecture and check C# code, ASP.NET Core applications, EF Core data access, tests and build settings.
---

# .NET code quality

Keep the change compatible with every project that consumes it. Use the same constraints to choose an implementation and to review it.

## Architecture reference

For .NET backends, use the [offline backend architecture](references/backend-architecture.md) and the [pinned Cem .NET Backend solution](../../vendor/ustuncem/README.md). Follow explicit user decisions and approved project exceptions first. Use existing production conventions where compatible. When a precedent conflicts with the template, surface the conflict and resolve it before changing that responsibility. Skip the backend reference for unrelated libraries, tools and UI projects.

For example, a health controller establishes a controller precedent. Test-only routes do not override it, and an empty Application assembly still needs a handler for the first business use case. Use the installed references offline and report any missing guidance.

## Discover backend conventions

Before splitting work, trace one comparable production request from host startup through dispatch, validation, data access and the response. Follow registration extensions into their implementations. For a first feature, trace the proposed path against the offline examples. Check only affected concerns. Reuse the findings across assignments and review, revisiting them when their inputs change.

| Concern | Local evidence to check | Offline example |
| --- | --- | --- |
| HTTP, configuration and DI | Controller or route registration, binding, error translation, settings sections, options validation, assembly markers, service lifetimes and provider choices | [Automatic registration](references/registration-examples.md#automatic-registration) |
| Messaging and events | Sender, command and query contracts, handlers, domain events, publisher and delivery timing | [Messaging](references/registration-examples.md#messaging) |
| Validation | Validator visibility, scanned assemblies, behavior order, async rules and failure mapping | [Validation](references/registration-examples.md#validation) |
| Persistence | Context and model discovery, configuration classes, repositories, unit of work, read projections and transaction scope | [Persistence](references/registration-examples.md#persistence) |

In the design trace, cite local paths and symbols for established choices and the fallback section for each gap. State what is discovered automatically and which registrations need edits. Resolve consequential departures before implementation. During implementation and review, check the actual owners against the design. Use the real host to verify dispatch and failure paths. A successful build alone cannot prove registration.

## Establish the project constraints

Run `dotnet --version` from the build's working directory. Read the affected projects and imports, applicable `global.json`, `Directory.Build.*`, `Directory.Packages.props` and `.editorconfig`. Check the selected SDK against CI and confirm the target frameworks, C# version, nullable settings and package versions for each affected target.

With MSBuild 17.8 or later, inspect the [evaluated properties](https://learn.microsoft.com/visualstudio/msbuild/evaluate-items-and-properties) for each affected framework and configuration.

```sh
dotnet msbuild <project> -p:TargetFramework=<tfm> -p:Configuration=<configuration> -getProperty:LangVersion,Nullable,ProjectAssetsFile -getItem:PackageReference
```

For each relevant package, compare evaluated direct references and central versions with the target's resolved graph in `ProjectAssetsFile` after restore. Check actual production calls and registrations for active use. A central version or transitive dependency alone establishes no convention. Report stale or missing restore evidence. Use compatible APIs and add packages only for a demonstrated need.

A newer SDK alone does not establish which language features and APIs are available. Preserve shared build and NuGet configuration unless the task requires changing it.

## Follow the affected behavior

During design, implementation, debugging and review, read each matching reference and only the supporting sections needed. Project constraints, existing contracts and the hub's approval and verification rules take precedence over upstream defaults.

| When the change affects | Read |
| --- | --- |
| C# code or tests, including library and worker code | [Modern C# coding standards](../../vendor/aaronontheweb/csharp-coding-standards/SKILL.md) |
| ASP.NET Core hosting, request handling, endpoints or UI | [ASP.NET Core](../../vendor/openai/aspnet-core/SKILL.md) |
| EF Core queries, writes or context lifetime, including behind a repository | [Optimizing EF Core queries](../../vendor/dotnet/optimizing-ef-core-queries/SKILL.md) |

A C# endpoint that reads through EF Core uses all three. A C# library that processes an in-memory list needs only the C# reference.

## Apply project constraints to upstream examples

- Choose language features that work on every target. Preserve reference identity for tracked EF entities. Check value objects for invalid default values and ways to bypass validation. Keep the project's error conventions and dependencies.
- Check what guarantees a value is present before accepting `!`. Trace cancellation to the underlying I/O and watch for blocking waits and repeated LINQ enumeration.
- Keep the existing ASP.NET Core app model. Verify dated release assumptions against [Microsoft's documentation](https://learn.microsoft.com/aspnet/core/) for the target framework. Test the actual pipeline, including invalid input and denied access where relevant.
- Check EF Core behavior against the project's provider and version. Preserve ordering, transaction boundaries and retry behavior. Require measurements before claiming a performance improvement.

Investigate methods over 30 lines, files over 150 lines, nesting deeper than three levels, more than five parameters or cyclomatic complexity over ten. Treat these as review prompts. Identify a responsibility to extract, a simpler expression or a reason to keep the code together. Avoid mechanical splits.

## Check failure evidence

Reproduce the failure with the same project, target framework and configuration. Separate restore, compilation, test discovery and assertion failures. When local and CI results differ, compare the selected SDK, evaluated project settings, runner and filters before changing code or expectations.

## Verify the change

Use the repository's documented commands and CI configuration. Record the commands, targets, relevant diagnostics, test totals and any unverified targets. During independent review, check this evidence against the changed code.

- Build the affected targets with the repository's analyzer settings. Confirm analyzers ran in the chosen configuration. Check compiler, nullable and .NET analyzer diagnostics. Fix warnings at their source and justify any necessary, narrowly scoped suppression.
- Check formatting and style with the repository command or, where supported, `dotnet format <project-or-solution> --verify-no-changes`.
- Check configured Sonar analyzers and the Sonar quality gate for the reviewed revision where applicable. A local build cannot establish a remote gate result. Distinguish absent tooling, unavailable results and failed checks. Never weaken rules, add suppressions to hide defects or publish a scan without authorization.
- Use the containing project's runner and filters. Verify the changed binaries were built for the selected target and configuration before reusing outputs. Confirm the intended cases executed. A zero-match or all-skipped run leaves coverage unverified.
