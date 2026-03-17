using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wms.Infrastructure.Data;
using Wms.Domain.Entities;
using Wms.ASP.Authorization;

namespace Wms.ASP.Controllers.Api;

public class ApiUpdateSettingDto
{
    public string Value { get; set; } = string.Empty;
}

[RequirePermission(Permissions.Settings)]
public class ApiSettingsController : ApiControllerBase
{
    private readonly WmsDbContext _db;
    private readonly ILogger<ApiSettingsController> _logger;

    public ApiSettingsController(WmsDbContext db, ILogger<ApiSettingsController> logger)
    {
        _db = db;
        _logger = logger;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        try
        {
            var settings = await _db.Set<SystemSetting>().ToListAsync();
            var result = settings.Select(s => new
            {
                s.Id,
                s.Key,
                s.Value,
                s.Group,
                s.Description
            });
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting settings");
            return Fail(ex.Message, 500);
        }
    }

    [HttpPut("{key}")]
    public async Task<IActionResult> Update(string key, [FromBody] ApiUpdateSettingDto model)
    {
        try
        {
            var setting = await _db.Set<SystemSetting>().FirstOrDefaultAsync(s => s.Key == key);
            if (setting == null)
            {
                // Create new setting if it doesn't exist
                var newSetting = new SystemSetting(key, model.Value);
                _db.Set<SystemSetting>().Add(newSetting);
            }
            else
            {
                setting.UpdateValue(model.Value);
                _db.Set<SystemSetting>().Update(setting);
            }

            await _db.SaveChangesAsync();
            return Ok(new SettingResponse { Key = key, Value = model.Value });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating setting {Key}", key);
            return Fail(ex.Message, 500);
        }
    }

    /// <summary>
    /// GET /api/apisettings/lists/{listName}
    /// Returns a list of strings for a given setting key by deserializing JSON.
    /// Used for Categories, Makes, Models dropdowns.
    /// </summary>
    [HttpGet("lists/{key}")]
    public async Task<IActionResult> GetListSetting(string key)
    {
        try
        {
            var setting = await _db.Set<SystemSetting>().FirstOrDefaultAsync(s => s.Key == key);
            if (setting == null || string.IsNullOrWhiteSpace(setting.Value))
            {
                return Ok(new List<string>());
            }
            
            var list = System.Text.Json.JsonSerializer.Deserialize<List<string>>(setting.Value);
            return Ok(list ?? new List<string>());
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting list setting {Key}", key);
            return Fail("Failed to parse list setting", 500);
        }
    }

    /// <summary>
    /// PUT /api/apisettings/lists/{listName}
    /// Updates a list setting by serializing it to JSON.
    /// Used for Categories, Makes, Models dropdowns.
    /// </summary>
    [HttpPut("lists/{key}")]
    public async Task<IActionResult> UpdateListSetting(string key, [FromBody] List<string> items)
    {
        try
        {
            var jsonValue = System.Text.Json.JsonSerializer.Serialize(items ?? new List<string>());
            var setting = await _db.Set<SystemSetting>().FirstOrDefaultAsync(s => s.Key == key);
            
            if (setting == null)
            {
                setting = new SystemSetting(key, jsonValue, "Lists");
                _db.Set<SystemSetting>().Add(setting);
            }
            else
            {
                setting.UpdateValue(jsonValue);
                _db.Set<SystemSetting>().Update(setting);
            }

            await _db.SaveChangesAsync();
            return Ok(items);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating list setting {Key}", key);
            return Fail(ex.Message, 500);
        }
    }
}
