using CemBackend.Application.Abstractions.Data;
using CemBackend.SharedKernel;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace CemBackend.Infrastructure;

public sealed class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options, IPublisher publisher)
    : DbContext(options), IUnitOfWork
{
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);
    }

    public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        // In-process handlers can stage changes in this unit of work before the same commit.
        while (true)
        {
            var pending = ChangeTracker.Entries<Entity>()
                .SelectMany(entry => entry.Entity.DequeueDomainEvents()).ToArray();
            if (pending.Length == 0)
                return await base.SaveChangesAsync(cancellationToken);

            foreach (var domainEvent in pending)
                await publisher.Publish(domainEvent, cancellationToken);
        }
    }
}
