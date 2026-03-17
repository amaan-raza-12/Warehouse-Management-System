namespace Wms.Application.UseCases.Picking;

public class ConfirmOrderRequestDto
{
    public int OrderId { get; set; }
    public List<PickedItemDto> PickedItems { get; set; } = new();
}

public class PickedItemDto
{
    public string ItemSku { get; set; } = string.Empty;
    public decimal Quantity { get; set; }
    public string LocationCode { get; set; } = string.Empty;
}
