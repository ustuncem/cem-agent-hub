using CemBackend.SharedKernel;

namespace CemBackend.Infrastructure.Repositories;

internal abstract class Repository<T>(ApplicationDbContext context) : IRepository<T> where T : Entity
{
    public async Task<T?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        await context.Set<T>().FindAsync([id], cancellationToken);

    public void Add(T entity) => context.Set<T>().Add(entity);
}
