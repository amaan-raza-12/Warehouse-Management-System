using Wms.Domain.Common;

namespace Wms.Domain.Entities;

/// <summary>
/// Stores multiple OEM part numbers per item (Field 2).
/// Customers search by OEM number — each value is stored separately
/// rather than comma-separated in one box.
/// </summary>
public class ItemOemPartNumber : Entity
{
    public int ItemId { get; private set; }
    public string Value { get; private set; }

    // Navigation
    public Item Item { get; private set; } = null!;

    private ItemOemPartNumber() { } // EF Core

    public ItemOemPartNumber(int itemId, string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            throw new ArgumentException("OEM part number value is required", nameof(value));

        ItemId = itemId;
        Value = value.Trim();
    }

    public void UpdateValue(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            throw new ArgumentException("OEM part number value is required", nameof(value));

        Value = value.Trim();
        SetUpdatedAt();
    }
}
