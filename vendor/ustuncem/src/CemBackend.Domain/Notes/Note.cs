using CemBackend.SharedKernel;

namespace CemBackend.Domain.Notes;

public sealed class Note : Entity
{
    public const int MaxTitleLength = 200;

    private Note(string title) => Title = title;

    public string Title { get; private set; }

    public static bool IsValidTitle(string? title) =>
        !string.IsNullOrWhiteSpace(title) && title.Length <= MaxTitleLength && !title.Contains('\0');

    public static Note Create(string title)
    {
        if (!IsValidTitle(title))
            throw new ArgumentException("Invalid note title.", nameof(title));

        var note = new Note(title.Trim());
        note.RaiseDomainEvent(new NoteCreated(note.Id));
        return note;
    }
}
