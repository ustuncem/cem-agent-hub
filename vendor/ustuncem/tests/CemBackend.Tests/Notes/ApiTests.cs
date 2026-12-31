using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using CemBackend.Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace CemBackend.Tests.Notes;

public sealed class ApiTests
{
    [Theory]
    [InlineData("{", "invalid_request")]
    [InlineData("{\"title\":\"a\\u0000b\"}", "validation_failed")]
    [InlineData("{\"title\":\"   \"}", "validation_failed")]
    public async Task InvalidRequestsUseTheSameProblemContract(string json, string code)
    {
        await using var app = Host("Host=127.0.0.1;Port=1;Database=unused");
        using var client = app.CreateClient();
        using var body = new StringContent(json, Encoding.UTF8, "application/json");
        using var response = await client.PostAsync("/notes", body);
        await AssertProblem(response, HttpStatusCode.BadRequest, code);
    }

    [PostgresFact]
    public async Task CommittedNoteCanBeReadThroughItsLocation()
    {
        var connection = Environment.GetEnvironmentVariable("TEST_DATABASE")!;
        await using var app = Host(connection);
        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await db.Database.EnsureCreatedAsync();

        using var client = app.CreateClient();
        using var missing = await client.GetAsync($"/notes/{Guid.NewGuid()}");
        await AssertProblem(missing, HttpStatusCode.NotFound, "not_found");

        using var created = await client.PostAsJsonAsync("/notes", new { title = "  First note  " });
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var body = await created.Content.ReadFromJsonAsync<JsonElement>();
        var id = Assert.Single(body.EnumerateObject());
        Assert.Equal("id", id.Name);
        Assert.NotEqual(Guid.Empty, id.Value.GetGuid());

        Assert.NotNull(created.Headers.Location);
        var note = await client.GetFromJsonAsync<JsonElement>(created.Headers.Location);
        Assert.Equal(id.Value.GetGuid(), note.GetProperty("id").GetGuid());
        Assert.Equal("First note", note.GetProperty("title").GetString());
        Assert.Equal(2, note.EnumerateObject().Count());
    }

    private static WebApplicationFactory<Program> Host(string connection) =>
        new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
            builder.UseSetting("ConnectionStrings:Database", connection));

    private static async Task AssertProblem(HttpResponseMessage response, HttpStatusCode status, string code)
    {
        Assert.Equal(status, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var error = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal((int)status, error.GetProperty("status").GetInt32());
        Assert.Equal(code, error.GetProperty("code").GetString());
        Assert.False(string.IsNullOrEmpty(error.GetProperty("title").GetString()));
        Assert.False(string.IsNullOrEmpty(error.GetProperty("traceId").GetString()));
        Assert.False(string.IsNullOrEmpty(error.GetProperty("type").GetString()));
    }

    private sealed class PostgresFactAttribute : FactAttribute
    {
        public PostgresFactAttribute()
        {
            if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("TEST_DATABASE")))
                Skip = "Set TEST_DATABASE to a disposable PostgreSQL database.";
        }
    }
}
