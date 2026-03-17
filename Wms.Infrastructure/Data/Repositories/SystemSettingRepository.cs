using Microsoft.EntityFrameworkCore;
using Wms.Domain.Repositories;
using Wms.Domain.Entities;

namespace Wms.Infrastructure.Data.Repositories;

public class SystemSettingRepository : ISystemSettingRepository
{
    private readonly WmsDbContext _context;

    public SystemSettingRepository(WmsDbContext context)
    {
        _context = context;
    }

    public async Task<SystemSetting?> GetByKeyAsync(string key, CancellationToken cancellationToken = default)
    {
        return await _context.SystemSettings
            .FirstOrDefaultAsync(s => s.Key == key, cancellationToken);
    }

    public async Task<string?> GetValueByKeyAsync(string key, CancellationToken cancellationToken = default)
    {
        var setting = await GetByKeyAsync(key, cancellationToken);
        return setting?.Value;
    }

    public async Task<IEnumerable<SystemSetting>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        return await _context.SystemSettings
            .AsNoTracking()
            .OrderBy(s => s.Group)
            .ThenBy(s => s.Key)
            .ToListAsync(cancellationToken);
    }

    public async Task<IEnumerable<SystemSetting>> GetByGroupAsync(string group, CancellationToken cancellationToken = default)
    {
        return await _context.SystemSettings
            .AsNoTracking()
            .Where(s => s.Group == group)
            .OrderBy(s => s.Key)
            .ToListAsync(cancellationToken);
    }

    public async Task AddAsync(SystemSetting setting, CancellationToken cancellationToken = default)
    {
        await _context.SystemSettings.AddAsync(setting, cancellationToken);
    }

    public void Update(SystemSetting setting)
    {
        _context.SystemSettings.Update(setting);
    }
}
