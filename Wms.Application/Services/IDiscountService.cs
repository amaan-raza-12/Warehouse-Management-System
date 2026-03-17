using Wms.Domain.Entities;

namespace Wms.Application.Services;

public interface IDiscountService
{
    /// <summary>
    /// Calculates the effective discount percentage for a specific item and customer tier.
    /// Checks for item-specific overrides first, falling back to the tenant's global tier discounts.
    /// </summary>
    Task<decimal> GetEffectiveDiscountAsync(int itemId, TenantTier customerTier, CancellationToken cancellationToken = default);
}
