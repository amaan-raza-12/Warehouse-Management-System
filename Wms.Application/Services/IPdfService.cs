namespace Wms.Application.Services;

/// <summary>
/// Generates PDF documents such as thermal labels for locations, items, and picking lists.
/// </summary>
public interface IPdfService
{
    /// <summary>
    /// Generates a thermal label PDF for a warehouse location.
    /// </summary>
    byte[] GenerateLocationLabel(string locationCode, string locationName, string warehouseCode);

    /// <summary>
    /// Generates a thermal label PDF for an item/SKU.
    /// </summary>
    byte[] GenerateItemLabel(string sku, string itemName, string uom);

    /// <summary>
    /// Generates a picking list PDF for a given order.
    /// </summary>
    byte[] GeneratePickingList(string orderNumber, IEnumerable<PickingListLine> lines);
}

public record PickingListLine(string ItemSku, string ItemName, string LocationCode, int Quantity);
