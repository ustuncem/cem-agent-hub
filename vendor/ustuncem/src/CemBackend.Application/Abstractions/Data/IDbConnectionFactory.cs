using System.Data.Common;

namespace CemBackend.Application.Abstractions.Data;

public interface IDbConnectionFactory
{
    Task<DbConnection> OpenAsync(CancellationToken cancellationToken);
}
