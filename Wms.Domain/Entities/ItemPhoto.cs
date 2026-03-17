using Wms.Domain.Common;

namespace Wms.Domain.Entities;

/// <summary>
/// Stores product photos for an item (Field 8).
/// Up to 5 images per item. First image (SortOrder = 0) is the main catalog image.
/// </summary>
public class ItemPhoto : Entity
{
    public int ItemId { get; private set; }
    public string Url { get; private set; }
    public int SortOrder { get; private set; }

    // Navigation
    public Item Item { get; private set; } = null!;

    private ItemPhoto() { } // EF Core

    public ItemPhoto(int itemId, string url, int sortOrder = 0)
    {
        if (string.IsNullOrWhiteSpace(url))
            throw new ArgumentException("Photo URL is required", nameof(url));

        ItemId = itemId;
        Url = url.Trim();
        SortOrder = sortOrder;
    }

    public void SetSortOrder(int sortOrder)
    {
        SortOrder = sortOrder;
        SetUpdatedAt();
    }

    public void UpdateUrl(string url)
    {
        if (string.IsNullOrWhiteSpace(url))
            throw new ArgumentException("Photo URL is required", nameof(url));

        Url = url.Trim();
        SetUpdatedAt();
    }
}
