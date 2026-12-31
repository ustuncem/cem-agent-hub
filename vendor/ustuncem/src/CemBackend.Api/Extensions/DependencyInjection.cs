using Microsoft.AspNetCore.Mvc;

namespace CemBackend.Api.Extensions;

internal static class DependencyInjection
{
    public static void AddPresentation(this IServiceCollection services)
    {
        services.AddControllers().ConfigureApiBehaviorOptions(options =>
        {
            options.SuppressMapClientErrors = true;
            options.InvalidModelStateResponseFactory = _ => new BadRequestResult();
        });
    }
}
