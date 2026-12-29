# Modern C# coding standards

Protect callers from unexpected changes in equality, missing values, error handling and when work runs. Prefer modern syntax when it simplifies the code on every target. Avoid upgrading the language or framework for convenience.

## Values and public contracts

- Use records for data such as messages when value equality fits. Check what equality means for collection members and whether callers can still mutate the underlying data. Preserve reference identity for [EF Core entities](https://learn.microsoft.com/dotnet/csharp/fundamentals/types/records).
- For small value objects, consider a `readonly record struct` only if the default value is safe. Check construction, conversion and copying for ways to bypass validation.
- Model legitimate absence with nullable types. Validate input at the boundary. Use the null-forgiving operator (`!`) only when you can explain what guarantees a value is present. Preserve how callers distinguish missing data from failure.
- Check overlapping patterns in order. In this example a VIP with more than ten orders gets the VIP rate. Check the exact threshold and the missing-customer case too.

```csharp
public decimal GetDiscount(Customer? customer) => customer switch
{
    null => 0m,
    { IsVip: true } => 0.20m,
    { OrderCount: > 10 } => 0.10m,
    _ => 0.05m
};
```

## Execution and ownership

- Await asynchronous I/O directly. Look for blocking calls such as `.Result` and `.Wait()`. Forward the caller's `CancellationToken` through operations and async streams that should stop with it.
- Check when a LINQ query executes. Repeated enumeration can repeat work or side effects. Choose `IEnumerable<T>` for a single pass, `IReadOnlyCollection<T>` when count matters and `IReadOnlyList<T>` for indexing. Materialize once when a stable snapshot is needed.
- On a measured hot path, consider `ReadOnlySpan<T>` for synchronous reads or `ReadOnlyMemory<T>` when data must survive an await. Verify buffer ownership through completion, cancellation and failure before returning pooled storage.

Adapted for this wizard from [aaronontheweb/dotnet-skills — `modern-csharp-coding-standards`](https://github.com/aaronontheweb/dotnet-skills/blob/73ec630730908b1a1af00bf9475a05fd344649e3/skills/csharp-coding-standards/SKILL.md). [MIT license](licenses.md#modern-csharp-coding-standards).
