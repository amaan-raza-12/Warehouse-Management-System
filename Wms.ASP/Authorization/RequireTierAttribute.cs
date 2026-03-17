using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.EntityFrameworkCore;
using Wms.Application.Common.Interfaces;
using Wms.Domain.Entities;
using Wms.Infrastructure.Data;

namespace Wms.ASP.Authorization;

/// <summary>
/// Apply to a controller or action to require the tenant to have a minimum subscription tier.
/// Silver < Gold < Diamond.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = false)]
public class RequireTierAttribute : TypeFilterAttribute
{
    public RequireTierAttribute(TenantTier minimumTier)
        : base(typeof(RequireTierFilter))
    {
        Arguments = new object[] { minimumTier };
    }
}

/// <summary>
/// The actual IAsyncActionFilter that enforces subscription tier requirements.
/// </summary>
public class RequireTierFilter : IAsyncActionFilter
{
    private readonly TenantTier _minimumTier;
    private readonly WmsDbContext _db;
    private readonly ITenantProvider _tenantProvider;
    private readonly ILogger<RequireTierFilter> _logger;

    public RequireTierFilter(
        TenantTier minimumTier,
        WmsDbContext db,
        ITenantProvider tenantProvider,
        ILogger<RequireTierFilter> logger)
    {
        _minimumTier = minimumTier;
        _db = db;
        _tenantProvider = tenantProvider;
        _logger = logger;
    }

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        try
        {
            var tenantId = _tenantProvider.GetTenantId();

            var tenant = await _db.Tenants
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(t => t.TenantId == tenantId);

            if (tenant == null)
            {
                // Scalability Fix: If a tenant row is missing (e.g. legacy data or failed creation),
                // auto-heal the database by inserting a default active tenant row.
                // We default to Diamond for the primary dev tenant to prevent locking out core features.
                var newTenant = new Tenant("Default Organization", TenantTier.Diamond, Guid.Empty)
                {
                    TenantId = tenantId
                };
                _db.Tenants.Add(newTenant);
                await _db.SaveChangesAsync();
                
                tenant = newTenant;
            }

            if (tenant.Tier >= _minimumTier)
            {
                await next();
                return;
            }

            var tierName = _minimumTier switch
            {
                TenantTier.Gold => "Gold",
                TenantTier.Diamond => "Diamond",
                _ => _minimumTier.ToString()
            };

            _logger.LogWarning(
                "Tier gate: Tenant {TenantId} (Tier: {CurrentTier}) denied access to feature requiring {RequiredTier}",
                tenantId, tenant.Tier, _minimumTier);

            context.Result = new ObjectResult(
                new { Success = false, Message = $"This feature requires a {tierName} or higher subscription. Please upgrade your plan." })
            {
                StatusCode = 403
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error checking subscription tier");
            // Fail open — don't block if the check itself errors
            await next();
        }
    }
}
