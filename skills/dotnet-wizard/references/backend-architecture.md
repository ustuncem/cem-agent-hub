# .NET backend architecture

A developer adding a feature should be able to follow a working request from HTTP to persistence and back. Use the [installed template](../../../vendor/ustuncem/README.md) offline. Its source and tests define the backend defaults ahead of general language examples. Follow explicit user decisions and approved project exceptions.

## Start or extend a backend

For a new solution, locate the template beside this installation's skills under `vendor/ustuncem`. Install that local folder with `dotnet new install <template-directory>`. Verify which installation provides `cem-backend` before using it. Generate into an empty destination with `dotnet new cem-backend -n Inventory -o Inventory`. Substitute the actual project name. Keep the tests and CI. Replace the Notes sample with the requested feature and its coverage before delivery.

For a nested service, integrate checks with the repository's root CI. For an existing backend, preserve its layout and public contracts. Adopt missing pieces within the authorized scope. Do not generate over existing files, introduce a second application model or migrate unrelated callers. Explain the cost of resolving incompatible patterns and get approval before changing shared code or adopting an exception. A health controller establishes how HTTP enters the application. It leaves the first command, validator, read and persistence conventions open.

## Follow a request

| Responsibility | Installed example | What to preserve |
| --- | --- | --- |
| Dispatch | [NotesController](../../../vendor/ustuncem/src/CemBackend.Api/Controllers/Notes/NotesController.cs) and [messaging contracts](../../../vendor/ustuncem/src/CemBackend.Application/Abstractions/Messaging/ICommandHandler.cs) | Bind HTTP input and trusted context. Dispatch `ICommand<T>` and `IQuery<T>` through MediatR `ISender` with cancellation. Keep handlers internal. |
| Registration | [AddApplication](../../../vendor/ustuncem/src/CemBackend.Application/DependencyInjection.cs) | Scan the Application assembly once for MediatR handlers and internal FluentValidation validators. Register the validation behavior. |
| Validation | [Validator](../../../vendor/ustuncem/src/CemBackend.Application/Notes/CreateNote/CreateNoteCommandValidator.cs) and [pipeline](../../../vendor/ustuncem/src/CemBackend.Application/Abstractions/Behaviors/ValidationPipelineBehavior.cs) | Validate commands before handling, including callers outside HTTP. Keep the validator, command, response and handler together. Preserve invariants in the domain. |
| Writes | [CreateNoteCommandHandler](../../../vendor/ustuncem/src/CemBackend.Application/Notes/CreateNote/CreateNoteCommandHandler.cs), [repository](../../../vendor/ustuncem/src/CemBackend.Domain/Notes/INoteRepository.cs) and [registration](../../../vendor/ustuncem/src/CemBackend.Infrastructure/DependencyInjection.cs) | Specialize `IRepository<T>` for aggregates. EF Core repositories stage changes. The handler requests a commit through `IUnitOfWork` using the same scoped context. |
| Mapping and events | [ApplicationDbContext](../../../vendor/ustuncem/src/CemBackend.Infrastructure/ApplicationDbContext.cs) | Discover `IEntityTypeConfiguration<T>` mappings. Account for publication timing, retries and transaction boundaries. Keep external effects outside pre-commit handlers. |
| Reads | [GetNoteQueryHandler](../../../vendor/ustuncem/src/CemBackend.Application/Notes/GetNote/GetNoteQueryHandler.cs) | Use `IDbConnectionFactory`, parameterized Dapper projections and cancellation for standalone queries. Document any lookup that must share a write transaction. |
| HTTP results | [ApiErrors](../../../vendor/ustuncem/src/CemBackend.Api/Extensions/ApiErrors.cs) | Use feature-specific outcomes. Return the success DTO directly. Map binding, validation, authorization, missing resources, conflicts and unexpected failures centrally to Problem Details with a stable code and trace ID. Never expose credentials or exception details. |

Keep provider-specific types such as `IdentityUser` in Infrastructure or an existing Identity adapter. Identify exactly who commits writes when the provider can save automatically. Seek approval for a different transaction boundary and test atomicity. Do not duplicate an automatic save or add an unrelated query just to demonstrate the pattern.

## Verify the design

- Run the [architecture tests](../../../vendor/ustuncem/tests/CemBackend.Tests/Architecture/MessagingTests.cs) and [dependency checks](../../../vendor/ustuncem/tests/CemBackend.Tests/Architecture/DependencyTests.cs) in the target solution. For an existing project without checks, adapt the relevant tests to the project and affected scope. Preserve approved differences explicitly. Check that tests were discovered and ran.
- Exercise [invalid input through the sender](../../../vendor/ustuncem/tests/CemBackend.Tests/Notes/CreationTests.cs) and prove it cannot reach persistence. Use [real HTTP and database tests](../../../vendor/ustuncem/tests/CemBackend.Tests/Notes/ApiTests.cs) for successful writes, subsequent reads, missing data and error shape. Use a disposable test database. Report skipped coverage.
- In independent review, cite the actual decision owner and passing check for each changed responsibility. Identify approved exceptions. Reject unapproved bypasses even when the endpoint returns the expected HTTP status. Missing required evidence leaves validation incomplete.
