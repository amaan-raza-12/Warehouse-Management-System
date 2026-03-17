using Wms.Domain.Repositories;

namespace Wms.Application.UseCases.Orders;

public class GetOrderPickListUseCase : IGetOrderPickListUseCase
{
    private readonly IUnitOfWork _unitOfWork;

    public GetOrderPickListUseCase(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<OrderPickListDto?> ExecuteAsync(int orderId, CancellationToken cancellationToken = default)
    {
        var order = await _unitOfWork.Orders.GetByIdAsync(orderId, cancellationToken);
        if (order == null) return null;

        var dto = new OrderPickListDto
        {
            OrderId = order.Id,
            OrderNumber = order.OrderNumber,
            CustomerName = order.Customer?.Name ?? "Unknown",
            PickItems = new List<OrderPickItemDto>()
        };

        foreach (var line in order.OrderLines)
        {
            var itemDto = new OrderPickItemDto
            {
                OrderLineId = line.Id,
                ItemSku = line.ItemSku,
                ItemName = line.Item?.Name ?? line.ItemSku,
                RequiredQuantity = line.Quantity,
                SuggestedLocations = new List<SuggestedPickLocationDto>()
            };

            if (line.Item != null)
            {
                // Fetch available stock ordered by FIFO strategy (CreatedAt implicit or Id implicit if auto-incrementing)
                // We'll just order by Id as an approximation of FIFO since older stock records have lower Ids,
                // and available stock query doesn't sort by default. Let's retrieve all available and sort.
                var stockRecords = await _unitOfWork.Stock.GetAvailableStockAsync(line.Item.Id, cancellationToken);
                
                // We need the location code, so we should join with Locations or ensure Stock includes Location.
                // Assuming GetAvailableStockAsync includes Location (we can check, or just load location string).
                
                decimal remainingToFulfill = line.Quantity;

                // Sort by least recently added (assuming Stock entities are appended, or by Location logic)
                var sortedStock = stockRecords.OrderBy(s => s.Id).ToList();

                foreach (var stock in sortedStock)
                {
                    if (remainingToFulfill <= 0) break;

                    var quantityAvailable = stock.GetAvailableQuantity().Value;
                    if (quantityAvailable > 0)
                    {
                        var taking = Math.Min(quantityAvailable, remainingToFulfill);
                        
                        itemDto.SuggestedLocations.Add(new SuggestedPickLocationDto
                        {
                            LocationCode = stock.Location?.Code ?? $"LOC-{stock.LocationId}", // Fallback if Location navigation is null
                            AvailableQuantity = taking // Note: We suggest 'taking' quantity from this location
                        });

                        remainingToFulfill -= taking;
                    }
                }
            }

            dto.PickItems.Add(itemDto);
        }

        return dto;
    }
}
