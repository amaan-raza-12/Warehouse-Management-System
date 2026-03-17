// Wms.ASP/Middleware/GlobalExceptionMiddleware.cs

using System.Net;

namespace Wms.ASP.Middleware;

public class GlobalExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionMiddleware> _logger;

    public GlobalExceptionMiddleware(RequestDelegate next, ILogger<GlobalExceptionMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception occurred while processing {Method} {Path}",
                context.Request.Method, context.Request.Path);

            await HandleExceptionAsync(context, ex);
        }
    }

    private static async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        context.Response.StatusCode = exception switch
        {
            ArgumentException => (int)HttpStatusCode.BadRequest,
            InvalidOperationException => (int)HttpStatusCode.Conflict,
            KeyNotFoundException => (int)HttpStatusCode.NotFound,
            UnauthorizedAccessException => (int)HttpStatusCode.Unauthorized,
            _ => (int)HttpStatusCode.InternalServerError
        };

        // For MVC requests, redirect to error page
        if (context.Request.Headers.Accept.ToString().Contains("text/html"))
        {
            context.Response.Redirect("/Home/Error");
            return;
        }

        // For API/JSON requests, return JSON error
        context.Response.ContentType = "application/json";
        var response = new ErrorResponse
        {
            Error = exception switch
            {
                ArgumentException or InvalidOperationException => exception.Message,
                _ => "An unexpected error occurred. Please try again later."
            },
            StatusCode = context.Response.StatusCode
        };

        await context.Response.WriteAsJsonAsync(response, AppJsonSerializerContext.Default.ErrorResponse);
    }
}

public class ErrorResponse
{
    public string Error { get; set; } = string.Empty;
    public int StatusCode { get; set; }
}
