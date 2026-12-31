using CemBackend.Application.Abstractions.Messaging;

namespace CemBackend.Application.Notes.GetNote;

public sealed record GetNoteQuery(Guid Id) : IQuery<NoteResponse?>;
