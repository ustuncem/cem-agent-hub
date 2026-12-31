using CemBackend.Application;
using CemBackend.Application.Abstractions.Messaging;
using FluentValidation;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace CemBackend.Tests.Architecture;

public sealed class MessagingTests
{
    private static readonly Type[] Types = typeof(ICommand<>).Assembly.GetTypes()
        .Where(type => !type.IsAbstract && !type.ContainsGenericParameters).ToArray();

    [Fact]
    public void RequestsHaveExactlyOneInternalHandlerAndCommandsHaveValidators()
    {
        var services = new ServiceCollection().AddApplication();
        var requests = Types.Where(type => typeof(IBaseRequest).IsAssignableFrom(type)
            || type.Name.EndsWith("Command", StringComparison.Ordinal)
            || type.Name.EndsWith("Query", StringComparison.Ordinal)).ToArray();
        Assert.NotEmpty(requests);

        foreach (var request in requests)
        {
            var contract = Assert.Single(request.GetInterfaces(), i =>
                IsContract(i, typeof(ICommand<>)) || IsContract(i, typeof(IQuery<>)));
            var response = contract.GenericTypeArguments[0];
            var command = IsContract(contract, typeof(ICommand<>));
            var handler = (command ? typeof(ICommandHandler<,>) : typeof(IQueryHandler<,>))
                .MakeGenericType(request, response);
            var implementation = Assert.Single(Types, handler.IsAssignableFrom);
            Assert.False(implementation.IsVisible, $"{implementation.Name} must be internal.");

            var registration = typeof(IRequestHandler<,>).MakeGenericType(request, response);
            Assert.Equal(implementation, Assert.Single(services, s => s.ServiceType == registration).ImplementationType);
            if (command)
            {
                var validator = typeof(IValidator<>).MakeGenericType(request);
                Assert.True(services.Any(s => s.ServiceType == validator), $"No validator for {request.Name}.");
            }
        }
    }

    [Fact]
    public void ApplicationHandlersUseMessagingContractsAndAreNeverRegisteredDirectly()
    {
        var services = new ServiceCollection().AddApplication();
        var handlers = Types.Where(type => type.Name.EndsWith("Handler", StringComparison.Ordinal)
            || type.GetInterfaces().Any(i => IsContract(i, typeof(IRequestHandler<,>))));
        foreach (var handler in handlers)
        {
            Assert.True(handler.GetInterfaces().Any(i => IsContract(i, typeof(ICommandHandler<,>))
                || IsContract(i, typeof(IQueryHandler<,>)) || IsContract(i, typeof(INotificationHandler<>))),
                $"{handler.Name} must implement the application handler contract.");
            Assert.DoesNotContain(services, service => service.ServiceType == handler);
        }
    }

    private static bool IsContract(Type type, Type definition) =>
        type.IsGenericType && type.GetGenericTypeDefinition() == definition;
}
