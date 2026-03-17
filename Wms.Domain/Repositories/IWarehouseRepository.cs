// Wms.Domain/Repositories/IWarehouseRepository.cs

using Wms.Domain.Entities;

namespace Wms.Domain.Repositories;

public interface IWarehouseRepository : IRepository<Warehouse>
{
    Task<Warehouse?> GetByCodeAsync(string code, CancellationToken cancellationToken = default);
    Task<bool> CodeExistsAsync(string code, CancellationToken cancellationToken = default);
}
