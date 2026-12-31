# .NET engineering

For backend work, follow the installed Cem .NET Backend template in `.agents/vendor/ustuncem/` at the worktree root or `~/.agents/vendor/ustuncem/` for shared installations. Use its README, source and tests offline. Apply explicit user decisions and approved project exceptions first. An existing deviation alone is not approval to repeat it. Keep unrelated code intact.

Use MediatR command and query contracts, automatic handler and validator discovery, Application FluentValidation, domain invariants, EF Core writes and Dapper queries. Return success data directly and centralize a consistent HTTP error contract. Obtain approval before departing from these conventions. Run the project's architecture and behavior tests. During independent review, compare each affected responsibility with the template and require passing evidence or a specific approved exception. Report missing checks.

The optional `dotnet-wizard` covers C# code, .NET tests and build configuration during design, implementation, debugging and review.
