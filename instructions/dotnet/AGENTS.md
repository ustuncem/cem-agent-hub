# .NET engineering

Keep changes compatible with the projects that consume them. Resolve the SDK, target frameworks, C# version, nullable settings and package versions from the affected projects and their imports. Preserve shared build and NuGet configuration unless the task requires changing it.

- Prefer modern C# features supported by every affected target when they simplify the code. Fix the cause of nullable and analyzer warnings. Preserve public contracts and justify any necessary, narrowly scoped suppression.
- During implementation review, use the `dotnet-quality` skill. Confirm the intended tests ran against the changed binaries and identify any unverified targets.
