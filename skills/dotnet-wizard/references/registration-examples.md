# Registration examples for a .NET backend

When adding an order feature, developers need to know which components the application finds automatically and which ones they must register. These C# excerpts follow one order through the layers. Put each type in its own file and supply the project's domain types, result factories, service contracts and imports.

## Automatic registration

Follow `Program.cs` into `Application/DependencyInjection.cs`. Register discovery once in `AddApplication`. Use the assembly containing the handlers and internal validators. The API entry assembly can be different.

```csharp
var application = typeof(DependencyInjection).Assembly;
services.AddMediatR(options =>
{
    options.RegisterServicesFromAssembly(application);
    options.AddOpenBehavior(typeof(ValidationPipelineBehavior<,>));
});
services.AddValidatorsFromAssembly(application, includeInternalTypes: true);
```

The scan picks up request and notification handlers. The validator scan registers validators. The open behavior runs validation. Keep behavior order explicit. Where request logging and query caching exist, the reference puts logging first, validation next and caching last. Bind typed settings in the owning registration method. Choose implementation, lifetime and provider explicitly. Avoid a second scan or per-handler registrations for types already covered.

| Responsibility | Reference packages | Where to verify active use |
| --- | --- | --- |
| Dispatch | `MediatR` | Application registration, controller `ISender` and handler contracts |
| Request validation | `FluentValidation`, `FluentValidation.DependencyInjectionExtensions` | Validator, assembly scan and pipeline behavior |
| Writes | `Microsoft.EntityFrameworkCore`, provider such as `Npgsql.EntityFrameworkCore.PostgreSQL` | Infrastructure context, provider setup and mappings |
| Read projections | `Dapper` | Query handler and connection factory |
| Host logging | `Serilog.AspNetCore` | Host logging setup and configured sinks |

These examples use the MediatR 12 and FluentValidation 11 API shapes. Check the target's resolved versions before adapting them. Use project approvals for new dependencies. Keep working alternatives.

## Messaging

Put the contracts in `Application/Abstractions/Messaging/`. A command or query specifies one result type shared by its handler and caller.

```csharp
public interface ICommand<T> : IRequest<Result<T>> { }
public interface ICommandHandler<in TCommand, T> : IRequestHandler<TCommand, Result<T>>
    where TCommand : ICommand<T> { }

public interface IQuery<T> : IRequest<Result<T>> { }
public interface IQueryHandler<in TQuery, T> : IRequestHandler<TQuery, Result<T>>
    where TQuery : IQuery<T> { }
```

In `Application/Orders/CreateOrder/` the handler coordinates the write. The domain protects the order's invariants. The controller binds input, calls `await sender.Send(command, cancellationToken)` and maps the result to the HTTP contract.

```csharp
public sealed record CreateOrderCommand(string Number) : ICommand<Guid>;

internal sealed class CreateOrderCommandHandler(IOrderRepository orders, IUnitOfWork unit)
    : ICommandHandler<CreateOrderCommand, Guid>
{
    public async Task<Result<Guid>> Handle(CreateOrderCommand command, CancellationToken token)
    {
        var order = Order.Create(command.Number);
        orders.Add(order);
        await unit.SaveChangesAsync(token);
        return Result.Success(order.Id);
    }
}
```

For domain events, the shared `IDomainEvent` extends `INotification`. Place `OrderCreated` in `Domain/Orders/Events/` and its handler beside the use case.

```csharp
public sealed record OrderCreated(Guid OrderId) : IDomainEvent;

internal sealed class OrderCreatedHandler(IOrderNotifier notifier)
    : INotificationHandler<OrderCreated>
{
    public Task Handle(OrderCreated message, CancellationToken token) =>
        notifier.NotifyAsync(message.OrderId, token);
}
```

Handler discovery does not publish events. Trace where the entity raises the event and where `IPublisher.Publish` delivers it. In an outbox design, persist the event with the write and publish from the processor after commit. Preserve retry and duplicate-delivery handling. Exercise the real dispatch path and check the intended effect.

## Validation

Keep the validator beside its command. In `Application/Abstractions/Behaviors/` consume every registered validator for that request. This example runs them sequentially so scoped dependencies can be shared safely.

```csharp
internal sealed class CreateOrderCommandValidator : AbstractValidator<CreateOrderCommand>
{
    public CreateOrderCommandValidator() =>
        RuleFor(order => order.Number).NotEmpty();
}

internal sealed class ValidationPipelineBehavior<TRequest, TResponse>(
    IEnumerable<IValidator<TRequest>> validators) : IPipelineBehavior<TRequest, TResponse>
    where TRequest : notnull
{
    public async Task<TResponse> Handle(TRequest request,
        RequestHandlerDelegate<TResponse> next, CancellationToken token)
    {
        var errors = new List<FluentValidation.Results.ValidationFailure>();
        foreach (var validator in validators)
        {
            var result = await validator.ValidateAsync(request, token);
            errors.AddRange(result.Errors);
        }

        if (errors.Count > 0)
            throw new FluentValidation.ValidationException(errors);

        return await next();
    }
}
```

Use the project's error mapping for validation failures. Send an invalid command through the real pipeline and verify the expected client error and absence of writes or events. A valid command and a query with no validator must still reach their handlers.

## Persistence

In `Infrastructure/Configurations/OrderConfiguration.cs` define the entity mapping. In the owning context discover its configurations. When contexts share an assembly, restrict discovery to the mappings for each model.

```csharp
internal sealed class OrderConfiguration : IEntityTypeConfiguration<Order>
{
    public void Configure(EntityTypeBuilder<Order> builder)
    {
        builder.ToTable("orders");
        builder.HasKey(order => order.Id);
        builder.Property(order => order.Id).HasColumnName("id");
        builder.Property(order => order.Number).HasColumnName("number").IsRequired();
    }
}

internal sealed class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
    : DbContext(options), IUnitOfWork
{
    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);
    }
}
```

This excerpt assumes `IUnitOfWork` exposes `SaveChangesAsync` with the EF signature. After `AddDbContext<ApplicationDbContext>` configures the provider, register the repository explicitly and use the same scoped context for the unit of work. The repository stages changes for the handler's commit.

```csharp
services.AddScoped<IOrderRepository, OrderRepository>();
services.AddScoped<IUnitOfWork>(sp => sp.GetRequiredService<ApplicationDbContext>());
```

For a direct read, use `Application/Orders/GetOrderById/` and the connection factory from `Application/Abstractions/Data/`. Infrastructure supplies an open connection owned by the caller. Pass parameters and cancellation to Dapper.

```csharp
public sealed record GetOrderByIdQuery(Guid Id) : IQuery<OrderResponse>;
public sealed record OrderResponse(string Number);

internal sealed class GetOrderByIdQueryHandler(IDbConnectionFactory factory)
    : IQueryHandler<GetOrderByIdQuery, OrderResponse>
{
    public async Task<Result<OrderResponse>> Handle(GetOrderByIdQuery query, CancellationToken token)
    {
        using var connection = factory.GetOpenConnection();
        var command = new CommandDefinition(
            "select number from orders where id = @Id", new { query.Id }, cancellationToken: token);
        var order = await connection.QuerySingleOrDefaultAsync<OrderResponse>(command);
        return order is null
            ? Result.Failure<OrderResponse>(OrderErrors.NotFound)
            : Result.Success(order);
    }
}
```

Check the model includes the mapping, save through the handler, then read through a fresh scope using the project's provider. Verify the projection and missing result. When a migration is required, verify the generated change against the intended schema.
