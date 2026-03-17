using Wms.Domain.Entities;
using Wms.Domain.Repositories;

namespace Wms.Application.UseCases.Settings;

public class SystemSettingsUseCase : ISystemSettingsUseCase
{
    private readonly IUnitOfWork _unitOfWork;

    public SystemSettingsUseCase(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<string?> GetValueAsync(string key, CancellationToken cancellationToken = default)
    {
        return await _unitOfWork.SystemSettings.GetValueByKeyAsync(key, cancellationToken);
    }

    public async Task<SystemSetting?> GetSettingAsync(string key, CancellationToken cancellationToken = default)
    {
        return await _unitOfWork.SystemSettings.GetByKeyAsync(key, cancellationToken);
    }

    public async Task<IEnumerable<SystemSetting>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        return await _unitOfWork.SystemSettings.GetAllAsync(cancellationToken);
    }

    public async Task<SystemSetting> SetValueAsync(string key, string value, string group = "General", string? description = null, CancellationToken cancellationToken = default)
    {
        var existingSetting = await _unitOfWork.SystemSettings.GetByKeyAsync(key, cancellationToken);
        
        if (existingSetting != null)
        {
            existingSetting.UpdateValue(value);
            _unitOfWork.SystemSettings.Update(existingSetting);
        }
        else
        {
            existingSetting = new SystemSetting(key, value, group, description);
            await _unitOfWork.SystemSettings.AddAsync(existingSetting, cancellationToken);
        }

        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return existingSetting;
    }
}
