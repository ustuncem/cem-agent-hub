# .NET backend architecture

Maintainers should find a feature by following its controller to an Application handler, the domain rules it invokes and the adapters it uses. Use this layout for new backends and for missing conventions in an existing backend. Read only the sections relevant to the change.

## Project boundaries

Place projects under `src/<Product>.<Layer>/`. Use one file per named feature type and match its namespace to the folder. Keep existing project names. The arrows show project references.

```text
Api            -> Application, Infrastructure, Identity (when separate)
Application    -> Domain
Domain         -> SharedKernel
Infrastructure -> Application, Domain
Identity       -> Application, SharedKernel
SharedKernel   -> no application projects
```

Keep the host in `Api/Program.cs`. Compose `AddApplication`, `AddPresentation`, `AddInfrastructure` and any separate identity provider. Put presentation registration in `Api/Extensions/DependencyInjection.cs` and each other layer's registration in its own `DependencyInjection.cs`. Bind and validate settings there. Inject typed values into consumers.

Use the boundaries the feature needs. A dedicated Identity provider can own authentication adapters, token services, its own data context and migrations. A service whose entire purpose is identity can use its existing Infrastructure project for those adapters. Preserve the same Application ownership in either case.

## Writes

For example, creating an order spans these files. Replace the example names with the project's business vocabulary.

```text
Api/Controllers/Orders/
  OrdersController.cs
  CreateOrderRequest.cs
Application/Orders/CreateOrder/
  CreateOrderCommand.cs
  CreateOrderCommandHandler.cs
  CreateOrderCommandValidator.cs
Application/Abstractions/
  Messaging/ICommand.cs
  Messaging/ICommandHandler.cs
  Data/IUnitOfWork.cs
Domain/Orders/
  Order.cs
  OrderErrors.cs
  IOrderRepository.cs
Infrastructure/
  ApplicationDbContext.cs
  Configurations/OrderConfiguration.cs
  Repositories/OrderRepository.cs
```

1. Use `[ApiController]`, `ControllerBase`, attribute routes and framework model binding. Attach required access metadata. Bind the command directly when its shape is the public request. Otherwise map a request beside the controller to a command. Take trusted identity from the authenticated context. Dispatch with cancellation and translate the result to the agreed HTTP contract.
2. Place the command, internal handler, applicable validator and any response type together under `Application/<Capability>/<UseCase>/`. Validate request shape before handling. The handler coordinates domain operations, external calls, persistence and the order of failure outcomes. Keep service contracts in `Application/Abstractions/<Concern>/`.
3. Put the entity, value objects, errors, repository interface and any `Events/` under `Domain/<Capability>/`. Enforce invariants on creation and mutation. Place event handlers with the use case. Reserve `SharedKernel` for shared primitives such as `Entity`, domain event contracts, `Result<T>` and `Error`. Model success and failure so contradictory outcomes are impossible.
4. Implement repositories and provider operations in Infrastructure. Have the handler request a commit through the unit of work. Keep provider exceptions, tracking and atomic writes inside the adapter. For a retry, the adapter can report a prior operation or a uniqueness collision. The use case decides whether that means replay or conflict.

## Reads

Keep `GetOrderByIdQuery.cs`, `GetOrderByIdQueryHandler.cs` and `OrderResponse.cs` together in `Application/Orders/GetOrderById/`. Dispatch from the same controller through the query contracts under `Abstractions/Messaging/`. For direct projections, the handler uses `Abstractions/Data/IDbConnectionFactory` implemented in Infrastructure. Project to the response and return an explicit missing result when appropriate. A read needs no write aggregate.

## Persistence and registration

Put custom EF mappings in `Configurations/<Entity>Configuration.cs` beside the owning context, each implementing `IEntityTypeConfiguration<T>`. Discover them with `ApplyConfigurationsFromAssembly` using that assembly. Keep context-wide settings and required base behavior in `OnModelCreating`. Preserve Identity's base mappings before applying custom overrides. Keep migrations with their context. Register repositories and bind the unit of work to the same scoped context used for writes.

The reference uses MediatR `ISender`, command and query handler interfaces, FluentValidation validators and pipeline behaviors under `Application/Abstractions/Behaviors/`. Register handlers and validators by assembly in Application. Writes use EF Core and direct query projections use Dapper. Respect existing dependencies and the project's approval rules for new packages. Preserve the layout and responsibilities when implementation choices differ.

## Review

Trace one failure as well as success. Identify the handler that coordinates the use case, the code that decides the outcome and the check that proves it. Flag a pass-through Application layer, policy hidden in provider code, custom parsing that duplicates model binding or a second routing model without an agreed reason. Verify access checks, error responses and transaction guarantees when applying the pattern.
