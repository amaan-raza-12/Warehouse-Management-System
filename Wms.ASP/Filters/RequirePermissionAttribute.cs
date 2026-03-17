using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.EntityFrameworkCore;
using Wms.Application.Common.Interfaces;
using Wms.Domain.Entities;
using Wms.Infrastructure.Data;

namespace Wms.ASP.Filters;

/// <summary>
/// Action filter that checks the current user's Profile for a specific granular permission.
/// Usage: [RequirePermission("can_receive")] on a controller action.
/// Falls through if no Profile exists yet (first-time user).
/// </summary>
[AttributeUsage(AttributeTargets.Method | AttributeTargets.Class, AllowMultiple = true)]
public class RequirePermissionAttribute : Attribute, IAsyncActionFilter
{
    private readonly string _permission;

    public RequirePermissionAttribute(string permission)
    {
        _permission = permission;
    }

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var db = context.HttpContext.RequestServices.GetRequiredService<WmsDbContext>();
        var tenantProvider = context.HttpContext.RequestServices.GetRequiredService<ITenantProvider>();
        var tenantId = tenantProvider.GetTenantId();

        // Get the user's profile for this tenant
        // In a real auth flow this would use the JWT user ID; for now we check all profiles in the tenant
        var userIdHeader = context.HttpContext.Request.Headers["X-User-ID"].FirstOrDefault();
        
        if (!string.IsNullOrEmpty(userIdHeader) && Guid.TryParse(userIdHeader, out var userId))
        {
            var profile = await db.Set<Profile>()
                .FirstOrDefaultAsync(p => p.UserId == userId);

            if (profile != null)
            {
                // Admins bypass all permission checks
                if (profile.IsAdmin)
                {
                    await next();
                    return;
                }

                var permissions = profile.GetPermissions();
                if (permissions.TryGetValue(_permission, out var allowed) && !allowed)
                {
                    context.Result = new ObjectResult(new { success = false, message = $"Permission denied: '{_permission}' is required." })
                    {
                        StatusCode = 403
                    };
                    return;
                }
            }
        }

        // If no user header or no profile found, allow through (backward-compatible)
        await next();
    }
}
