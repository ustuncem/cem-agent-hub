using CemBackend.Domain.Notes;

namespace CemBackend.Infrastructure.Repositories;

internal sealed class NoteRepository(ApplicationDbContext context) : Repository<Note>(context), INoteRepository;
