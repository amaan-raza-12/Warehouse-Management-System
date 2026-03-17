// Wms.Infrastructure/Repositories/LotRepository.cs

using Microsoft.EntityFrameworkCore;
using Wms.Domain.Entities;
using Wms.Domain.Repositories;
using Wms.Infrastructure.Data;

namespace Wms.Infrastructure.Repositories;

public class LotRepository : Repository<Lot>, ILotRepository
{
    public LotRepository(WmsDbContext context) : base(context)
    {
    }

    public async Task<Lot?> GetByNumberAndItemAsync(string lotNumber, int itemId,
        CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .FirstOrDefaultAsync(l => l.Number == lotNumber && l.ItemId == itemId, cancellationToken);
    }
}
