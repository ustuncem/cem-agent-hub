using CemBackend.Application.Abstractions.Data;
using CemBackend.Application.Abstractions.Messaging;
using CemBackend.Domain.Notes;

namespace CemBackend.Application.Notes.CreateNote;

internal sealed class CreateNoteCommandHandler(INoteRepository notes, IUnitOfWork unitOfWork)
    : ICommandHandler<CreateNoteCommand, CreateNoteResponse>
{
    public async Task<CreateNoteResponse> Handle(CreateNoteCommand request, CancellationToken cancellationToken)
    {
        var note = Note.Create(request.Title);
        notes.Add(note);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return new CreateNoteResponse(note.Id);
    }
}
