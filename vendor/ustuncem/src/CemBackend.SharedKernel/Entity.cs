namespace CemBackend.SharedKernel;

public abstract class Entity
{
    private readonly List<IDomainEvent> events = [];

    public Guid Id { get; protected init; } = Guid.NewGuid();

    protected void RaiseDomainEvent(IDomainEvent domainEvent) => events.Add(domainEvent);

    public IDomainEvent[] DequeueDomainEvents()
    {
        var pending = events.ToArray();
        events.Clear();
        return pending;
    }
}
