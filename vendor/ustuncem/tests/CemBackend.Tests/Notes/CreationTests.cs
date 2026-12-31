using CemBackend.Application;
using CemBackend.Application.Notes.CreateNote;
using CemBackend.Domain.Notes;
using FluentValidation;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace CemBackend.Tests.Notes;

public sealed class CreationTests
{
    [Fact]
    public async Task InvalidTitleFailsBeforeResolvingPersistence()
    {
        await using var provider = new ServiceCollection().AddApplication().BuildServiceProvider();
        await using var scope = provider.CreateAsyncScope();
        var sender = scope.ServiceProvider.GetRequiredService<ISender>();

        await Assert.ThrowsAsync<ValidationException>(() => sender.Send(new CreateNoteCommand("  ")));
        await Assert.ThrowsAsync<ValidationException>(() => sender.Send(new CreateNoteCommand("a\0b")));
        await Assert.ThrowsAsync<ValidationException>(() =>
            sender.Send(new CreateNoteCommand(new string('a', Note.MaxTitleLength + 1))));
    }

    [Fact]
    public void DomainProtectsTheTitleAndRaisesOneEvent()
    {
        Assert.Throws<ArgumentException>(() => Note.Create(" "));
        Assert.Throws<ArgumentException>(() => Note.Create("a\0b"));
        var note = Note.Create("  First note  ");
        Assert.Equal("First note", note.Title);
        Assert.Equal(new NoteCreated(note.Id), Assert.Single(note.DequeueDomainEvents()));
        Assert.Empty(note.DequeueDomainEvents());
    }
}
