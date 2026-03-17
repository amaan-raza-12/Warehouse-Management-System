using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.EntityFrameworkCore;
using Wms.Domain.Entities;
using Wms.Infrastructure.Data;

namespace Wms.ASP.Authorization;

/// <summary>
/// Standard permission keys used across the application.
/// These map 1:1 with the keys stored in Profile.PermissionsJson
/// and with the sidebar nav item IDs in the frontend.
/// </summary>
public static class Permissions
{
    public const string Dashboard = "dashboard";
    public const string Receiving = "receiving";
    public const string Picking = "picking";
    public const string Orders = "orders";
    public const string Inventory = "inventory";
    public const string Map = "map";
    public const string Items = "items";
    public const string Customers = "customers";
    public const string Users = "users";
    public const string Settings = "settings";
}

/// <summary>
/// Apply to a controller or action to require the calling user to have a specific permission.
/// Admins bypass all permission checks automatically.
/// The user's Supabase UUID must be provided via the X-User-ID header.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = true)]
public class RequirePermissionAttribute : TypeFilterAttribute
{
    public RequirePermissionAttribute(string permission)
        : base(typeof(RequirePermissionFilter))
    {
        Arguments = new object[] { permission };
    }
}

/// <summary>
/// The actual IAsyncActionFilter that performs the permission check.
/// Resolved via DI so it can access the DbContext.
/// </summary>
public class RequirePermissionFilter : IAsyncActionFilter
{
    private readonly string _requiredPermission;
    private readonly WmsDbContext _db;
    private readonly ILogger<RequirePermissionFilter> _logger;

    public RequirePermissionFilter(
        string permission,
        WmsDbContext db,
        ILogger<RequirePermissionFilter> logger)
    {
        _requiredPermission = permission;
        _db = db;
        _logger = logger;
    }

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var userIdHeader = context.HttpContext.Request.Headers["X-User-ID"].FirstOrDefault();

        // If no user header is present, deny access
        if (string.IsNullOrEmpty(userIdHeader) || !Guid.TryParse(userIdHeader, out var userId))
        {
            _logger.LogWarning("Permission check failed: Missing or invalid X-User-ID header");
            context.Result = new ObjectResult(
                new { Success = false, Message = "Authentication required. Please provide a valid X-User-ID header." })
            {
                StatusCode = 401
            };
            return;
        }

        var profile = await _db.Profiles
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.UserId == userId);

        if (profile == null)
        {
            _logger.LogWarning("Permission check failed: No profile found for user {UserId}", userId);
            context.Result = new ObjectResult(
                new { Success = false, Message = "Your user profile was not found. Please contact your administrator." })
            {
                StatusCode = 403
            };
            return;
        }

        // Admins bypass all permission checks
        if (profile.IsAdmin)
        {
            await next();
            return;
        }

        // Check the specific permission
        var permissions = profile.GetPermissions();
        if (permissions.TryGetValue(_requiredPermission, out var hasPermission) && hasPermission)
        {
            await next();
            return;
        }

        _logger.LogWarning(
            "Permission denied: User {UserId} ({RoleLabel}) lacks permission '{Permission}'",
            userId, profile.RoleLabel, _requiredPermission);

        context.Result = new ObjectResult(
            new { Success = false, Message = $"You do not have permission to access this feature. Required: {_requiredPermission}" })
        {
            StatusCode = 403
        };
    }
}
