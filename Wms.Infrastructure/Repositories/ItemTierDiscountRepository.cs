using Microsoft.EntityFrameworkCore;
using Wms.Domain.Entities;
using Wms.Domain.Repositories;
using Wms.Infrastructure.Data;

namespace Wms.Infrastructure.Repositories;

public class ItemTierDiscountRepository : IItemTierDiscountRepository
{
    private readonly WmsDbContext _db;

    public ItemTierDiscountRepository(WmsDbContext db)
    {
        _db = db;
    }

    public async Task<ItemTierDiscount?> GetByItemAndTenantAsync(int itemId, Guid tenantId, CancellationToken cancellationToken = default)
    {
        return await _db.ItemTierDiscounts
            .FirstOrDefaultAsync(d => d.ItemId == itemId && d.TenantId == tenantId, cancellationToken);
    }

    public async Task AddAsync(ItemTierDiscount discount, CancellationToken cancellationToken = default)
    {
        await _db.ItemTierDiscounts.AddAsync(discount, cancellationToken);
    }

    public Task UpdateAsync(ItemTierDiscount discount, CancellationToken cancellationToken = default)
    {
        _db.ItemTierDiscounts.Update(discount);
        return Task.CompletedTask;
    }

    public Task DeleteAsync(ItemTierDiscount discount, CancellationToken cancellationToken = default)
    {
        _db.ItemTierDiscounts.Remove(discount);
        return Task.CompletedTask;
    }
}
