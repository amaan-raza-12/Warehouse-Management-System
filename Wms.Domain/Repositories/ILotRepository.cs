// Wms.Domain/Repositories/ILotRepository.cs

using Wms.Domain.Entities;

namespace Wms.Domain.Repositories;

public interface ILotRepository : IRepository<Lot>
{
    Task<Lot?> GetByNumberAndItemAsync(string lotNumber, int itemId, CancellationToken cancellationToken = default);
}
