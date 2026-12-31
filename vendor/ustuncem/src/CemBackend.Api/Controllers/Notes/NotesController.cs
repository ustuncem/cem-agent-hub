using CemBackend.Application.Notes.CreateNote;
using CemBackend.Application.Notes.GetNote;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace CemBackend.Api.Controllers.Notes;

[ApiController]
[Route("notes")]
public sealed class NotesController(ISender sender) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<CreateNoteResponse>> Create(CreateNoteCommand command, CancellationToken token)
    {
        var created = await sender.Send(command, token);
        return CreatedAtAction(nameof(Get), new { created.Id }, created);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<NoteResponse>> Get(Guid id, CancellationToken token)
    {
        var note = await sender.Send(new GetNoteQuery(id), token);
        return note is null ? NotFound() : Ok(note);
    }
}
