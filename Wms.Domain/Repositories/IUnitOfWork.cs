// Wms.Domain/Repositories/IUnitOfWork.cs
using Microsoft.EntityFrameworkCore;

namespace Wms.Domain.Repositories;

public interface IUnitOfWork : IDisposable
{
    IItemRepository Items { get; }
    ILocationRepository Locations { get; }
    IStockRepository Stock { get; }
    IMovementRepository Movements { get; }
    ILotRepository Lots { get; }
    IWarehouseRepository Warehouses { get; }
    ITenantRepository Tenants { get; }
    IItemTierDiscountRepository ItemTierDiscounts { get; }
    
    // Business Features
    ICustomerRepository Customers { get; }
    IOrderRepository Orders { get; }
    ISystemSettingRepository SystemSettings { get; }

    /// <summary>
    /// Provides direct DbContext access for child entity operations
    /// (e.g. ItemOemPartNumber, VehicleFitment, BulkPricingTier).
    /// </summary>
    DbContext Context { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
    Task BeginTransactionAsync(CancellationToken cancellationToken = default);
    Task CommitTransactionAsync(CancellationToken cancellationToken = default);
    Task RollbackTransactionAsync(CancellationToken cancellationToken = default);
}