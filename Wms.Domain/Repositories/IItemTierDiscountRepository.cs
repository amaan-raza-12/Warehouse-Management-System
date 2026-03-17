using Wms.Domain.Entities;

namespace Wms.Domain.Repositories;

public interface IItemTierDiscountRepository
{
    Task<ItemTierDiscount?> GetByItemAndTenantAsync(int itemId, Guid tenantId, CancellationToken cancellationToken = default);
    Task AddAsync(ItemTierDiscount discount, CancellationToken cancellationToken = default);
    Task UpdateAsync(ItemTierDiscount discount, CancellationToken cancellationToken = default);
    Task DeleteAsync(ItemTierDiscount discount, CancellationToken cancellationToken = default);
}
