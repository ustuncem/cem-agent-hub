using MediatR;

namespace CemBackend.Application.Abstractions.Messaging;

public interface IQuery<out TResponse> : IRequest<TResponse>;
