using Wms.Domain.Entities;

namespace Wms.Application.UseCases.Settings;

public interface ISystemSettingsUseCase
{
    Task<string?> GetValueAsync(string key, CancellationToken cancellationToken = default);
    Task<SystemSetting?> GetSettingAsync(string key, CancellationToken cancellationToken = default);
    Task<IEnumerable<SystemSetting>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<SystemSetting> SetValueAsync(string key, string value, string group = "General", string? description = null, CancellationToken cancellationToken = default);
}
