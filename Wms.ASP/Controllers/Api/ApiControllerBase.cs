using Microsoft.AspNetCore.Mvc;

namespace Wms.ASP.Controllers.Api;

/// <summary>
/// Base class for all headless API controllers consumed by the Next.js frontend.
/// Provides standard JSON responses and the /api route prefix.
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public abstract class ApiControllerBase : ControllerBase
{
    /// <summary>
    /// Helper to return a standardized success response.
    /// </summary>
    protected IActionResult Ok<T>(T data, string? message = null) =>
        base.Ok(new ApiResponse<T> { Success = true, Data = data, Message = message });

    /// <summary>
    /// Helper to return a standardized error response.
    /// </summary>
    protected IActionResult Fail(string error, int statusCode = 400)
    {
        var response = new ApiResponse<object> { Success = false, Message = error };
        return StatusCode(statusCode, response);
    }
}

/// <summary>
/// Standard API response envelope for all endpoints.
/// </summary>
public class ApiResponse<T>
{
    public bool Success { get; set; }
    public T? Data { get; set; }
    public string? Message { get; set; }
}

public class MovementResponse
{
    public int MovementId { get; set; }
}

public class SuccessResponse
{
    public bool Success { get; set; } = true;
}

public class OrderResponse
{
    public int OrderId { get; set; }
    public string OrderNumber { get; set; } = string.Empty;
}

public class UserResponse
{
    public int Id { get; set; }
    public string RoleLabel { get; set; } = string.Empty;
    public bool IsAdmin { get; set; }
}

public class SettingResponse
{
    public string Key { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
}

public class InvitationResponse
{
    public int Id { get; set; }
    public string Status { get; set; } = string.Empty;
}
