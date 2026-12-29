# Optimizing EF Core queries

Preserve the rows, ordering and write guarantees the caller needs. Apply these checks to EF Core paths, including imports and background jobs. Skip them for Dapper, direct ADO.NET and purely in-memory collections.

## Trace the database work

1. Identify the EF Core version, provider and actual `DbContext` behind each repository. Check for overlapping operations on the same instance, including calls started before either is awaited. Await them sequentially or use independent contexts when the work can safely be separated.
2. Follow the query through helpers to enumeration. Check where `IQueryable<T>` becomes `IEnumerable<T>` and where rows are materialized. A deferred sequence can still run a database query each time it is read.
3. Look for a command per row, including lazy navigation access. Keep translatable filters, projections and aggregates on the database side. For an order summary, project just the values the caller needs.

```csharp
var summaries = await db.Orders
    .Select(o => new OrderSummary(o.Id, o.Items.Count, o.Items.Sum(i => i.Price)))
    .ToListAsync(cancellationToken);
```

## Check result shape and scale

- Inspect the entities inside the result. Scalar-only projections have no entities to track. A DTO containing an entity can still be tracked. Consider `AsNoTracking()` for read-only entities after checking identity and later updates.
- Distinguish sibling collection joins that multiply rows from repeated wide columns. Compare a narrower projection with split queries, accounting for extra commands and consistency between reads.
- Require a unique ordering for paging. A cursor must include all ordering keys and directions. Preserve random page access where required and avoid truncating complete exports.
- Check provider translation, comparison semantics and index coverage for the actual predicates and ordering. Parameterize raw SQL values. Verify suspected scans with a plan before proposing index changes.

## Trace writes and retries

Find every `SaveChanges` and transaction boundary, including those inside helpers. Check what has already committed when a batch fails and what a retry would repeat. Preserve generated keys, concurrency checks, audit records and domain events.

Where supported, `ExecuteUpdate` and `ExecuteDelete` act immediately. Check for stale tracked entities, bypassed save hooks, missing concurrency predicates and unchecked affected-row counts. Verify that related writes share a transaction when atomicity is required.

## Verify the result

For performance changes compare the same workload on the relevant provider before and after. Check results, executed commands, returned rows and latency. Use SQL logs and execution plans where available. For source-only review, separate observed code behavior from unmeasured database costs.

Adapted for this wizard from [dotnet/skills — `optimizing-ef-core-queries`](https://github.com/dotnet/skills/blob/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-data/skills/optimizing-ef-core-queries/SKILL.md). [MIT license](licenses.md#optimizing-ef-core-queries).
