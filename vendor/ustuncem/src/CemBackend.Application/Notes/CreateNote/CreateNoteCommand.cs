using CemBackend.Application.Abstractions.Messaging;

namespace CemBackend.Application.Notes.CreateNote;

public sealed record CreateNoteCommand(string Title) : ICommand<CreateNoteResponse>;
