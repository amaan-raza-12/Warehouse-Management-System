using Wms.Application.Common.Interfaces;

namespace Wms.ASP.Services;

public class TenantProvider : ITenantProvider
{
    private readonly IHttpContextAccessor _httpContextAccessor;
    public static readonly Guid DefaultTenantId = Guid.Parse("00000000-0000-0000-0000-000000000001");

    public TenantProvider(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    public Guid GetTenantId()
    {
        var tenantIdHeader = _httpContextAccessor.HttpContext?.Request.Headers["X-Tenant-ID"].FirstOrDefault();
        
        if (Guid.TryParse(tenantIdHeader, out var tenantId))
        {
            return tenantId;
        }

        // Feature: Authentication later, for now we default to the master tenant
        return DefaultTenantId;
    }
}
