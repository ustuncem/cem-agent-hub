using CemBackend.Application.Abstractions.Data;
using CemBackend.Application.Abstractions.Messaging;
using Dapper;

namespace CemBackend.Application.Notes.GetNote;

internal sealed class GetNoteQueryHandler(IDbConnectionFactory factory)
    : IQueryHandler<GetNoteQuery, NoteResponse?>
{
    public async Task<NoteResponse?> Handle(GetNoteQuery request, CancellationToken cancellationToken)
    {
        await using var connection = await factory.OpenAsync(cancellationToken);
        var command = new CommandDefinition(
            "SELECT id, title FROM notes WHERE id = @Id",
            new { request.Id }, cancellationToken: cancellationToken);
        return await connection.QuerySingleOrDefaultAsync<NoteResponse>(command);
    }
}
