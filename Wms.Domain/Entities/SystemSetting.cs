using Wms.Domain.Common;

namespace Wms.Domain.Entities;

public class SystemSetting : Entity
{
    public string Key { get; private set; }
    public string Value { get; private set; }
    public string? Description { get; private set; }
    public string Group { get; private set; } // e.g., "General", "Tax", "Discounts"

    private SystemSetting() { } // EF Core

    public SystemSetting(string key, string value, string group = "General", string? description = null)
    {
        Key = key;
        Value = value;
        Group = group;
        Description = description;
    }

    public void UpdateValue(string newValue)
    {
        Value = newValue;
        SetUpdatedAt();
    }
}
