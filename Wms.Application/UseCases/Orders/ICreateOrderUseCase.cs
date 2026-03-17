using Wms.Domain.Entities;

namespace Wms.Application.UseCases.Orders;

public interface ICreateOrderUseCase
{
    Task<Order> ExecuteAsync(int customerId, int warehouseId, string? notes, List<(string ItemSku, decimal Quantity, decimal UnitPrice, decimal Discount)> orderLines, CancellationToken cancellationToken = default);
}
