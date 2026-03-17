// Wms.Infrastructure/Repositories/MovementRepository.cs

using Microsoft.EntityFrameworkCore;
using Wms.Domain.Entities;
using Wms.Domain.Enums;
using Wms.Domain.Repositories;
using Wms.Infrastructure.Data;

namespace Wms.Infrastructure.Repositories;

public class MovementRepository : Repository<Movement>, IMovementRepository
{
    public MovementRepository(WmsDbContext context) : base(context)
    {
    }

    public async Task<IEnumerable<Movement>> GetByItemIdAsync(int itemId, CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .AsNoTracking()
            .Include(m => m.Item)
            .Include(m => m.FromLocation)
            .Include(m => m.ToLocation)
            .Include(m => m.Lot)
            .Where(m => m.ItemId == itemId)
            .OrderByDescending(m => m.Timestamp)
            .ToListAsync(cancellationToken);
    }

    public async Task<IEnumerable<Movement>> GetByLocationIdAsync(int locationId,
        CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .AsNoTracking()
            .Include(m => m.Item)
            .Include(m => m.FromLocation)
            .Include(m => m.ToLocation)
            .Include(m => m.Lot)
            .Where(m => m.FromLocationId == locationId || m.ToLocationId == locationId)
            .OrderByDescending(m => m.Timestamp)
            .ToListAsync(cancellationToken);
    }

    public async Task<IEnumerable<Movement>> GetByDateRangeAsync(DateTime from, DateTime to,
        CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .AsNoTracking()
            .Include(m => m.Item)
            .Include(m => m.FromLocation)
            .Include(m => m.ToLocation)
            .Include(m => m.Lot)
            .Where(m => m.Timestamp >= from && m.Timestamp <= to)
            .OrderByDescending(m => m.Timestamp)
            .ToListAsync(cancellationToken);
    }

    public async Task<IEnumerable<Movement>> GetByTypeAsync(MovementType type,
        CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .AsNoTracking()
            .Include(m => m.Item)
            .Include(m => m.FromLocation)
            .Include(m => m.ToLocation)
            .Include(m => m.Lot)
            .Where(m => m.Type == type)
            .OrderByDescending(m => m.Timestamp)
            .ToListAsync(cancellationToken);
    }

    public async Task<IEnumerable<Movement>> GetByUserIdAsync(string userId,
        CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .AsNoTracking()
            .Include(m => m.Item)
            .Include(m => m.FromLocation)
            .Include(m => m.ToLocation)
            .Include(m => m.Lot)
            .Where(m => m.UserId == userId)
            .OrderByDescending(m => m.Timestamp)
            .ToListAsync(cancellationToken);
    }

    public async Task<IEnumerable<Movement>> GetFilteredAsync(DateTime? from = null, DateTime? to = null,
        MovementType? type = null, string? userId = null,
        CancellationToken cancellationToken = default)
    {
        var query = _dbSet
            .AsNoTracking()
            .Include(m => m.Item)
            .Include(m => m.FromLocation)
            .Include(m => m.ToLocation)
            .Include(m => m.Lot)
            .AsQueryable();

        if (from.HasValue)
            query = query.Where(m => m.Timestamp >= from.Value);

        if (to.HasValue)
            query = query.Where(m => m.Timestamp <= to.Value);

        if (type.HasValue)
            query = query.Where(m => m.Type == type.Value);

        if (!string.IsNullOrWhiteSpace(userId))
            query = query.Where(m => m.UserId == userId);

        return await query
            .OrderByDescending(m => m.Timestamp)
            .ToListAsync(cancellationToken);
    }
}