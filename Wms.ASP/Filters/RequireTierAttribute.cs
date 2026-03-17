using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.EntityFrameworkCore;
using Wms.Application.Common.Interfaces;
using Wms.Domain.Entities;
using Wms.Infrastructure.Data;

namespace Wms.ASP.Filters;

/// <summary>
/// Action filter that enforces subscription tier requirements.
/// Usage: [RequireTier(TenantTier.Gold)] on a controller action to restrict access to Gold+ tenants.
/// </summary>
[AttributeUsage(AttributeTargets.Method | AttributeTargets.Class)]
public class RequireTierAttribute : Attribute, IAsyncActionFilter
{
    private readonly TenantTier _minimumTier;

    public RequireTierAttribute(TenantTier minimumTier)
    {
        _minimumTier = minimumTier;
    }

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var db = context.HttpContext.RequestServices.GetRequiredService<WmsDbContext>();
        var tenantProvider = context.HttpContext.RequestServices.GetRequiredService<ITenantProvider>();
        var tenantId = tenantProvider.GetTenantId();

        // Load the tenant to check their subscription tier
        var tenant = await db.Set<Tenant>()
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(t => t.TenantId == tenantId);

        if (tenant != null && tenant.Tier < _minimumTier)
        {
            context.Result = new ObjectResult(new
            {
                success = false,
                message = $"This feature requires a {_minimumTier} subscription or higher. Your current tier is {tenant.Tier}.",
                requiredTier = _minimumTier.ToString(),
                currentTier = tenant.Tier.ToString()
            })
            {
                StatusCode = 403
            };
            return;
        }

        await next();
    }
}
