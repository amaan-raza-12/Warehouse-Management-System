namespace Wms.Application.UseCases.Orders;

public class OrderPickListDto
{
    public int OrderId { get; set; }
    public string OrderNumber { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public List<OrderPickItemDto> PickItems { get; set; } = new();
}

public class OrderPickItemDto
{
    public int OrderLineId { get; set; }
    public string ItemSku { get; set; } = string.Empty;
    public string ItemName { get; set; } = string.Empty;
    public decimal RequiredQuantity { get; set; }
    public List<SuggestedPickLocationDto> SuggestedLocations { get; set; } = new();
}

public class SuggestedPickLocationDto
{
    public string LocationCode { get; set; } = string.Empty;
    public decimal AvailableQuantity { get; set; }
}
