using System.Reflection;
using CemBackend.Application.Abstractions.Data;
using CemBackend.Application.Abstractions.Messaging;
using CemBackend.Domain.Notes;
using CemBackend.Infrastructure;
using CemBackend.SharedKernel;
using MediatR;
using Microsoft.AspNetCore.Mvc;
using Mono.Cecil;
using Xunit;

namespace CemBackend.Tests.Architecture;

public sealed class DependencyTests
{
    [Fact]
    public void InnerLayersAreIndependentOfTheHostAndStorageProviders()
    {
        var kernel = typeof(Entity).Assembly;
        var domain = typeof(Note).Assembly;
        var application = typeof(ICommand<>).Assembly;
        var infrastructure = typeof(ApplicationDbContext).Assembly;
        var api = typeof(Program).Assembly;
        CheckReferences(kernel, domain, application, infrastructure, api);
        CheckReferences(domain, application, infrastructure, api);
        CheckReferences(application, infrastructure, api);
        Assert.DoesNotContain(infrastructure.GetReferencedAssemblies(), name => name.Name == api.GetName().Name);
    }

    private static void CheckReferences(Assembly layer, params Assembly[] forbidden)
    {
        foreach (var dependency in layer.GetReferencedAssemblies())
        {
            var name = dependency.Name!;
            Assert.False(forbidden.Any(other => other.GetName().Name == name)
                || name.StartsWith("Microsoft.EntityFrameworkCore", StringComparison.Ordinal)
                || name.StartsWith("Microsoft.AspNetCore", StringComparison.Ordinal)
                || name == "Npgsql", $"{layer.GetName().Name} cannot depend on {name}.");
        }
    }

    [Fact]
    public void ControllersDispatchThroughSenderWithoutInjectingHandlers()
    {
        var controllers = typeof(Program).Assembly.GetTypes()
            .Where(type => type.IsSubclassOf(typeof(ControllerBase)) && !type.IsAbstract).ToArray();
        Assert.NotEmpty(controllers);
        foreach (var controller in controllers)
        {
            var parameters = controller.GetConstructors().SelectMany(c => c.GetParameters());
            Assert.DoesNotContain(parameters, parameter =>
                parameter.ParameterType.Name.Contains("Handler", StringComparison.Ordinal));
            Assert.True(Calls(controller, typeof(ISender), "Send"), $"{controller.Name} must dispatch via ISender.");
        }
    }

    [Fact]
    public void QueryHandlersProjectWithDapper()
    {
        var handlers = typeof(IQuery<>).Assembly.GetTypes().Where(type => !type.IsAbstract &&
            type.GetInterfaces().Any(i => i.IsGenericType && i.GetGenericTypeDefinition() == typeof(IQueryHandler<,>)));
        foreach (var handler in handlers)
        {
            Assert.Contains(handler.GetConstructors().SelectMany(c => c.GetParameters()),
                parameter => parameter.ParameterType == typeof(IDbConnectionFactory));
            Assert.True(Calls(handler, typeof(Dapper.SqlMapper), "Query"), $"{handler.Name} must project with Dapper.");
        }
    }

    private static bool Calls(Type caller, Type dependency, string methodPrefix)
    {
        using var module = ModuleDefinition.ReadModule(caller.Assembly.Location);
        var type = module.GetType(caller.FullName);
        // Async methods make their calls inside compiler-generated state machines.
        return type.NestedTypes.Prepend(type).SelectMany(t => t.Methods).Where(m => m.HasBody)
            .SelectMany(m => m.Body.Instructions).Select(instruction => instruction.Operand).OfType<MethodReference>()
            .Any(method => method.DeclaringType.FullName == dependency.FullName
                && method.Name.StartsWith(methodPrefix, StringComparison.Ordinal));
    }
}
