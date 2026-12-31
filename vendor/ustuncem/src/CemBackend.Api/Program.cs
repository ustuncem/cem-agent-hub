using CemBackend.Api.Extensions;
using CemBackend.Application;
using CemBackend.Infrastructure;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddApplication();
builder.Services.AddPresentation();
builder.Services.AddInfrastructure(builder.Configuration.GetConnectionString("Database")
    ?? throw new InvalidOperationException("Set ConnectionStrings__Database to a PostgreSQL connection string."));

var app = builder.Build();
if (args is ["--create-schema"])
{
    await using var scope = app.Services.CreateAsyncScope();
    await scope.ServiceProvider.GetRequiredService<ApplicationDbContext>().Database.EnsureCreatedAsync();
    return;
}

app.UseApiErrors();
app.MapControllers();
await app.RunAsync();

public partial class Program;
