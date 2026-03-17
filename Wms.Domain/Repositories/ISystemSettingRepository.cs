using Wms.Domain.Entities;

namespace Wms.Domain.Repositories;

public interface ISystemSettingRepository
{
    Task<SystemSetting?> GetByKeyAsync(string key, CancellationToken cancellationToken = default);
    Task<string?> GetValueByKeyAsync(string key, CancellationToken cancellationToken = default);
    Task<IEnumerable<SystemSetting>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<IEnumerable<SystemSetting>> GetByGroupAsync(string group, CancellationToken cancellationToken = default);
    Task AddAsync(SystemSetting setting, CancellationToken cancellationToken = default);
    void Update(SystemSetting setting);
}
