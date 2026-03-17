using Microsoft.EntityFrameworkCore;
using Wms.Domain.Entities;
using Wms.Domain.Repositories;
using Wms.Infrastructure.Data;

namespace Wms.Infrastructure.Repositories;

public class TenantRepository : ITenantRepository
{
    private readonly WmsDbContext _db;

    public TenantRepository(WmsDbContext db)
    {
        _db = db;
    }

    public async Task<Tenant?> GetByIdAsync(Guid tenantId, CancellationToken cancellationToken = default)
    {
        return await _db.Tenants.FirstOrDefaultAsync(t => t.TenantId == tenantId, cancellationToken);
    }

    public Task UpdateAsync(Tenant tenant, CancellationToken cancellationToken = default)
    {
        _db.Tenants.Update(tenant);
        return Task.CompletedTask;
    }
}
