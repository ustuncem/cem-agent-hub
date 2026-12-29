# ASP.NET Core

Follow a request from the host to the response the client actually receives. Keep the application's existing hosting and UI or API model. Check version-sensitive behavior against the [ASP.NET Core documentation](https://learn.microsoft.com/aspnet/core/) for the project's target.

## Host and pipeline

- Trace registrations and configuration into the running host. Check service lifetimes. A singleton hosted service that needs scoped dependencies should create and dispose a scope for each unit of work.
- Inspect the effective middleware order, including middleware added by the host. Check whether an earlier branch can end the request. When present, CORS runs before authentication, then authorization. Check proxy headers before redirects and URL generation.
- Verify the policy on the actual route, group, controller, page or hub. Test anonymous callers and signed-in users without the required permission separately. Check antiforgery protection for state-changing browser requests that use cookies. Keep secrets and internal exception details out of responses and logs.

## Application model

| Changed surface | Check |
| --- | --- |
| Minimal API | Trace parameter binding from route, query, body or DI. Confirm the target supports the configured validation and that typed results match the documented status codes. |
| Controller API | Account for binding inference and automatic validation responses under `[ApiController]`, including any configured overrides. Preserve the existing error contract, including `ProblemDetails` where used. |
| MVC or Razor Pages | Check model binding, validation errors, form redisplay and redirects. Verify authorization at the page level for Razor Pages. |
| Blazor | Check the render mode, prerendering and component state. Verify interactive behavior in the browser and enforce access to protected data on the server. |
| SignalR or gRPC | Check connection or call lifetime, cancellation and the client-visible message contract. |

## Verify the request

Exercise the affected route through the project's test host, such as `WebApplicationFactory<Program>`. Include a successful request and relevant invalid or denied cases. Disable automatic redirects when checking the initial response. For upgrades, review breaking changes and retest affected authentication and hosting behavior.

Adapted for this wizard from [openai/skills — `aspnet-core`](https://github.com/openai/skills/blob/49f948faa9258a0c61caceaf225e179651397431/skills/.curated/aspnet-core/SKILL.md). [Apache 2.0 license](licenses.md#aspnet-core). The [source repository](https://github.com/openai/skills/blob/49f948faa9258a0c61caceaf225e179651397431/README.md) is deprecated. Use the project's supported versions when applying these checks.
