using FluentValidation;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.WebUtilities;

namespace CemBackend.Api.Extensions;

internal static class ApiErrors
{
    public static void UseApiErrors(this WebApplication app)
    {
        app.UseExceptionHandler(errors => errors.Run(context =>
        {
            var error = context.Features.Get<IExceptionHandlerFeature>()?.Error;
            return error switch
            {
                ValidationException => WriteAsync(context, 400, "validation_failed"),
                BadHttpRequestException bad => WriteAsync(context, bad.StatusCode, "invalid_request"),
                _ => WriteAsync(context, 500, "internal_error")
            };
        }));

        app.UseStatusCodePages(page =>
        {
            var status = page.HttpContext.Response.StatusCode;
            var code = status switch
            {
                400 => "invalid_request",
                404 => "not_found",
                409 => "conflict",
                _ => "http_error"
            };
            return WriteAsync(page.HttpContext, status, code);
        });
    }

    private static Task WriteAsync(HttpContext context, int status, string code) =>
        Results.Problem(statusCode: status, title: ReasonPhrases.GetReasonPhrase(status),
            extensions: new Dictionary<string, object?> { ["code"] = code, ["traceId"] = context.TraceIdentifier })
            .ExecuteAsync(context);
}
