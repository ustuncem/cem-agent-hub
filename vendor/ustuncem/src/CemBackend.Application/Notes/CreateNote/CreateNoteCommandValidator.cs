using CemBackend.Domain.Notes;
using FluentValidation;

namespace CemBackend.Application.Notes.CreateNote;

internal sealed class CreateNoteCommandValidator : AbstractValidator<CreateNoteCommand>
{
    public CreateNoteCommandValidator() =>
        RuleFor(command => command.Title).Must(Note.IsValidTitle);
}
