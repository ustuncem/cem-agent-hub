# .NET backend architecture

Developers adding a feature should be able to follow a request from HTTP to persistence and back. Use [Cem .NET Backend on GitHub](https://github.com/ustuncem/cem-dotnet-backend/tree/dcd32578f0560b71108854ba0eba70fe8b45a431) as the reviewed reference. Read only the relevant paths below at that revision, on GitHub or in a matching local checkout. Explicit user decisions and approved project exceptions take priority. An existing deviation alone does not justify repeating it.

## Start or extend a backend

For a new service, use the linked source outside the target project. With the .NET 10 SDK, run `dotnet new install .` in the template checkout and verify which installation provides `cem-backend`. Generate into an empty directory with `dotnet new cem-backend -n Inventory -o ../Inventory`, using the project's name. Keep the tests and CI. When replacing Notes, update the domain assembly references in the architecture tests and outbox event discovery. For a nested service, integrate the checks with the repository's root CI.

For an existing service, preserve its layout and public contracts. Apply missing conventions within scope. A health controller establishes the HTTP model and leaves the first business request open. Obtain approval before adopting an exception, changing shared code or migrating callers. Never scaffold over existing files.

## Follow a request

Paths are relative to `src/` in the linked revision.

| Responsibility | Example | What to preserve |
| --- | --- | --- |
| Dispatch | `CemBackend.Api/Controllers/Notes/NotesController.cs` | Bind HTTP input and trusted context. Send `ICommand<T>` and `IQuery<T>` through MediatR `ISender` with cancellation. |
| Registration | `CemBackend.Application/DependencyInjection.cs` | Discover internal handlers and FluentValidation validators automatically. The example runs request logging, validation and query caching in that order. |
| Validation | `CemBackend.Application/Notes/CreateNote/` and `CemBackend.Domain/Notes/NoteTitle.cs` | Validate before handling, including callers outside HTTP. Keep command, validator, internal handler and response together. The domain owns invariants. |
| Writes | `CemBackend.Application/Notes/UpdateNote/UpdateNoteCommandHandler.cs` and `CemBackend.Infrastructure/DependencyInjection.cs` | Specialize `IRepository<T>` for aggregates. EF Core repositories stage writes. The handler commits through `IUnitOfWork` on the same scoped context. Handle concurrent changes explicitly. |
| Events | `CemBackend.Infrastructure/ApplicationDbContext.cs` and `CemBackend.Infrastructure/Outbox/` | Discover `IEntityTypeConfiguration<T>` mappings. The transactional outbox saves events with the write and delivers after commit. Make handlers safe for retries and out-of-order delivery. |
| Reads | `CemBackend.Application/Notes/ListNotes/` and `CemBackend.Application/Notes/GetNoteSummary/` | Use `IDbConnectionFactory` and parameterized Dapper projections with cancellation. Apply soft-delete filters explicitly. Cache only reads that tolerate staleness. Scope keys by user, tenant and filters as applicable. |
| Outcomes | `CemBackend.SharedKernel/Result.cs` and `CemBackend.Api/Extensions/ApiErrors.cs` | Return a DTO directly for straightforward reads. Use `Result` or `Result<T>` when the caller must handle a domain failure. Return the successful DTO or an empty 204. Centralize Problem Details with a stable `code` and `traceId`. Never expose credentials or exception details. |

Keep provider types such as `IdentityUser` in Infrastructure or an existing Identity adapter. Identify who commits when a provider saves automatically. Seek approval for a different transaction boundary and test atomicity. A lookup within a write transaction need not become a standalone query.

## Verify the design

- Run the target project's architecture tests. Compare `tests/CemBackend.Tests/Architecture/` for dispatch, registration, dependency direction and event conventions. Adapt relevant checks to existing services that lack them. Confirm discovery and execution.
- Follow `Application/NoteValidationTests.cs` and `Functional/ApiTests.cs` under the same test project. Exercise invalid input through the sender, prove it cannot reach persistence and check HTTP success and failure contracts.
- Use `Integration/` for committed writes, reads, outbox retries and cache behavior where relevant. The template uses `TEST_DATABASE` for disposable PostgreSQL and `TEST_REDIS` for Redis. Report skipped checks.
- In independent review, cite the actual owner and passing check for each changed responsibility. Identify approved exceptions. Reject unapproved bypasses even when HTTP tests pass. Missing required evidence leaves validation incomplete.
