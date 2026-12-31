using CemBackend.SharedKernel;

namespace CemBackend.Domain.Notes;

public sealed record NoteCreated(Guid NoteId) : IDomainEvent;
