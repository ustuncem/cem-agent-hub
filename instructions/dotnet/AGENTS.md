# .NET engineering

For backend work, follow [Cem .NET Backend](https://github.com/ustuncem/cem-dotnet-backend) at the revision in the installed `dotnet-wizard/references/backend-architecture.md` guide under `.agents/skills/` or `~/.agents/skills/`. Consult the relevant GitHub files or a matching local checkout. Apply explicit user decisions and approved project exceptions first. An existing deviation alone is not approval to repeat it. Keep unrelated code intact.

Use MediatR command and query contracts, automatic handler and validator discovery, FluentValidation in Application, domain invariants, EF Core writes and Dapper queries. Return success data directly and centralize a consistent HTTP error contract. Obtain approval before departing from these conventions. Run the project's architecture and behavior tests. During independent review, compare each affected responsibility with the template and require passing evidence or a specific approved exception. Report missing checks.

The optional `dotnet-wizard` covers C# code, .NET tests and build configuration during design, implementation, debugging and review.
