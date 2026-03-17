// Wms.Infrastructure/Repositories/UnitOfWork.cs

using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Wms.Domain.Repositories;
using Wms.Infrastructure.Data;
using Wms.Infrastructure.Data.Repositories;

namespace Wms.Infrastructure.Repositories;

public class UnitOfWork : IUnitOfWork
{
    private readonly WmsDbContext _context;
    private IDbContextTransaction? _transaction;

    public UnitOfWork(WmsDbContext context)
    {
        _context = context;
        Items = new ItemRepository(context);
        Locations = new LocationRepository(context);
        Stock = new StockRepository(context);
        Movements = new MovementRepository(context);
        Lots = new LotRepository(context);
        Warehouses = new WarehouseRepository(context);
        Tenants = new TenantRepository(context);
        ItemTierDiscounts = new ItemTierDiscountRepository(context);
        
        // Business Features
        Customers = new CustomerRepository(context);
        Orders = new OrderRepository(context);
        SystemSettings = new SystemSettingRepository(context);
    }

    public IItemRepository Items { get; }
    public ILocationRepository Locations { get; }
    public IStockRepository Stock { get; }
    public IMovementRepository Movements { get; }
    public ILotRepository Lots { get; }
    public IWarehouseRepository Warehouses { get; }
    public ITenantRepository Tenants { get; }
    public IItemTierDiscountRepository ItemTierDiscounts { get; }
    
    public ICustomerRepository Customers { get; }
    public IOrderRepository Orders { get; }
    public ISystemSettingRepository SystemSettings { get; }

    public DbContext Context => _context;

    public async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        return await _context.SaveChangesAsync(cancellationToken);
    }

    public async Task BeginTransactionAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            _transaction = await _context.Database.BeginTransactionAsync(cancellationToken);
        }
        catch (InvalidOperationException)
        {
            // InMemory provider does not support transactions — skip gracefully
            _transaction = null;
        }
    }

    public async Task CommitTransactionAsync(CancellationToken cancellationToken = default)
    {
        if (_transaction != null)
        {
            await _transaction.CommitAsync(cancellationToken);
            await _transaction.DisposeAsync();
            _transaction = null;
        }
    }

    public async Task RollbackTransactionAsync(CancellationToken cancellationToken = default)
    {
        if (_transaction != null)
        {
            await _transaction.RollbackAsync(cancellationToken);
            await _transaction.DisposeAsync();
            _transaction = null;
        }
    }

    public void Dispose()
    {
        _transaction?.Dispose();
        _context.Dispose();
    }
}