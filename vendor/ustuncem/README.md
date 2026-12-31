# Cem .NET Backend

Start a .NET 10 API with one feature you can run end to end. Create a note through MediatR, FluentValidation and EF Core, then follow its location to a Dapper query against PostgreSQL. The source, tests and build settings belong to your project.

## Create a backend

Use **Use this template** on [GitHub](https://github.com/ustuncem/cem-dotnet-backend) for an unchanged copy. To rename the solution, projects and namespaces together, run these commands from a checkout of the template with the .NET 10 SDK installed.

```sh
dotnet new install .
dotnet new cem-backend -n Inventory -o ../Inventory
cd ../Inventory
dotnet restore
dotnet test
```

The template works from a local folder. Restore requires NuGet access or a populated package cache. The database round trip runs when `TEST_DATABASE` points to a disposable PostgreSQL database. CI runs all tests against PostgreSQL 17, verifies formatting and treats recommended analyzer warnings as errors.

## Run the sample

Start an empty development database and the API from the solution directory. These examples use Bash and Docker. Use a separate password and database for any real deployment.

```sh
docker run --rm -d --name notes-dev -e POSTGRES_PASSWORD=local-only -p 127.0.0.1:55432:5432 postgres:17-alpine
export ConnectionStrings__Database='Host=127.0.0.1;Port=55432;Database=postgres;Username=postgres;Password=local-only'
export TEST_DATABASE="$ConnectionStrings__Database"
# Wait for docker exec notes-dev pg_isready -U postgres to report ready.
dotnet test
dotnet run --project src/CemBackend.Api -- --create-schema
dotnet run --project src/CemBackend.Api -- --urls http://127.0.0.1:5080
```

In another terminal, create a note. Request the URL in the returned `Location` header to read it back.

```sh
curl -i http://127.0.0.1:5080/notes -H 'Content-Type: application/json' -d '{"title":"First note"}'
```

A successful POST returns HTTP 201 with just the new ID. An empty title returns HTTP 400. A missing note returns HTTP 404. Errors use Problem Details with a stable `code` and a `traceId`. Stop the example database with `docker stop notes-dev`.

## Add a feature

- Follow [NotesController](src/CemBackend.Api/Controllers/Notes/NotesController.cs) for HTTP binding, dispatch through `ISender` and success responses. Map errors in [ApiErrors](src/CemBackend.Api/Extensions/ApiErrors.cs).
- Follow [CreateNote](src/CemBackend.Application/Notes/CreateNote/CreateNoteCommandHandler.cs) for writes. Keep the command, internal handler, FluentValidation validator and response together. [Application registration](src/CemBackend.Application/DependencyInjection.cs) discovers handlers and internal validators. Send invalid input through the application pipeline in a test.
- Put invariants and repository contracts in Domain. Map entities with `IEntityTypeConfiguration<T>` and register repositories in Infrastructure. [ApplicationDbContext](src/CemBackend.Infrastructure/ApplicationDbContext.cs) commits the handler's staged writes. In-process events run before the commit. Keep external effects out of these handlers. Use a durable outbox if a feature needs reliable external delivery.
- Follow [GetNote](src/CemBackend.Application/Notes/GetNote/GetNoteQueryHandler.cs) for standalone reads. Open a connection through `IDbConnectionFactory`, pass parameters and cancellation to Dapper and project to the response.
- Run `dotnet test --filter FullyQualifiedName~Architecture` to check the compiled dependencies, dispatch, validation registrations and Dapper calls. Keep feature tests for behavior, including failed requests and missing records.

When replacing Notes, point the Domain assembly check in [DependencyTests](tests/CemBackend.Tests/Architecture/DependencyTests.cs) at the new aggregate. Replace the sample tests with equivalent coverage. The sample routes are anonymous and `--create-schema` uses EF's initial schema creation for disposable databases. Choose access controls and a migration strategy before deploying.

[MIT license](LICENSE)
