using Wms.Application.Common.Interfaces;
using Wms.Domain.Entities;
using Wms.Domain.Repositories;

namespace Wms.Application.Services;

public class DiscountService : IDiscountService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ITenantProvider _tenantProvider;

    public DiscountService(IUnitOfWork unitOfWork, ITenantProvider tenantProvider)
    {
        _unitOfWork = unitOfWork;
        _tenantProvider = tenantProvider;
    }

    public async Task<decimal> GetEffectiveDiscountAsync(int itemId, TenantTier customerTier, CancellationToken cancellationToken = default)
    {
        var tenantId = _tenantProvider.GetTenantId();

        // 1. Check for item-specific override
        var itemOverride = await _unitOfWork.ItemTierDiscounts
            .GetByItemAndTenantAsync(itemId, tenantId, cancellationToken);

        if (itemOverride != null)
        {
            return itemOverride.GetDiscountForTier(customerTier);
        }

        // 2. Fall back to global tenant discount
        var tenant = await _unitOfWork.Tenants
            .GetByIdAsync(tenantId, cancellationToken);

        if (tenant == null)
            return 0m; // Failsafe if tenant not found

        return tenant.GetDiscountForTier(customerTier);
    }
}
