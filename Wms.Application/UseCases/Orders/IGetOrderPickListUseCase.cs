namespace Wms.Application.UseCases.Orders;

public interface IGetOrderPickListUseCase
{
    Task<OrderPickListDto?> ExecuteAsync(int orderId, CancellationToken cancellationToken = default);
}
